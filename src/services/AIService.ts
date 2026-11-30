import type { AIPricingAdvice, AIChatMessage } from '@/types';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';

const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY || '';

// Benchmark data komoditas pertanian Indonesia untuk estimasi akurat
interface CommodityBenchmark {
  keywords: string[];
  category: string;
  basePrice: number;
  minPrice: number;
  maxPrice: number;
  demand: 'Tinggi' | 'Sedang' | 'Rendah';
  tips: string[];
  notes: string;
}

const BENCHMARKS: CommodityBenchmark[] = [
  {
    keywords: ['cabai', 'cabe', 'rawit', 'keriting', 'merah'],
    category: 'Sayuran',
    basePrice: 38000,
    minPrice: 28000,
    maxPrice: 52000,
    demand: 'Tinggi',
    tips: [
      'Gunakan kemasan berventilasi baik untuk menjaga kesegaran cabai selama pengiriman.',
      'Sebutkan tingkat kepedasan dan kesegaran batang cabai untuk memikat pembeli restoran.',
      'Cabai organik memiliki peluang harga 25-30% lebih tinggi di supermarket modern.',
    ],
    notes: 'Permintaan cabai selalu tinggi di pasar domestik, harga fluktuatif mengikuti curah hujan.',
  },
  {
    keywords: ['bawang', 'merah', 'putih', 'brebes'],
    category: 'Sayuran',
    basePrice: 26000,
    minPrice: 20000,
    maxPrice: 35000,
    demand: 'Tinggi',
    tips: [
      'Pastikan bawang telah melalui proses penjemuran (curing) sempurna agar tahan simpan.',
      'Kelompokkan berdasarkan ukuran (Super vs Standar) untuk memaksimalkan keuntungan.',
    ],
    notes: 'Stok nasional relatif terjaga, varietas Brebes dan Nganjuk paling diminati.',
  },
  {
    keywords: ['kopi', 'arabika', 'robusta', 'gayo', 'liberika'],
    category: 'Kopi',
    basePrice: 125000,
    minPrice: 95000,
    maxPrice: 165000,
    demand: 'Tinggi',
    tips: [
      'Cantumkan ketinggian tanam (mdpl) dan proses pascapanen (Full Wash / Natural / Honey).',
      'Sertakan cupping notes (aroma floral, asam buah, dll) untuk menarik pasar roastery & kafe.',
    ],
    notes: 'Kopi specialty Indonesia memiliki tren permintaan ekspor dan kedai kopi lokal yang sangat kuat.',
  },
  {
    keywords: ['sekam', 'kulit padi', 'limbah', 'dedak', 'jerami', 'busuk'],
    category: 'Limbah Pertanian',
    basePrice: 2000,
    minPrice: 1000,
    maxPrice: 4500,
    demand: 'Sedang',
    tips: [
      'Sekam bakar atau sekam fermentasi memiliki nilai jual 2x lipat lebih tinggi dari sekam mentah.',
      'Targetkan komunitas tanaman hias kota dan peternakan ayam sekitar sebagai pembeli borongan.',
    ],
    notes: 'Peluang sirkular ekonomi tinggi, limbah tidak lagi dibakar sia-sia namun menghasilkan rupiah.',
  },
  {
    keywords: ['beras', 'padi', 'pandan', 'menthik', 'merah', 'hitam'],
    category: 'Beras & Pangan',
    basePrice: 16500,
    minPrice: 14000,
    maxPrice: 22000,
    demand: 'Tinggi',
    tips: [
      'Sertifikasi organik dan vakum kemasan dapat meningkatkan margin hingga 40%.',
      'Tawarkan paket langganan bulanan untuk rumah tangga di perkotaan.',
    ],
    notes: 'Kebutuhan pokok dengan perputaran cepat, konsumen mengutamakan kepulenan dan kebersihan.',
  },
  {
    keywords: ['jagung', 'manis', 'pakan'],
    category: 'Beras & Pangan',
    basePrice: 9500,
    minPrice: 7000,
    maxPrice: 13000,
    demand: 'Tinggi',
    tips: [
      'Panen pagi hari saat kadar gula jagung manis masih maksimal.',
      'Sisa tongkol dan tebon jagung dapat dijual terpisah sebagai pakan silase ternak sapi.',
    ],
    notes: 'Permintaan tinggi dari pedagang jagung rebus, restoran barbeku, dan industri pakan.',
  },
  {
    keywords: ['tomat', 'wortel', 'kentang', 'kubis', 'kol'],
    category: 'Sayuran',
    basePrice: 14000,
    minPrice: 9000,
    maxPrice: 20000,
    demand: 'Sedang',
    tips: [
      'Jual dengan grade sortir jelas (Grade A ke horeka, Grade B ke pasar tradisional).',
      'Gunakan sistem pre-order sebelum tanggal panen untuk meminimalkan susut bobot.',
    ],
    notes: 'Sayuran segar memiliki perputaran cepat dengan sensitivitas tinggi terhadap cuaca.',
  },
];

export class AIService {
  /**
   * Panggilan ke Gemini API jika API Key tersedia
   */
  private async callGemini(prompt: string, systemInstruction?: string): Promise<string | null> {
    if (!GEMINI_API_KEY || GEMINI_API_KEY === 'your-gemini-api-key-here') {
      return null;
    }

    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            systemInstruction: systemInstruction
              ? { parts: [{ text: systemInstruction }] }
              : undefined,
            generationConfig: {
              temperature: 0.7,
              maxOutputTokens: 1024,
            },
          }),
        }
      );

      if (!response.ok) {
        console.warn('Gemini API call returned status:', response.status);
        return null;
      }

      const json = await response.json();
      return json?.candidates?.[0]?.content?.parts?.[0]?.text || null;
    } catch (e) {
      console.warn('Gemini API failed or blocked, falling back to local heuristic:', e);
      return null;
    }
  }

  /**
   * 1. REKOMENDASI HARGA CERDAS (AI PRICE RECOMMENDER)
   * Menganalisis komoditas, metode budidaya, asal daerah, dan tipe produk
   */
  async getPricingRecommendation(params: {
    productName: string;
    category: string;
    type: string;
    origin?: string;
    cultivation?: 'Organik' | 'Konvensional';
    unit?: string;
  }): Promise<AIPricingAdvice> {
    const { productName, category, type, origin = 'Indonesia', cultivation, unit = 'kg' } = params;
    const lowerName = productName.toLowerCase();

    // 1. Coba panggil Gemini jika key ada
    if (GEMINI_API_KEY && GEMINI_API_KEY !== 'your-gemini-api-key-here') {
      const prompt = `Anda adalah Analis Agribisnis dan AI Panenku.
Berikan rekomendasi harga yang kompetitif dan menguntungkan untuk petani Indonesia:
- Komoditas: ${productName}
- Kategori: ${category}
- Tipe Penjualan: ${type} (preorder / ready / limbah)
- Lokasi Asal: ${origin}
- Metode Budidaya: ${cultivation || 'Konvensional'}
- Satuan: ${unit}

Format output HARUS JSON valid persis seperti berikut tanpa tanda kutip markdown:
{
  "recommendedPrice": 25000,
  "minPrice": 20000,
  "maxPrice": 30000,
  "demandLevel": "Tinggi",
  "marketAnalysis": "penjelasan singkat analisis pasar",
  "sellingTips": ["tip 1", "tip 2", "tip 3"],
  "competitiveEdge": "alasan produk ini kompetitif"
}`;

      try {
        const raw = await this.callGemini(prompt, 'Kembalikan format JSON murni.');
        if (raw) {
          const cleaned = raw.replace(/```json/g, '').replace(/```/g, '').trim();
          const parsed = JSON.parse(cleaned);
          if (parsed.recommendedPrice && parsed.minPrice) {
            return parsed;
          }
        }
      } catch (err) {
        console.warn('Failed to parse Gemini response for pricing, using heuristic engine:', err);
      }
    }

    // 2. Intelligent Agronomic Heuristic Engine (Fallback Andal & Instan)
    const matchedBenchmark =
      BENCHMARKS.find((b) => b.keywords.some((kw) => lowerName.includes(kw))) ||
      BENCHMARKS.find((b) => b.category.toLowerCase() === category.toLowerCase()) ||
      BENCHMARKS[0];

    // Faktor pengali harga
    let multiplier = 1.0;

    // Organik mendapatkan premium 25%
    if (cultivation === 'Organik') {
      multiplier *= 1.25;
    }

    // Pre-order sedikit lebih terjangkau (5% diskon daya tarik)
    if (type === 'preorder') {
      multiplier *= 0.95;
    } else if (type === 'limbah') {
      multiplier = 0.15; // Limbah memiliki basis harga rendah
    }

    const base = matchedBenchmark.basePrice * multiplier;
    const recommendedPrice = Math.round(base / 500) * 500;
    const minPrice = Math.round((recommendedPrice * 0.85) / 500) * 500;
    const maxPrice = Math.round((recommendedPrice * 1.2) / 500) * 500;

    const advice: AIPricingAdvice = {
      recommendedPrice,
      minPrice,
      maxPrice,
      demandLevel: matchedBenchmark.demand,
      marketAnalysis: `Berdasarkan pantauan pasar agribisnis di wilayah ${origin}, ${productName} (${cultivation || 'Standar'}) saat ini memiliki serapan pasar ${matchedBenchmark.demand.toLowerCase()}. ${matchedBenchmark.notes}`,
      sellingTips: [
        cultivation === 'Organik'
          ? 'Sorot label Organik Bersertifikat pada foto produk untuk membenarkan harga premium.'
          : 'Berikan deskripsi detail tentang tanggal panen agar pembeli tahu tingkat kesegarannya.',
        ...matchedBenchmark.tips,
      ],
      competitiveEdge:
        type === 'preorder'
          ? 'Model pre-order mengamankan modal petani di muka dan menjamin kesegaran maksimal bagi pembeli langsung dari kebun.'
          : 'Ketersediaan stok siap kirim dari tangan pertama petani memberikan harga yang jauh lebih kompetitif dibanding pasar tengkulak.',
    };

    return advice;
  }

  /**
   * 2. PEMBUAT DESKRIPSI PRODUK OTOMATIS (AI DESCRIPTION GENERATOR)
   */
  async generateProductDescription(params: {
    productName: string;
    category: string;
    cultivation?: string;
    origin?: string;
    type: string;
  }): Promise<string> {
    const { productName, category, cultivation = 'Segar', origin = 'Indonesia', type } = params;

    if (GEMINI_API_KEY && GEMINI_API_KEY !== 'your-gemini-api-key-here') {
      const prompt = `Tuliskan deskripsi produk yang menarik, profesional, dan ramah untuk e-commerce pertanian Panenku:
- Nama Produk: ${productName}
- Kategori: ${category}
- Budidaya: ${cultivation}
- Asal Daerah: ${origin}
- Tipe: ${type}
Tulis dalam 2-3 paragraf singkat dalam Bahasa Indonesia yang memikat pembeli, jelaskan keunggulan kesegaran, rasa/kualitas, dan saran penyimpanan.`;

      const aiText = await this.callGemini(prompt);
      if (aiText) return aiText.trim();
    }

    // Heuristic generator
    const typeText =
      type === 'preorder'
        ? 'Tersedia melalui sistem Pre-Order langsung dari kebun kami, dipanen hanya setelah Anda memesan untuk menjaga kesegaran 100%.'
        : type === 'limbah'
        ? 'Bahan biomassa dan limbah pertanian sortir berkualitas tinggi, sangat cocok sebagai bahan baku pupuk organik cair, media tanam, atau pakan ternak.'
        : 'Dipetik langsung saat tingkat kematangan optimal dan siap dikirim ke dapur atau tempat usaha Anda.';

    return `${productName} pilihan terbaik dari petani lokal di ${origin}. Ditanam dan dirawat dengan metode ${cultivation} untuk menghasilkan kualitas hasil panen yang unggul, bersih, dan berbobot.\n\n${typeText}\n\n💡 Saran Penyimpanan: Simpan di tempat yang sejuk dan berventilasi baik agar kesegaran dan cita rasa alaminya tetap terjaga maksimal.`;
  }

  /**
   * 3. ASISTEN PERTANIAN & CHATBOT AI PANENKU
   */
  async askPanenkuAI(
    userMessage: string,
    history: AIChatMessage[] = [],
    userRole: 'petani' | 'pembeli' = 'petani'
  ): Promise<string> {
    // Panggil Gemini jika tersedia
    if (GEMINI_API_KEY && GEMINI_API_KEY !== 'your-gemini-api-key-here') {
      const systemPrompt = `Anda adalah "Panenku AI", asisten agribisnis dan pertanian pintar nomor satu di Indonesia.
Peran pengguna saat ini: ${userRole}.
Karakter Anda: Ramah, solutif, edukatif, menguasai agronomi, pengendalian hama ramah lingkungan, kalender tanam, manajemen limbah organik, dan strategi harga pasar petani.
Berikan jawaban ringkas, jelas, gunakan poin-poin jika perlu, dan selalu menyemangati petani lokal.`;

      const formattedHistory = history
        .slice(-6)
        .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
        .join('\n');

      const fullPrompt = `${formattedHistory}\nUser: ${userMessage}\nAssistant:`;
      const aiReply = await this.callGemini(fullPrompt, systemPrompt);
      if (aiReply) {
        this.saveChatLog(userMessage, aiReply, userRole);
        return aiReply;
      }
    }

    // Intelligent Knowledge Base Response (Fallback)
    const reply = this.getHeuristicChatReply(userMessage, userRole);
    this.saveChatLog(userMessage, reply, userRole);
    return reply;
  }

  private getHeuristicChatReply(query: string, role: string): string {
    const q = query.toLowerCase();

    if (q.includes('harga') || q.includes('pasar') || q.includes('jual') || q.includes('rekomendasi harga')) {
      return `📊 **Rekomendasi Strategi Harga Panenku:**
1. **Riset Pasar Lokal**: Periksa harga komoditas sejenis di pasar induk terdekat Anda dan tambahkan margin 10-15% jika produk Anda memiliki keunggulan (misal: lebih segar, organik, atau disortir rapi).
2. **Pre-Order vs Siap Kirim**: Berikan diskon 5% untuk pembeli yang ikut Pre-Order sebelum panen guna memastikan seluruh kuota panen terserap habis tanpa risiko susut.
3. **Fitur Saran Harga AI**: Saat menambahkan produk di menu **Tambah Produk**, sistem AI Panenku akan otomatis menghitung rentang harga teroptimal berdasarkan komoditas Anda!`;
    }

    if (q.includes('hama') || q.includes('penyakit') || q.includes('busuk') || q.includes('kuning') || q.includes('ulat') || q.includes('wereng')) {
      return `🌱 **Panduan Pengendalian Hama & Penyakit Terpadu (PHT):**
1. **Identifikasi Dini**: Amati bagian bawah daun dan pucuk tanaman setiap pagi. Jika daun menggulung atau kuning keriting, waspadai serangan kutu kebul (thrips/aphids).
2. **Pestisida Nabati (Organik)**: Campuran ekstrak daun mimba, bawang putih, dan sedikit sabun colek alami sangat ampuh mengusir hama pengisap tanpa meninggalkan residu kimia beracun.
3. **Sanitasi Lahan**: Segera pangkas dan musnahkan daun atau buah yang membusuk (jangan dibiarkan di dekat tanaman sehat).
4. **Konsultasi Pakar**: Anda juga dapat menjadwalkan sesi langsung dengan Mentor Agronomi bersertifikat di menu **Konsultasi** Panenku!`;
    }

    if (q.includes('limbah') || q.includes('sekam') || q.includes('kompos') || q.includes('pupuk')) {
      return `♻️ **Monetisasi Limbah Pertanian (Cuan Tambahan Petani):**
1. **Sekam Padi**: Dapat dijual mentah ke peternakan ayam atau dibakar menjadi **Biochar Sekam** yang memiliki nilai jual 2-3x lipat untuk media tanam anggrek dan tanaman hias.
2. **Cabai/Sayur Sortir**: Jangan dibuang! Fermentasikan bersama EM4 dan molase untuk membuat **Pupuk Organik Cair (POC)** berkadar kalium dan nitrogen tinggi.
3. **Jual di Panenku**: Kunjungi menu **Limbah Pertanian** di dashboard untuk memasang listing limbah Anda secara gratis kepada industri daur ulang dan pembudidaya.`;
    }

    if (q.includes('tanam') || q.includes('pupuk') || q.includes('panen') || q.includes('air')) {
      return `🌾 **Tips Budidaya Efisien & Hasil Panen Maksimal:**
- **Kesehatan Akar**: Aplikasikan mikoriza atau trichoderma saat awal tanam untuk memperkuat serapan hara dan membentengi akar dari jamur fusarium.
- **Efisiensi Air**: Gunakan mulsa jerami atau plastik untuk menjaga kelembapan tanah, terutama saat memasuki musim kemarau.
- **Waktu Panen Terbaik**: Lakukan pemetikan pada pagi hari sebelum pukul 09.00 saat turgor sel tanaman masih tinggi agar hasil panen tidak cepat layu di perjalanan.`;
    }

    if (role === 'pembeli') {
      return `👋 Halo! Senang bertemu Anda di Panenku. Sebagai pembeli, Anda bisa:
- Membeli hasil panen segar langsung dari tangan petani pertama dengan harga adil.
- Mengikuti Pre-Order untuk mendapatkan sayur dan buah yang dipetik langsung saat Anda pesan.
- Menemukan produk organik dan limbah pertanian berkualitas untuk kebutuhan hobi kebun maupun bisnis Anda.

Ada komoditas tertentu yang sedang Anda cari hari ini?`;
    }

    return `👋 Halo Petani Hebat Panenku! Saya adalah Asisten AI Anda.
Saya siap membantu Anda dalam:
- 💡 **Saran Harga Cerdas**: Menentukan harga jual optimal untuk produk Anda.
- 🐛 **Solusi Hama & Penyakit**: Rekomendasi penanganan tanaman yang sakit.
- ♻️ **Pemanfaatan Limbah**: Cara mengubah limbah pertanian menjadi sumber pendapatan.
- 📅 **Manajemen Tanam & Panen**: Tips agrobisnis modern.

Silakan ketik pertanyaan Anda atau pilih topik di atas!`;
  }

  // Simpan riwayat chat ke Supabase jika tersedia
  private async saveChatLog(userQuery: string, botReply: string, userRole: string): Promise<void> {
    if (!isSupabaseConfigured) return;
    try {
      await supabase.from('ai_chat_logs').insert([
        { role: 'user', content: userQuery, user_role: userRole },
        { role: 'assistant', content: botReply, user_role: userRole },
      ]);
    } catch {
      // Non-blocking
    }
  }
}

export const aiService = new AIService();

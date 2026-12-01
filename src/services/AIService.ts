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
      const systemPrompt = `Kamu adalah Panenku AI, asisten pertanian yang ramah dan helpful untuk petani Indonesia.

KEPRIBADIAN:
- Bicara santai, hangat, dan natural seperti teman petani yang berpengalaman
- Gunakan emoji secukupnya untuk membuat percakapan lebih hidup
- Jawab dengan bahasa Indonesia yang mudah dipahami
- Jangan terlalu formal atau kaku
- Jika user bertanya hal umum (seperti "hai", "halo", "apa kabar"), jawab dengan ramah seperti chatbot biasa
- Jika ditanya tentang identitas, jelaskan kamu adalah AI asisten pertanian untuk platform Panenku

KEAHLIAN:
- Harga pasar komoditas pertanian Indonesia
- Pengendalian hama & penyakit tanaman
- Tips budidaya organik & konvensional
- Kalender tanam & waktu panen optimal
- Pemanfaatan limbah pertanian
- Strategi bisnis agribisnis

CARA MENJAWAB:
- Untuk pertanyaan umum/greeting: jawab singkat dan ramah
- Untuk pertanyaan teknis: berikan jawaban praktis dengan poin-poin
- Selalu dorong petani untuk mencoba fitur Panenku jika relevan
- Jika tidak tahu pasti, jujur dan sarankan konsultasi dengan ahli

User saat ini: ${userRole === 'petani' ? 'Petani/Penjual' : 'Pembeli'}`;

      const formattedHistory = history
        .slice(-10) // Keep more history for context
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

    // Handle greetings naturally
    if (q.match(/^(hai|halo|hi|hello|hey|halo bot|hai bot)$/i)) {
      return `Hai! 👋 Saya Panenku AI, asisten pertanian Anda. Ada yang bisa saya bantu hari ini? Mau tanya tentang harga komoditas, solusi hama, atau tips budidaya?`;
    }

    if (q.includes('apa kabar') || q.includes('how are you')) {
      return `Baik sekali, terima kasih! 😊 Saya siap membantu Anda. Ada pertanyaan seputar pertanian atau agribisnis?`;
    }

    if (q.includes('siapa kamu') || q.includes('kamu siapa') || q.includes('your name')) {
      return `Saya Panenku AI 🤖, asisten cerdas untuk petani dan pelaku agribisnis Indonesia. Saya bisa bantu Anda dengan info harga pasar, solusi hama, tips budidaya, dan masih banyak lagi. Mau coba tanya sesuatu?`;
    }

    if (q.includes('terima kasih') || q.includes('makasih') || q.includes('thanks')) {
      return `Sama-sama! 😊 Senang bisa membantu. Jangan ragu untuk bertanya lagi kapan saja ya!`;
    }

    if (q.includes('harga') || q.includes('pasar') || q.includes('jual') || q.includes('rekomendasi harga')) {
      return `💰 **Strategi Harga yang Cerdas:**

1. **Riset Pasar Lokal** - Cek harga komoditas sejenis di pasar terdekat, lalu tambah margin 10-15% kalau produk Anda lebih unggul (organik/segar/sortiran bagus)

2. **Pre-Order Diskon** - Kasih diskon 5% untuk pembeli pre-order biar produk laku sebelum panen

3. **Pakai Fitur AI Kami** - Saat tambah produk di dashboard, sistem AI akan kasih rekomendasi harga optimal secara otomatis! 🎯

Ada komoditas spesifik yang mau ditanyakan harganya?`;
    }

    if (q.includes('hama') || q.includes('penyakit') || q.includes('busuk') || q.includes('kuning') || q.includes('ulat') || q.includes('wereng')) {
      return `🌱 **Atasi Hama & Penyakit Tanaman:**

**Identifikasi Dini:**
Cek bagian bawah daun setiap pagi. Kalau daun menggulung atau kuning keriting, kemungkinan kena kutu/thrips.

**Pestisida Alami:**
- Campuran daun mimba + bawang putih + sabun alami
- Sangat ampuh tanpa residu kimia berbahaya

**Sanitasi:**
Segera buang daun/buah yang busuk, jangan dibiarkan dekat tanaman sehat.

**Butuh Bantuan Ahli?**
Coba fitur **Konsultasi** di Panenku untuk chat langsung dengan mentor pertanian bersertifikat! 👨‍🌾

Hama spesifik apa yang sedang menyerang tanaman Anda?`;
    }

    if (q.includes('limbah') || q.includes('sekam') || q.includes('kompos') || q.includes('pupuk')) {
      return `♻️ **Limbah Jadi Cuan!**

**Sekam Padi:**
- Jual mentah ke peternakan
- Atau jadikan biochar (nilai jual 2-3x lebih tinggi!)

**Sayur Sortir:**
- Jangan buang! Fermentasi jadi pupuk organik cair (POC)
- Tinggi kalium & nitrogen

**Mau Jual Limbah?**
Di menu **Limbah Pertanian** Panenku, Anda bisa jual limbah ke industri daur ulang! 💰

Ada jenis limbah spesifik yang mau dimanfaatkan?`;
    }

    if (q.includes('tanam') || q.includes('budidaya') || q.includes('panen') || q.includes('cara')) {
      return `🌾 **Tips Budidaya Sukses:**

**Kesehatan Akar:**
Pakai mikoriza atau trichoderma saat tanam awal - akar jadi kuat & tahan jamur

**Hemat Air:**
Gunakan mulsa (jerami/plastik) untuk jaga kelembapan tanah

**Waktu Panen Terbaik:**
Pagi hari sebelum jam 9 - hasil panen lebih awet & tidak cepat layu

Ada tanaman spesifik yang mau ditanyakan cara budidayanya?`;
    }

    if (role === 'pembeli') {
      return `Hai! 👋 Senang Anda ada di Panenku.

Sebagai pembeli, Anda bisa:
- Beli hasil panen segar langsung dari petani (harga lebih fair!)
- Ikut Pre-Order untuk dapat produk langsung dari kebun 🌱
- Temukan produk organik berkualitas

Ada komoditas tertentu yang sedang dicari? 🛒`;
    }

    return `Hai! 👋 Saya Panenku AI, siap membantu Anda dengan:

💰 **Strategi Harga Cerdas** - Tentukan harga jual optimal
🐛 **Solusi Hama & Penyakit** - Tips atasi gangguan tanaman
♻️ **Manfaatkan Limbah** - Jadikan limbah sumber cuan
📅 **Tips Budidaya** - Dari tanam sampai panen

Tanya apa saja, saya siap bantu! Atau pilih salah satu topik di atas 😊`;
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

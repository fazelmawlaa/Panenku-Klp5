import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Sparkles,
  CheckCircle2,
  Calendar,
  Store,
  DollarSign,
  Package,
  MapPin,
  Loader2,
} from 'lucide-react';
import { SellerSidebar } from '@/components/layout/SellerSidebar';
import { AIPriceRecommender } from '@/components/ai/AIPriceRecommender';
import { productService } from '@/services';
import { aiService } from '@/services/AIService';
import { authService } from '@/services/AuthService';
import type { ProductType } from '@/types';
import bgDashboard from '@/assets/bg_dashboard.jpg';

const CATEGORIES = [
  'Sayuran',
  'Buah',
  'Beras & Pangan',
  'Kopi',
  'Limbah Pertanian',
  'Herbal & Rempah',
  'Alat & Media Tanam',
];

const PRESET_IMAGES = [
  { label: 'Cabai Merah', url: '/images/cabe-calang.jpg' },
  { label: 'Kopi Arabika', url: '/images/kopi-arabika.jpg' },
  { label: 'Sekam Padi', url: '/images/sekam-padi.jpg' },
  { label: 'Bawang Merah', url: '/images/bawang-merah.jpg' },
  { label: 'Cabai Busuk / Sortir', url: '/images/cabai-busuk.jpg' },
];

export const SellerAddProductPage: React.FC = () => {
  const navigate = useNavigate();
  const currentUser = authService.getCurrentUser();

  // Form states
  const [name, setName] = useState('');
  const [type, setType] = useState<ProductType>('ready');
  const [category, setCategory] = useState('Sayuran');
  const [cultivation, setCultivation] = useState<'Organik' | 'Konvensional'>('Organik');
  const [origin, setOrigin] = useState(currentUser?.location || 'Aceh Jaya');
  const [pricePerUnit, setPricePerUnit] = useState<number>(0);
  const [unit, setUnit] = useState<'kg' | 'pcs'>('kg');
  const [stock, setStock] = useState<number>(100);
  const [maxStock, setMaxStock] = useState<number>(100);
  const [harvestDate, setHarvestDate] = useState('');
  const [image, setImage] = useState(PRESET_IMAGES[0].url);
  const [description, setDescription] = useState('');

  // AI & submission states
  const [isGeneratingDesc, setIsGeneratingDesc] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState(false);

  const handleGenerateDescription = async () => {
    if (!name.trim()) {
      alert('Silakan isi nama produk terlebih dahulu.');
      return;
    }

    setIsGeneratingDesc(true);
    try {
      const generated = await aiService.generateProductDescription({
        productName: name,
        category,
        cultivation,
        origin,
        type,
      });
      setDescription(generated);
    } catch (e) {
      console.error('Failed to generate description:', e);
    } finally {
      setIsGeneratingDesc(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      alert('Nama produk wajib diisi.');
      return;
    }
    if (pricePerUnit <= 0) {
      alert('Harga produk harus lebih dari Rp 0.');
      return;
    }
    if (stock <= 0) {
      alert('Jumlah stok harus lebih dari 0.');
      return;
    }

    setIsSubmitting(true);

    try {
      await productService.addProduct({
        name: name.trim(),
        type,
        category,
        origin: origin.trim(),
        sellerName: currentUser?.name || 'Muhammad Fazel Mawla',
        pricePerUnit: Number(pricePerUnit),
        unit,
        stock: Number(stock),
        maxStock: maxStock ? Number(maxStock) : Number(stock),
        harvestDate: type === 'preorder' && harvestDate ? harvestDate : undefined,
        cultivation,
        image: image || '/images/default-product.jpg',
        description: description.trim(),
        rating: 5,
      });

      setSuccessMsg(true);
      setTimeout(() => {
        navigate('/penjual/produk');
      }, 1500);
    } catch (err) {
      console.error('Gagal menambahkan produk:', err);
      alert('Terjadi kesalahan saat menyimpan produk.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-50 text-gray-800 font-sans">
      <SellerSidebar />

      <main className="flex-1 overflow-y-auto">
        {/* Header Banner */}
        <div className="relative bg-emerald-800 text-white overflow-hidden">
          <div className="absolute inset-0 opacity-15">
            <img src={bgDashboard} alt="Background" className="w-full h-full object-cover" />
          </div>
          <div className="relative max-w-5xl mx-auto px-6 py-8">
            <div className="flex items-center gap-3 mb-2">
              <Link
                to="/penjual/produk"
                className="inline-flex items-center gap-1.5 text-xs text-emerald-200 hover:text-white transition"
              >
                <ArrowLeft className="w-4 h-4" />
                Kembali ke Manajemen Produk
              </Link>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h1 className="text-2xl font-black tracking-tight text-white flex items-center gap-2">
                  Tambah Produk Komoditas Baru
                  <span className="text-xs bg-emerald-700/80 text-emerald-100 px-2.5 py-0.5 rounded-full font-medium border border-emerald-600">
                    AI Enabled
                  </span>
                </h1>
                <p className="text-sm text-emerald-100/90 mt-1">
                  Pasang produk panen atau limbah pertanian Anda dengan rekomendasi harga cerdas dari AI
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Content Container */}
        <div className="max-w-5xl mx-auto px-6 py-8">
          {successMsg && (
            <div className="mb-6 bg-emerald-50 border border-emerald-300 rounded-xl p-4 flex items-center gap-3 text-emerald-900 shadow-sm animate-fade-in">
              <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
              <div>
                <p className="font-bold text-sm">Produk Berhasil Ditambahkan!</p>
                <p className="text-xs text-emerald-700 mt-0.5">
                  Produk tersimpan di database Supabase dan langsung tampil di marketplace. Mengalihkan...
                </p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Bagian 1: Detail Komoditas */}
            <div className="bg-white rounded-2xl border border-gray-200/80 p-6 shadow-xs space-y-5">
              <h3 className="text-base font-bold text-gray-900 flex items-center gap-2 border-b border-gray-100 pb-3">
                <Store className="w-5 h-5 text-emerald-600" />
                1. Informasi Komoditas & Kategori
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Nama Produk */}
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    Nama Produk / Komoditas <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Contoh: Beras Pandan Wangi Organik, Cabai Merah Keriting, Sekam Padi"
                    className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-hidden transition"
                  />
                  <p className="text-[11px] text-gray-500 mt-1">
                    Gunakan nama spesifik agar AI dapat memberikan rekomendasi harga yang akurat.
                  </p>
                </div>

                {/* Tipe Penjualan */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    Tipe Penjualan <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as ProductType)}
                    className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-hidden bg-white"
                  >
                    <option value="ready">Panen Siap Kirim (Ready Stock)</option>
                    <option value="preorder">Pre-Order (Beli Sebelum Panen)</option>
                    <option value="limbah">Limbah Pertanian / Biomassa</option>
                    <option value="alat">Alat & Sarana Pertanian</option>
                  </select>
                </div>

                {/* Kategori */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    Kategori <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-hidden bg-white"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Metode Budidaya */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    Metode Budidaya
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setCultivation('Organik')}
                      className={`px-3 py-2 rounded-xl text-xs font-bold border transition ${
                        cultivation === 'Organik'
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                          : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      🌿 Organik (Bebas Kimia)
                    </button>
                    <button
                      type="button"
                      onClick={() => setCultivation('Konvensional')}
                      className={`px-3 py-2 rounded-xl text-xs font-bold border transition ${
                        cultivation === 'Konvensional'
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                          : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      🌾 Konvensional
                    </button>
                  </div>
                </div>

                {/* Asal Daerah */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    Lokasi Asal / Kebun <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      required
                      value={origin}
                      onChange={(e) => setOrigin(e.target.value)}
                      placeholder="Contoh: Cianjur, Aceh Jaya, Brebes"
                      className="w-full pl-9 pr-3.5 py-2.5 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-hidden"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Bagian 2: AI Price Recommender Widget */}
            <AIPriceRecommender
              productName={name}
              category={category}
              type={type}
              origin={origin}
              cultivation={cultivation}
              unit={unit}
              currentPrice={pricePerUnit}
              onApplyPrice={(val) => setPricePerUnit(val)}
            />

            {/* Bagian 3: Harga & Stok */}
            <div className="bg-white rounded-2xl border border-gray-200/80 p-6 shadow-xs space-y-5">
              <h3 className="text-base font-bold text-gray-900 flex items-center gap-2 border-b border-gray-100 pb-3">
                <DollarSign className="w-5 h-5 text-emerald-600" />
                2. Penetapan Harga & Ketersediaan Stok
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {/* Harga per Satuan */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    Harga Jual (Rp) <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-xs font-bold text-gray-400">
                      Rp
                    </span>
                    <input
                      type="number"
                      required
                      min={100}
                      value={pricePerUnit || ''}
                      onChange={(e) => setPricePerUnit(Number(e.target.value))}
                      placeholder="Contoh: 25000"
                      className="w-full pl-9 pr-3.5 py-2.5 border border-gray-300 rounded-xl text-sm font-semibold text-gray-900 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-hidden"
                    />
                  </div>
                </div>

                {/* Satuan Unit */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    Satuan Unit <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value as 'kg' | 'pcs')}
                    className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-hidden bg-white"
                  >
                    <option value="kg">Kilogram (kg)</option>
                    <option value="pcs">Pieces / Buah (pcs)</option>
                  </select>
                </div>

                {/* Jumlah Stok */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    Jumlah Stok ({unit}) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={stock || ''}
                    onChange={(e) => {
                      const s = Number(e.target.value);
                      setStock(s);
                      if (s > maxStock) setMaxStock(s);
                    }}
                    className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-hidden"
                  />
                </div>

                {/* Tanggal Panen (Khusus Pre-Order) */}
                {type === 'preorder' && (
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-gray-700 mb-1.5 flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-emerald-600" />
                      Estimasi Tanggal Panen Raya <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      required={type === 'preorder'}
                      value={harvestDate}
                      onChange={(e) => setHarvestDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-hidden"
                    />
                    <p className="text-[11px] text-gray-500 mt-1">
                      Pembeli akan memesan berdasarkan kepastian tanggal siap panen Anda.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Bagian 4: Gambar & Deskripsi dengan AI Generator */}
            <div className="bg-white rounded-2xl border border-gray-200/80 p-6 shadow-xs space-y-5">
              <h3 className="text-base font-bold text-gray-900 flex items-center gap-2 border-b border-gray-100 pb-3">
                <Package className="w-5 h-5 text-emerald-600" />
                3. Foto & Deskripsi Produk
              </h3>

              {/* Preset Foto & Input URL */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Foto Produk (Pilih Preset Cepat atau Masukkan URL Gambar)
                </label>
                <div className="flex flex-wrap gap-2 mb-3">
                  {PRESET_IMAGES.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setImage(preset.url)}
                      className={`px-3 py-1.5 text-xs rounded-lg border transition ${
                        image === preset.url
                          ? 'bg-emerald-600 text-white border-emerald-600 font-bold'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200 border-gray-200'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={image}
                  onChange={(e) => setImage(e.target.value)}
                  placeholder="URL Gambar Produk (https://... atau /images/...)"
                  className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl text-xs text-gray-700 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-hidden"
                />
              </div>

              {/* Deskripsi dengan AI Generator Button */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-gray-700">
                    Deskripsi Lengkap Produk
                  </label>
                  <button
                    type="button"
                    onClick={handleGenerateDescription}
                    disabled={isGeneratingDesc || !name.trim()}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800 disabled:opacity-50 cursor-pointer transition"
                  >
                    {isGeneratingDesc ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        AI Sedang Menulis...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                        ✨ Buat Deskripsi Otomatis dengan AI
                      </>
                    )}
                  </button>
                </div>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Ceritakan keunggulan komoditas Anda, cara panen, rasa, atau klik tombol 'Buat Deskripsi Otomatis dengan AI' di atas!"
                  className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-hidden leading-relaxed"
                />
              </div>
            </div>

            {/* Submit & Cancel Buttons */}
            <div className="flex items-center justify-end gap-3 pt-4">
              <Link
                to="/penjual/produk"
                className="px-5 py-2.5 text-xs font-bold text-gray-600 hover:bg-gray-200 rounded-xl transition"
              >
                Batal
              </Link>
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-bold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 rounded-xl shadow-md transition cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Menyimpan ke Supabase...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    Simpan Produk ke Panenku
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
};

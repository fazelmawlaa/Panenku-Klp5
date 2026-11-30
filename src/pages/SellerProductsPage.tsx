import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Plus,
  Search,
  Store,
  Trash2,
  ExternalLink,
} from 'lucide-react';
import { SellerSidebar } from '@/components/layout/SellerSidebar';
import { productService } from '@/services';
import type { Product } from '@/types';
import bgDashboard from '@/assets/bg_dashboard.jpg';

interface SellerProductsPageProps {
  initialType?: string;
}

export const SellerProductsPage: React.FC<SellerProductsPageProps> = ({ initialType }) => {
  const [searchParams] = useSearchParams();
  const defaultTab = initialType || searchParams.get('type') || 'all';

  const [products, setProducts] = useState<Product[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<string>(defaultTab);
  const [loading, setLoading] = useState(true);

  const loadProducts = async () => {
    setLoading(true);
    try {
      const data = await productService.fetchFromSupabase();
      setProducts(data);
    } catch {
      setProducts(productService.getAll());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const handleDelete = async (id: string, name: string) => {
    if (window.confirm(`Yakin ingin menghapus produk "${name}"?`)) {
      await productService.deleteProduct(id);
      setProducts((prev) => prev.filter((p) => p.id !== id));
    }
  };

  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.origin.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesType = selectedType === 'all' || p.type === selectedType;
    return matchesSearch && matchesType;
  });

  const totalOrganic = products.filter((p) => p.cultivation === 'Organik').length;
  const totalPreorder = products.filter((p) => p.type === 'preorder').length;
  const totalLimbah = products.filter((p) => p.type === 'limbah').length;

  const formatRupiah = (val: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(val);
  };

  return (
    <div className="flex min-h-screen bg-gray-50 text-gray-800 font-sans">
      <SellerSidebar />

      <main className="flex-1 overflow-y-auto">
        {/* Banner Header */}
        <div className="relative bg-emerald-800 text-white overflow-hidden">
          <div className="absolute inset-0 opacity-15">
            <img src={bgDashboard} alt="Background" className="w-full h-full object-cover" />
          </div>
          <div className="relative max-w-7xl mx-auto px-6 py-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h1 className="text-2xl font-black tracking-tight text-white flex items-center gap-2">
                  Manajemen Produk & Hasil Panen
                </h1>
                <p className="text-sm text-emerald-100/90 mt-1">
                  Kelola katalog hasil bumi, atur kuota pre-order, dan optimalkan harga dengan AI
                </p>
              </div>

              <Link
                to="/penjual/produk/tambah"
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-white text-emerald-800 font-bold text-xs rounded-xl shadow-md hover:bg-emerald-50 transition shrink-0"
              >
                <Plus className="w-4 h-4" />
                Tambah Produk Baru
              </Link>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
          {/* Quick Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-gray-200/80 shadow-xs">
              <p className="text-xs font-semibold text-gray-500">Total Produk Aktif</p>
              <p className="text-2xl font-black text-gray-900 mt-1">{products.length}</p>
              <p className="text-[11px] text-emerald-600 mt-0.5">Tersedia di marketplace</p>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-gray-200/80 shadow-xs">
              <p className="text-xs font-semibold text-gray-500">Produk Organik</p>
              <p className="text-2xl font-black text-emerald-700 mt-1">{totalOrganic}</p>
              <p className="text-[11px] text-gray-500 mt-0.5">Bebas pestisida sintetis</p>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-gray-200/80 shadow-xs">
              <p className="text-xs font-semibold text-gray-500">Pre-Order Musim Panen</p>
              <p className="text-2xl font-black text-blue-600 mt-1">{totalPreorder}</p>
              <p className="text-[11px] text-gray-500 mt-0.5">Pesanan panen terjadwal</p>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-gray-200/80 shadow-xs">
              <p className="text-xs font-semibold text-gray-500">Limbah Pertanian</p>
              <p className="text-2xl font-black text-amber-600 mt-1">{totalLimbah}</p>
              <p className="text-[11px] text-gray-500 mt-0.5">Sirkular ekonomi bernilai rupiah</p>
            </div>
          </div>

          {/* Search & Filter Toolbar */}
          <div className="bg-white p-4 rounded-2xl border border-gray-200/80 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama komoditas, kategori, daerah..."
                className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 outline-hidden"
              />
            </div>

            {/* Filter Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
              {[
                { id: 'all', label: 'Semua Produk' },
                { id: 'ready', label: 'Siap Panen' },
                { id: 'preorder', label: 'Pre-Order' },
                { id: 'limbah', label: 'Limbah Pertanian' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setSelectedType(tab.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition cursor-pointer ${
                    selectedType === tab.id
                      ? 'bg-emerald-700 text-white shadow-xs'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Product Table */}
          <div className="bg-white rounded-2xl border border-gray-200/80 shadow-xs overflow-hidden">
            {loading ? (
              <div className="p-12 text-center text-xs text-gray-500">
                Memuat produk dari Supabase...
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="p-12 text-center space-y-3">
                <Store className="w-12 h-12 text-gray-300 mx-auto" />
                <h4 className="text-sm font-bold text-gray-700">Belum ada produk yang cocok</h4>
                <p className="text-xs text-gray-500 max-w-sm mx-auto">
                  Tambahkan produk panen atau ubah kata kunci pencarian Anda.
                </p>
                <Link
                  to="/penjual/produk/tambah"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs hover:bg-emerald-800 transition"
                >
                  <Plus className="w-4 h-4" />
                  Tambah Produk Sekarang
                </Link>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 border-b border-gray-200/80 text-gray-500 font-semibold uppercase tracking-wider">
                    <tr>
                      <th className="py-3.5 px-4">Produk</th>
                      <th className="py-3.5 px-4">Tipe & Budidaya</th>
                      <th className="py-3.5 px-4">Asal Kebun</th>
                      <th className="py-3.5 px-4">Harga / Satuan</th>
                      <th className="py-3.5 px-4">Stok</th>
                      <th className="py-3.5 px-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredProducts.map((p) => (
                      <tr key={p.id} className="hover:bg-gray-50/80 transition">
                        {/* Foto & Nama */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={p.image}
                              alt={p.name}
                              className="w-12 h-12 rounded-xl object-cover border border-gray-200 shrink-0"
                              onError={(e) => {
                                (e.target as HTMLImageElement).src =
                                  'https://images.unsplash.com/photo-1542838132-92c53300491e?w=100';
                              }}
                            />
                            <div>
                              <p className="font-bold text-gray-900 text-sm">{p.name}</p>
                              <p className="text-gray-500 text-[11px]">{p.category}</p>
                            </div>
                          </div>
                        </td>

                        {/* Tipe & Budidaya */}
                        <td className="py-3.5 px-4">
                          <div className="flex flex-col gap-1 items-start">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                p.type === 'preorder'
                                  ? 'bg-blue-100 text-blue-800'
                                  : p.type === 'limbah'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {p.type === 'preorder'
                                ? 'Pre-Order'
                                : p.type === 'limbah'
                                ? 'Limbah'
                                : 'Siap Panen'}
                            </span>
                            {p.cultivation && (
                              <span className="text-[11px] text-gray-600">
                                {p.cultivation === 'Organik' ? '🌿 Organik' : '🌾 Konvensional'}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Asal Kebun */}
                        <td className="py-3.5 px-4 text-gray-600">{p.origin}</td>

                        {/* Harga */}
                        <td className="py-3.5 px-4">
                          <p className="font-bold text-gray-900 text-sm">
                            {formatRupiah(p.pricePerUnit)}
                          </p>
                          <span className="text-[10px] text-gray-500">per {p.unit}</span>
                        </td>

                        {/* Stok */}
                        <td className="py-3.5 px-4">
                          <p className="font-bold text-gray-800">
                            {p.stock} {p.unit}
                          </p>
                          {p.harvestDate && (
                            <p className="text-[10px] text-blue-600">Panen: {p.harvestDate}</p>
                          )}
                        </td>

                        {/* Aksi */}
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Link
                              to={`/pembeli/produk/${p.id}`}
                              target="_blank"
                              rel="noreferrer"
                              className="p-1.5 text-gray-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition"
                              title="Lihat di Marketplace"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </Link>

                            <button
                              type="button"
                              onClick={() => handleDelete(p.id, p.name)}
                              className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                              title="Hapus Produk"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import bgDashboard from '@/assets/bg_dashboard.jpg';
import {
  ClipboardList,
  Search,
  X,
  Clock,
  CheckCircle2,
  Loader2,
  Sprout,
  Truck,
  PackageCheck,
  XCircle,
  Check,
  AlertTriangle,
  User,
  MapPin,
  Phone,
} from 'lucide-react';
import type { OrderStatus } from '@/types';
import { orderService, authService } from '@/services';

// ── Types & Mock Data ──────────────────────────────────────────────

interface SellerOrder {
  id: string;
  buyerName: string;
  productName: string;
  productCategory: string;
  qty: number;
  unit: string;
  total: number;
  status: OrderStatus;
  createdAt: string;
  notes?: string;
}

// ==============================================================================
// DATA DUMMY TELAH DIHAPUS - Semua order sekarang dari Supabase
// ==============================================================================

const MOCK_ORDERS: SellerOrder[] = [];

// ── Status Config ─────────────────────────────────────────────────

const STATUS_CONFIG: Record<
  string,
  { label: string; icon: React.ComponentType<{ className?: string }>; color: string; bg: string; border: string }
> = {
  Semua: { label: 'Semua', icon: ClipboardList, color: 'text-neutral-700', bg: 'bg-neutral-100', border: 'border-neutral-200' },
  Menunggu: { label: 'Menunggu', icon: Clock, color: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-200' },
  Dibayar: { label: 'Paid', icon: CheckCircle2, color: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-200' },
  Diproses: { label: 'Diproses', icon: Loader2, color: 'text-violet-700', bg: 'bg-violet-50', border: 'border-violet-200' },
  'Sedang Panen': { label: 'Sedang Panen', icon: Sprout, color: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-200' },
  Pengiriman: { label: 'Pengiriman', icon: Truck, color: 'text-sky-700', bg: 'bg-sky-50', border: 'border-sky-200' },
  Selesai: { label: 'Selesai', icon: PackageCheck, color: 'text-[#007a3d]', bg: 'bg-emerald-50', border: 'border-emerald-200' },
  Ditolak: { label: 'Dibatalkan', icon: XCircle, color: 'text-red-700', bg: 'bg-red-50', border: 'border-red-200' },
};

const TAB_STATUSES: { key: OrderStatus | 'Semua'; label: string }[] = [
  { key: 'Semua', label: 'SEMUA' },
  { key: 'Menunggu', label: 'MENUNGGU' },
  { key: 'Dibayar', label: 'DIBAYAR' },
  { key: 'Diproses', label: 'DIPROSES' },
  { key: 'Sedang Panen', label: 'SEDANG PANEN' },
  { key: 'Pengiriman', label: 'PENGIRIMAN' },
  { key: 'Selesai', label: 'SELESAI' },
  { key: 'Ditolak', label: 'DIBATALKAN' },
];

// ── StatusBadge ───────────────────────────────────────────────────

const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG['Menunggu'];
  const Icon = cfg.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-[10px] font-extrabold px-2.5 py-1 rounded-full border ${cfg.color} ${cfg.bg} ${cfg.border} uppercase tracking-wider`}
    >
      <Icon className="w-3 h-3" />
      {cfg.label}
    </span>
  );
};

// ── Order Card ────────────────────────────────────────────────────

const OrderCard: React.FC<{
  order: SellerOrder;
  onUpdateStatus: (id: string, status: OrderStatus) => void;
  onViewDetail: (order: SellerOrder) => void;
}> = ({ order, onUpdateStatus, onViewDetail }) => {
  const [isUpdating, setIsUpdating] = useState(false);
  
  const formatRupiah = (n: number) => 'Rp' + n.toLocaleString('id-ID');
  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

  // Determine available status options based on current status
  const getStatusOptions = (): OrderStatus[] => {
    // For pre-order products, include "Sedang Panen"
    // For regular products, skip "Sedang Panen"
    return ['Menunggu', 'Dibayar', 'Diproses', 'Sedang Panen', 'Pengiriman', 'Selesai', 'Ditolak'];
  };

  const handleStatusChange = async (newStatus: OrderStatus) => {
    if (newStatus === order.status) return;
    
    setIsUpdating(true);
    onUpdateStatus(order.id, newStatus);
    
    // Simulate API delay
    setTimeout(() => {
      setIsUpdating(false);
    }, 300);
  };

  return (
    <div className="w-full bg-white rounded-3xl border border-[#e5ebe5] shadow-xs hover:shadow-sm transition-all duration-200 overflow-hidden">
      {/* Card Header */}
      <div className="flex items-center justify-between px-6 py-3.5 border-b border-gray-100 bg-[#fafcfa]">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">
            ID PESANAN · {order.id}
          </span>
          <span className="hidden sm:block w-px h-3.5 bg-gray-200" />
          <span className="hidden sm:block text-[11px] text-gray-400 font-medium">
            {formatDate(order.createdAt)}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider">
            TOTAL TAGIHAN
          </span>
          <span className="text-sm sm:text-base font-black text-[#006738] tracking-tight">
            {formatRupiah(order.total)}
          </span>
        </div>
      </div>

      {/* Card Body */}
      <div className="px-6 py-5">
        {/* Product Title */}
        <h3 className="text-base sm:text-lg font-black text-[#111827] tracking-tight mb-4">
          {order.productName}
        </h3>

        {/* Info Grid: 3 columns */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
          <div className="bg-[#f8faf8] rounded-2xl px-4 py-3 border border-[#edf2ed]">
            <p className="text-[10px] font-extrabold text-gray-400 uppercase tracking-widest mb-1">
              PEMBELI / MITRA
            </p>
            <p className="text-xs sm:text-sm font-bold text-gray-900 truncate">{order.buyerName}</p>
          </div>

          <div className="bg-[#f8faf8] rounded-2xl px-4 py-3 border border-[#edf2ed]">
            <p className="text-[10px] font-extrabold text-gray-400 uppercase tracking-widest mb-1">
              VOLUME PESANAN
            </p>
            <p className="text-xs sm:text-sm font-bold text-gray-900">
              {order.qty} {order.unit}
            </p>
          </div>

          <div className="bg-[#f8faf8] rounded-2xl px-4 py-3 border border-[#edf2ed] flex flex-col justify-center">
            <p className="text-[10px] font-extrabold text-gray-400 uppercase tracking-widest mb-2">
              {order.productCategory === 'Konsultasi' ? 'STATUS PEMBAYARAN' : 'STATUS PENGIRIMAN'}
            </p>
            <div className="relative">
              <select
                value={order.status}
                onChange={(e) => handleStatusChange(e.target.value as OrderStatus)}
                disabled={isUpdating}
                className="w-full px-3 py-1.5 text-xs font-bold rounded-lg border border-gray-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 appearance-none cursor-pointer disabled:opacity-50"
                style={{
                  color: STATUS_CONFIG[order.status]?.color.replace('text-', '') || '#000',
                }}
              >
                {getStatusOptions().map((status) => (
                  <option key={status} value={status}>
                    {STATUS_CONFIG[status]?.label || status}
                  </option>
                ))}
              </select>
              <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none">
                {isUpdating ? (
                  <Loader2 className="w-3 h-3 animate-spin text-gray-400" />
                ) : (
                  <svg className="w-3 h-3 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Notes if available */}
        {order.notes && (
          <div className="flex items-start gap-2 mb-4 p-3 bg-amber-50/70 border border-amber-200/70 rounded-xl">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
            <p className="text-xs text-amber-800 font-medium">{order.notes}</p>
          </div>
        )}

        {/* Action Buttons - Modern & Contextual */}
        <div className="space-y-2 pt-3 border-t border-gray-100">
          {/* Primary Actions */}
          <div className="flex flex-wrap items-center gap-2">
            {order.status === 'Menunggu' && (
              <>
                <button
                  type="button"
                  onClick={() => onUpdateStatus(order.id, 'Dibayar')}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition shadow-sm"
                >
                  <Check className="w-3.5 h-3.5" />
                  Verifikasi Pembayaran
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateStatus(order.id, 'Ditolak')}
                  className="inline-flex items-center justify-center gap-1.5 bg-white hover:bg-red-50 text-red-600 border border-red-300 text-xs font-bold px-4 py-2.5 rounded-xl transition"
                >
                  <X className="w-3.5 h-3.5" />
                  Tolak
                </button>
              </>
            )}

            {order.status === 'Dibayar' && (
              <button
                type="button"
                onClick={() => onUpdateStatus(order.id, 'Diproses')}
                className="w-full inline-flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition shadow-sm"
              >
                <Loader2 className="w-3.5 h-3.5" />
                Proses Pesanan
              </button>
            )}

            {order.status === 'Diproses' && (
              <button
                type="button"
                onClick={() => onUpdateStatus(order.id, 'Sedang Panen')}
                className="w-full inline-flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition shadow-sm"
              >
                <Sprout className="w-3.5 h-3.5" />
                Mulai Panen
              </button>
            )}

            {order.status === 'Sedang Panen' && (
              <button
                type="button"
                onClick={() => onUpdateStatus(order.id, 'Pengiriman')}
                className="w-full inline-flex items-center justify-center gap-1.5 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition shadow-sm"
              >
                <Truck className="w-3.5 h-3.5" />
                Kirim Pesanan
              </button>
            )}

            {order.status === 'Pengiriman' && (
              <button
                type="button"
                onClick={() => onUpdateStatus(order.id, 'Selesai')}
                className="w-full inline-flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition shadow-sm"
              >
                <PackageCheck className="w-3.5 h-3.5" />
                Tandai Selesai
              </button>
            )}

            {order.status === 'Selesai' && (
              <div className="w-full inline-flex items-center justify-center gap-1.5 text-emerald-700 text-xs font-bold bg-emerald-50 px-4 py-2.5 rounded-xl border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Pesanan Selesai
              </div>
            )}

            {order.status === 'Ditolak' && (
              <div className="w-full inline-flex items-center justify-center gap-1.5 text-red-600 text-xs font-bold bg-red-50 px-4 py-2.5 rounded-xl border border-red-200">
                <XCircle className="w-3.5 h-3.5" />
                Pesanan Dibatalkan
              </div>
            )}
          </div>

          {/* View Detail Button */}
          <button
            type="button"
            onClick={() => onViewDetail(order)}
            className="w-full inline-flex items-center justify-center gap-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold px-4 py-2 rounded-xl transition"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
            Lihat Detail Pesanan
          </button>
        </div>
      </div>
    </div>
  );
};

// ── Order Detail Modal ────────────────────────────────────────────────

const OrderDetailModal: React.FC<{
  order: SellerOrder;
  onClose: () => void;
}> = ({ order, onClose }) => {
  const formatRupiah = (n: number) => 'Rp' + n.toLocaleString('id-ID');
  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between rounded-t-3xl">
          <div>
            <h3 className="text-lg font-bold text-gray-900">Detail Pesanan</h3>
            <p className="text-xs text-gray-500 mt-0.5">ID: {order.id}</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Content */}
        <div className="px-6 py-5 space-y-5">
          {/* Order Info */}
          <div className="bg-gray-50 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-gray-500 uppercase">Tanggal Pesanan</span>
              <span className="text-sm font-semibold text-gray-900">{formatDate(order.createdAt)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-gray-500 uppercase">Status</span>
              <StatusBadge status={order.status} />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-gray-500 uppercase">Total Pembayaran</span>
              <span className="text-lg font-black text-emerald-700">{formatRupiah(order.total)}</span>
            </div>
          </div>

          {/* Buyer Info */}
          <div>
            <h4 className="text-sm font-bold text-gray-900 mb-3">Informasi Pembeli</h4>
            <div className="bg-gray-50 rounded-2xl p-4 space-y-2">
              <div className="flex items-start gap-2">
                <User className="w-4 h-4 text-gray-400 mt-0.5" />
                <div>
                  <p className="text-xs text-gray-500">Nama Pembeli</p>
                  <p className="text-sm font-semibold text-gray-900">{order.buyerName}</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-gray-400 mt-0.5" />
                <div>
                  <p className="text-xs text-gray-500">Alamat Pengiriman</p>
                  <p className="text-sm text-gray-700">Jl. Teuku Nyak Arief No. 45, Syiah Kuala, Banda Aceh, Aceh 23111</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Phone className="w-4 h-4 text-gray-400 mt-0.5" />
                <div>
                  <p className="text-xs text-gray-500">No. Telepon</p>
                  <p className="text-sm text-gray-700">+62 812-6900-1234</p>
                </div>
              </div>
            </div>
          </div>

          {/* Product Info */}
          <div>
            <h4 className="text-sm font-bold text-gray-900 mb-3">Produk Pesanan</h4>
            <div className="bg-gray-50 rounded-2xl p-4">
              <div className="flex items-center justify-between mb-2">
                <p className="font-bold text-gray-900">{order.productName}</p>
                <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-2 py-1 rounded-full">
                  {order.productCategory}
                </span>
              </div>
              <p className="text-sm text-gray-600">Jumlah: {order.qty} {order.unit}</p>
            </div>
          </div>

          {/* Notes */}
          {order.notes && (
            <div>
              <h4 className="text-sm font-bold text-gray-900 mb-3">Catatan Pesanan</h4>
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
                <p className="text-sm text-amber-900">{order.notes}</p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-white border-t border-gray-200 px-6 py-4 rounded-b-3xl">
          <button
            onClick={onClose}
            className="w-full bg-gray-700 hover:bg-gray-800 text-white font-bold py-3 rounded-xl transition"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};

// ── Main Page Component ───────────────────────────────────────────

export const SellerOrdersPage: React.FC = () => {
  const currentUser = authService.getCurrentUser();
  const [orders, setOrders] = useState<SellerOrder[]>(MOCK_ORDERS);
  const [filterStatus, setFilterStatus] = useState<OrderStatus | 'Semua'>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<SellerOrder | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  useEffect(() => {
    loadOrders();
    
    // Reload when window gets focus
    const handleFocus = () => {
      loadOrders();
    };
    
    window.addEventListener('focus', handleFocus);
    
    return () => {
      window.removeEventListener('focus', handleFocus);
    };
  }, []);

  const loadOrders = () => {
    // Fetch orders for current seller only
    orderService.fetchFromSupabase(currentUser?.id).then((dbOrders) => {
      if (dbOrders && dbOrders.length > 0) {
        // Group orders by ID to combine multiple products
        const groupedOrders = new Map<string, SellerOrder>();
        
        for (const ord of dbOrders) {
          if (ord.items && ord.items.length > 0) {
            // Combine all products from same order
            const products = ord.items.map(itm => itm.product.name).join(', ');
            const totalQty = ord.items.reduce((sum, itm) => sum + itm.qty, 0);
            const unit = ord.items[0].product.unit;
            
            groupedOrders.set(ord.id, {
              id: ord.id,
              buyerName: ord.buyerName || 'Pembeli',
              productName: products,
              productCategory: ord.items[0].product.category,
              qty: totalQty,
              unit: unit,
              total: ord.total,
              status: ord.status,
              createdAt: ord.createdAt,
              notes: ord.notes,
            });
          }
        }
        
        setOrders(Array.from(groupedOrders.values()));
      }
    });
  };

  const handleUpdateStatus = (id: string, status: OrderStatus) => {
    // Update local state immediately
    setOrders((prev) =>
      prev.map((o) => (o.id === id ? { ...o, status } : o))
    );
    
    // Update in database
    orderService.updateStatus(id, status).then(() => {
      // Reload to ensure sync
      loadOrders();
    });
  };

  const filteredOrders = orders.filter((o) => {
    const matchStatus = filterStatus === 'Semua' || o.status === filterStatus;
    const q = searchQuery.toLowerCase();
    const matchSearch =
      !q ||
      o.id.toLowerCase().includes(q) ||
      o.buyerName.toLowerCase().includes(q) ||
      o.productName.toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-[#111827]">
          Kelola Pesanan
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 mt-1">
          Pantau dan kelola seluruh transaksi pesanan hasil bumi, konsultasi, dan limbah pertanian.
        </p>
      </div>

      {/* Hero Banner: Kelola Pesanan Tani */}
      <div
        className="relative w-full rounded-3xl overflow-hidden shadow-xs flex items-end"
        style={{ minHeight: '130px' }}
      >
        <img
          src={bgDashboard}
          alt=""
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0d2b1a]/85 via-[#1a4a2e]/65 to-transparent" />

        <div className="relative z-10 px-8 py-6 w-full">
          <span className="text-emerald-300 text-[10px] font-extrabold uppercase tracking-widest mb-1 block">
            KELOLA TRANSAKSI
          </span>
          <p className="text-white text-2xl sm:text-3xl font-black tracking-tight">
            Kelola <span className="italic font-light text-emerald-200">Pesanan Tani</span>
          </p>
        </div>
      </div>

      {/* Filter Tabs Pills (SEMUA, MENUNGGU, DIBAYAR, etc.) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
        {TAB_STATUSES.map((tab) => {
          const isSelected = filterStatus === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setFilterStatus(tab.key)}
              className={`px-4 py-2 rounded-full text-xs font-bold tracking-wider transition-all whitespace-nowrap shadow-xs cursor-pointer ${
                isSelected
                  ? 'bg-[#006738] text-white'
                  : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Search Input Bar */}
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Cari ID pesanan, nama pembeli, atau produk..."
          className="w-full bg-white border border-[#e5ebe5] focus:border-[#006738] focus:ring-1 focus:ring-[#006738] rounded-xl pl-10 pr-4 py-2.5 text-xs sm:text-sm text-gray-800 placeholder:text-gray-400 outline-none transition shadow-xs"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 text-gray-400 hover:text-gray-700"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Orders List */}
      {filteredOrders.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#e5ebe5] p-12 text-center">
          <ClipboardList className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-gray-700 mb-1">Tidak ada pesanan ditemukan</h3>
          <p className="text-xs text-gray-400">
            Coba pilih filter status lain atau reset kata kunci pencarian.
          </p>
          <button
            type="button"
            onClick={() => {
              setFilterStatus('Semua');
              setSearchQuery('');
            }}
            className="mt-4 text-xs font-bold text-[#006738] hover:underline"
          >
            Reset Filter
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              onUpdateStatus={handleUpdateStatus}
              onViewDetail={(order) => {
                setSelectedOrder(order);
                setShowDetailModal(true);
              }}
            />
          ))}
        </div>
      )}

      {/* Detail Modal */}
      {showDetailModal && selectedOrder && (
        <OrderDetailModal
          order={selectedOrder}
          onClose={() => {
            setShowDetailModal(false);
            setSelectedOrder(null);
          }}
        />
      )}
    </div>
  );
};

export default SellerOrdersPage;

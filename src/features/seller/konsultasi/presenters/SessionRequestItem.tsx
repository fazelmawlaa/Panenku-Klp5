import React from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Landmark,
  MessageSquare,
  Wallet,
  XCircle,
} from 'lucide-react';
import type { SessionRequest, SessionStatus } from '@/types/mentorship';
import { PAYMENT_METHODS_META } from '../constants';

interface SessionRequestItemProps {
  request: SessionRequest;
  onVerify: (id: string) => void;
  onReject: (id: string) => void;
  onEndSession: (id: string) => void;
  onOpenChat: (request: SessionRequest) => void;
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

const STATUS_STYLES: Record<SessionStatus, string> = {
  'Menunggu Verifikasi': 'border-amber-200 bg-amber-50 text-amber-800',
  'Terverifikasi (Aktif)': 'border-[#cde6d4] bg-[#eaf5ed] text-[#1F5130]',
  Ditolak: 'border-red-200 bg-red-50 text-red-700',
  Selesai: 'border-gray-200 bg-gray-100 text-gray-700',
};

export const SessionRequestItem: React.FC<SessionRequestItemProps> = ({
  request,
  onVerify,
  onReject,
  onEndSession,
  onOpenChat,
}) => {
  const methodMeta = PAYMENT_METHODS_META.find((m) => m.id === request.paymentMethod);
  const PaymentIcon = methodMeta?.category === 'ewallet' ? Wallet : Landmark;

  return (
    <article className="rounded-2xl border border-[#e3eae3] bg-[#fcfdfc] p-4 transition-colors hover:border-[#cddac9] sm:p-5">
      {/* Header Item */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#1F5130] text-xs font-bold text-white">
            {getInitials(request.buyerName)}
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#111827]">{request.buyerName}</h3>
            <span className="mt-0.5 inline-block text-[10px] font-bold uppercase tracking-[0.14em] text-[#1F5130]">
              {request.buyerRoleLabel}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end sm:gap-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">
            {request.id}
          </span>
          <span className="text-base font-extrabold text-[#1F5130]">
            Rp{request.amount.toLocaleString('id-ID')}
          </span>
        </div>
      </div>

      {/* Kotak Topik Bahasan */}
      <div className="mt-4 rounded-xl border border-[#e6ece6] bg-white p-3.5">
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-gray-500">
          TOPIK BAHASAN
        </p>
        <p className="mt-1 text-sm font-semibold text-[#111827]">{request.topic}</p>
      </div>

      {/* Metadata Pembayaran, Jadwal, dan Status */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-xs text-gray-600">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3 py-1">
            <PaymentIcon className="h-3.5 w-3.5 text-[#1F5130]" />
            <span className="text-[11px] text-gray-500">Metode Bayar:</span>
            <span className="font-bold text-[#111827]">{request.paymentMethod}</span>
          </div>

          <div className="inline-flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-gray-400" />
            <span>{request.date}</span>
          </div>

          <div className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-gray-400" />
            <span>{request.durationMinutes} menit</span>
          </div>
        </div>

        <span
          className={`inline-flex items-center rounded-full border px-3 py-1 text-[11px] font-bold ${STATUS_STYLES[request.status]}`}
        >
          {request.status}
        </span>
      </div>

      {/* Tombol Aksi */}
      {(request.status === 'Menunggu Verifikasi' ||
        request.status === 'Terverifikasi (Aktif)') && (
        <div className="mt-4 flex flex-wrap items-center justify-end gap-2.5 border-t border-gray-100 pt-3.5">
          {request.status === 'Menunggu Verifikasi' && (
            <>
              <button
                type="button"
                onClick={() => onReject(request.id)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-red-300 bg-white px-4 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-300"
              >
                <XCircle className="h-3.5 w-3.5" />
                <span>Tolak</span>
              </button>
              <button
                type="button"
                onClick={() => onVerify(request.id)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#1F5130] px-5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#173f25] focus:outline-none focus:ring-2 focus:ring-[#1F5130]/40"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Verifikasi</span>
              </button>
            </>
          )}

          {request.status === 'Terverifikasi (Aktif)' && (
            <>
              <button
                type="button"
                onClick={() => onEndSession(request.id)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-red-300 bg-white px-4 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-300"
              >
                <XCircle className="h-3.5 w-3.5" />
                <span>Akhiri Sesi</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenChat(request)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#1F5130] px-5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#173f25] focus:outline-none focus:ring-2 focus:ring-[#1F5130]/40"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                <span>Buka Chat</span>
              </button>
            </>
          )}
        </div>
      )}
    </article>
  );
};

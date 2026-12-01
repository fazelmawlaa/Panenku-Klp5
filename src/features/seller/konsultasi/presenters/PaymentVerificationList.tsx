import React from 'react';
import { Receipt } from 'lucide-react';
import type { SessionRequest } from '@/types/mentorship';
import { SessionRequestItem } from './SessionRequestItem';

interface PaymentVerificationListProps {
  requests: SessionRequest[];
  onVerify: (id: string) => void;
  onReject: (id: string) => void;
  onEndSession: (id: string) => void;
  onOpenChat: (request: SessionRequest) => void;
}

export const PaymentVerificationList: React.FC<PaymentVerificationListProps> = ({
  requests,
  onVerify,
  onReject,
  onEndSession,
  onOpenChat,
}) => {
  return (
    <section className="rounded-2xl border border-[#e3eae3] bg-white p-5 shadow-xs sm:p-6">
      <div className="mb-5 flex flex-col gap-1 border-b border-gray-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-[#111827] sm:text-lg">
            Verifikasi Pembayaran Masuk
          </h2>
          <p className="mt-0.5 text-xs text-gray-500">
            Daftar permintaan sesi dari pembeli yang menunggu verifikasi.
          </p>
        </div>
        <span className="inline-flex w-fit items-center rounded-full bg-[#eaf5ed] px-3 py-1 text-[11px] font-bold text-[#1F5130]">
          {requests.length} Permintaan
        </span>
      </div>

      {requests.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-200 bg-[#fafcfa] px-4 py-10 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#eaf5ed] text-[#1F5130]">
            <Receipt className="h-5 w-5" />
          </div>
          <p className="mt-3 text-sm font-bold text-[#111827]">
            Belum ada permintaan pembayaran masuk
          </p>
          <p className="mt-1 max-w-sm text-xs text-gray-500">
            Permintaan sesi konsultasi baru dari calon petani akan muncul di sini untuk
            Anda verifikasi.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map((request) => (
            <SessionRequestItem
              key={request.id}
              request={request}
              onVerify={onVerify}
              onReject={onReject}
              onEndSession={onEndSession}
              onOpenChat={onOpenChat}
            />
          ))}
        </div>
      )}
    </section>
  );
};

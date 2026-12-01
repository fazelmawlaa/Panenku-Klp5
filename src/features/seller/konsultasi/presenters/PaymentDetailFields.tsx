import React from 'react';
import type { PaymentAccountDetail, PaymentMethod } from '@/types/mentorship';
import { PAYMENT_METHODS_META } from '../constants';

interface PaymentDetailFieldsProps {
  selectedMethods: PaymentMethod[];
  paymentDetails: Partial<Record<PaymentMethod, PaymentAccountDetail>>;
  onUpdateDetail: (
    method: PaymentMethod,
    field: keyof PaymentAccountDetail,
    value: string
  ) => void;
  errors?: Partial<Record<PaymentMethod, { accountNumber?: string; accountHolder?: string }>>;
}

export const PaymentDetailFields: React.FC<PaymentDetailFieldsProps> = ({
  selectedMethods,
  paymentDetails,
  onUpdateDetail,
  errors,
}) => {
  if (selectedMethods.length === 0) {
    return null;
  }

  return (
    <div className="space-y-3 rounded-xl border border-[#e3eae3] bg-[#f8faf8] p-4">
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#1F5130]">
          Rincian Rekening / E-Wallet
        </h3>
        <p className="mt-0.5 text-xs text-gray-500">
          Lengkapi nomor tujuan dan nama pemilik untuk setiap metode pembayaran yang dipilih.
        </p>
      </div>

      <div className="space-y-4">
        {selectedMethods.map((method) => {
          const meta = PAYMENT_METHODS_META.find((item) => item.id === method);
          const isEwallet = meta?.category === 'ewallet';
          const detail = paymentDetails[method] ?? { accountNumber: '', accountHolder: '' };
          const methodError = errors?.[method];
          const numberInputId = `payment-number-${method}`;
          const holderInputId = `payment-holder-${method}`;

          return (
            <div
              key={method}
              className="rounded-xl border border-[#e3eae3] bg-white p-3.5 sm:p-4"
            >
              <p className="mb-3 text-xs font-bold text-[#111827]">
                {meta?.label ?? method}
              </p>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor={numberInputId}
                    className="block text-xs font-semibold text-gray-700"
                  >
                    {isEwallet ? 'Nomor HP' : 'Nomor Rekening'}{' '}
                    <span className="text-red-600">*</span>
                  </label>
                  <input
                    id={numberInputId}
                    type="text"
                    inputMode="numeric"
                    value={detail.accountNumber}
                    onChange={(e) => onUpdateDetail(method, 'accountNumber', e.target.value)}
                    placeholder={isEwallet ? 'Contoh: 081234567890' : 'Contoh: 8820192837'}
                    className="min-h-[42px] w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2 text-sm text-[#111827] placeholder:text-gray-400 focus:border-[#1F5130] focus:outline-none focus:ring-2 focus:ring-[#1F5130]/25"
                  />
                  {methodError?.accountNumber && (
                    <p className="text-xs font-medium text-red-600">
                      {methodError.accountNumber}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor={holderInputId}
                    className="block text-xs font-semibold text-gray-700"
                  >
                    Nama Pemilik <span className="text-red-600">*</span>
                  </label>
                  <input
                    id={holderInputId}
                    type="text"
                    value={detail.accountHolder}
                    onChange={(e) => onUpdateDetail(method, 'accountHolder', e.target.value)}
                    placeholder="Nama sesuai rekening / e-wallet"
                    className="min-h-[42px] w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2 text-sm text-[#111827] placeholder:text-gray-400 focus:border-[#1F5130] focus:outline-none focus:ring-2 focus:ring-[#1F5130]/25"
                  />
                  {methodError?.accountHolder && (
                    <p className="text-xs font-medium text-red-600">
                      {methodError.accountHolder}
                    </p>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

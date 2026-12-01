import React from 'react';
import { Check, Landmark, Wallet } from 'lucide-react';
import type { PaymentMethod } from '@/types/mentorship';
import { PAYMENT_METHODS_META } from '../constants';

interface PaymentMethodGridProps {
  selectedMethods: PaymentMethod[];
  onChange: (methods: PaymentMethod[]) => void;
  error?: string;
}

export const PaymentMethodGrid: React.FC<PaymentMethodGridProps> = ({
  selectedMethods,
  onChange,
  error,
}) => {
  const toggleMethod = (method: PaymentMethod) => {
    const exists = selectedMethods.includes(method);
    const next = exists
      ? selectedMethods.filter((item) => item !== method)
      : [...selectedMethods, method];
    onChange(next);
  };

  return (
    <div className="space-y-2">
      <span className="block text-xs font-semibold text-gray-700">
        Metode Pembayaran yang Diterima <span className="text-red-600">*</span>
      </span>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
        {PAYMENT_METHODS_META.map((method) => {
          const isSelected = selectedMethods.includes(method.id);
          const Icon = method.category === 'bank' ? Landmark : Wallet;
          return (
            <button
              key={method.id}
              type="button"
              onClick={() => toggleMethod(method.id)}
              aria-pressed={isSelected}
              className={`relative flex min-h-[56px] items-center gap-2.5 rounded-xl border p-3 text-left transition-all focus:outline-none focus:ring-2 focus:ring-[#1F5130]/35 ${
                isSelected
                  ? 'border-[#1F5130] bg-[#eaf5ed]/65 shadow-xs'
                  : 'border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50'
              }`}
            >
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${method.accentClass}`}
              >
                <Icon className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-[#111827]">{method.id}</p>
                <p className="truncate text-[10px] text-gray-500">
                  {method.category === 'bank' ? 'Transfer Bank' : 'E-Wallet'}
                </p>
              </div>
              {isSelected && (
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#1F5130] text-white">
                  <Check className="h-3 w-3" />
                </span>
              )}
            </button>
          );
        })}
      </div>
      {error && <p className="text-xs font-medium text-red-600">{error}</p>}
    </div>
  );
};

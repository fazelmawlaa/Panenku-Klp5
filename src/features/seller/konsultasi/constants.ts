import type { PaymentMethod, Weekday } from '@/types/mentorship';

export interface PaymentMethodMeta {
  id: PaymentMethod;
  label: string;
  category: 'bank' | 'ewallet';
  accentClass: string;
}

export const WEEKDAYS: Weekday[] = [
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
  'Minggu',
];

export const PAYMENT_METHODS_META: PaymentMethodMeta[] = [
  { id: 'BCA', label: 'Bank BCA', category: 'bank', accentClass: 'bg-blue-50 text-blue-700' },
  { id: 'BSI', label: 'Bank BSI', category: 'bank', accentClass: 'bg-teal-50 text-teal-700' },
  { id: 'BNI', label: 'Bank BNI', category: 'bank', accentClass: 'bg-orange-50 text-orange-700' },
  { id: 'Mandiri', label: 'Bank Mandiri', category: 'bank', accentClass: 'bg-sky-50 text-sky-700' },
  { id: 'DANA', label: 'DANA', category: 'ewallet', accentClass: 'bg-blue-50 text-blue-600' },
  { id: 'OVO', label: 'OVO', category: 'ewallet', accentClass: 'bg-violet-50 text-violet-700' },
  { id: 'ShopeePay', label: 'ShopeePay', category: 'ewallet', accentClass: 'bg-rose-50 text-rose-600' },
];

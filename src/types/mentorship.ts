export type Weekday =
  | 'Senin'
  | 'Selasa'
  | 'Rabu'
  | 'Kamis'
  | 'Jumat'
  | 'Sabtu'
  | 'Minggu';

export type PaymentMethod =
  | 'BCA'
  | 'BSI'
  | 'BNI'
  | 'Mandiri'
  | 'DANA'
  | 'OVO'
  | 'ShopeePay';

export type SessionStatus =
  | 'Menunggu Verifikasi'
  | 'Terverifikasi (Aktif)'
  | 'Ditolak'
  | 'Selesai';

export interface PaymentAccountDetail {
  accountNumber: string;
  accountHolder: string;
}

export interface MentorshipSettings {
  isActive: boolean;
  hourlyRate: number;
  expertise: string;
  experienceYears: number;
  availableDays: Weekday[];
  startTime: string;
  endTime: string;
  paymentMethods: PaymentMethod[];
  paymentDetails: Partial<Record<PaymentMethod, PaymentAccountDetail>>;
}

export interface SessionRequest {
  id: string;
  buyerName: string;
  buyerRoleLabel: string;
  amount: number;
  topic: string;
  paymentMethod: PaymentMethod;
  date: string;
  durationMinutes: number;
  status: SessionStatus;
  scheduleLabel: string;
}

export interface UpcomingSession {
  id: string;
  topic: string;
  partnerName: string;
  scheduleLabel: string;
}

export interface MentorshipChatMessage {
  id: string;
  sessionId: string;
  senderRole: 'penjual' | 'pembeli';
  senderName: string;
  content: string;
  timestamp: string;
}

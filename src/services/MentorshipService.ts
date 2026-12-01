import type {
  MentorshipChatMessage,
  MentorshipSettings,
  SessionRequest,
} from '@/types/mentorship';

const SETTINGS_STORAGE_KEY = 'panenku_seller_mentorship_settings';
const REQUESTS_STORAGE_KEY = 'panenku_seller_session_requests';
const MESSAGES_STORAGE_KEY = 'panenku_seller_session_messages';

const DEFAULT_SETTINGS: MentorshipSettings = {
  isActive: true,
  hourlyRate: 75000,
  expertise: 'Budidaya Bawang Merah, Pemupukan Organik & Mitigasi Hama',
  experienceYears: 8,
  availableDays: ['Senin', 'Rabu', 'Jumat', 'Sabtu'],
  startTime: '09:00',
  endTime: '17:00',
  paymentMethods: ['BCA', 'DANA'],
  paymentDetails: {
    BCA: {
      accountNumber: '8820192837',
      accountHolder: 'Muhammad Fazel Mawla',
    },
    DANA: {
      accountNumber: '081234567890',
      accountHolder: 'Muhammad Fazel Mawla',
    },
  },
};

const MOCK_REQUESTS: SessionRequest[] = [
  {
    id: 'SES-325-3967',
    buyerName: 'Rizky Pratama',
    buyerRoleLabel: 'CALON PETANI',
    amount: 75000,
    topic: 'Optimasi Pemupukan Organik & Mitigasi Hama Bawang',
    paymentMethod: 'BCA',
    date: 'Besok, 14:00 - 15:00 WIB',
    durationMinutes: 60,
    status: 'Terverifikasi (Aktif)',
    scheduleLabel: 'Besok, 14:00 - 15:00 WIB',
  },
  {
    id: 'SES-325-4012',
    buyerName: 'Siti Aminah',
    buyerRoleLabel: 'CALON PETANI',
    amount: 75000,
    topic: 'Persiapan Lahan & Pemilihan Bibit Cabai Merah Musim Hujan',
    paymentMethod: 'DANA',
    date: 'Kamis, 10:00 - 11:00 WIB',
    durationMinutes: 60,
    status: 'Menunggu Verifikasi',
    scheduleLabel: 'Kamis, 10:00 - 11:00 WIB',
  },
  {
    id: 'SES-325-4088',
    buyerName: 'Budi Santoso',
    buyerRoleLabel: 'CALON PETANI',
    amount: 150000,
    topic: 'Strategi Irigasi Tetes untuk Lahan Kering Dataran Rendah',
    paymentMethod: 'Mandiri',
    date: 'Jumat, 15:30 - 17:30 WIB',
    durationMinutes: 120,
    status: 'Menunggu Verifikasi',
    scheduleLabel: 'Jumat, 15:30 - 17:30 WIB',
  },
];

const INITIAL_MESSAGES: Record<string, MentorshipChatMessage[]> = {
  'SES-325-3967': [
    {
      id: 'msg-init-1',
      sessionId: 'SES-325-3967',
      senderRole: 'pembeli',
      senderName: 'Rizky Pratama',
      content:
        'Halo Pak Mentor, saya sudah transfer biaya sesi. Saya ingin diskusi soal daun bawang yang mulai menguning di minggu ke-3.',
      timestamp: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
    },
    {
      id: 'msg-init-2',
      sessionId: 'SES-325-3967',
      senderRole: 'penjual',
      senderName: 'Anda (Mentor)',
      content:
        'Halo Rizky, pembayaran sudah terverifikasi. Bisa ceritakan jenis pupuk dasar dan kondisi drainase bedengan saat ini?',
      timestamp: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
    },
  ],
};

export class MentorshipService {
  private readStorage<T>(key: string, fallback: T): T {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  }

  private writeStorage<T>(key: string, value: T): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Abaikan error kuota storage pada mode privat
    }
  }

  public getSettings(): MentorshipSettings {
    // TODO: Ganti fallback localStorage dengan panggilan API backend / Supabase untuk mengambil pengaturan mentor
    return this.readStorage<MentorshipSettings>(SETTINGS_STORAGE_KEY, DEFAULT_SETTINGS);
  }

  public saveSettings(settings: MentorshipSettings): MentorshipSettings {
    // TODO: Ganti penyimpanan localStorage dengan endpoint PATCH/PUT pengaturan mentorship
    this.writeStorage(SETTINGS_STORAGE_KEY, settings);
    return settings;
  }

  public getRequests(): SessionRequest[] {
    // TODO: Ganti fallback mock data dengan fetch daftar permintaan sesi konsultasi dari API backend
    return this.readStorage<SessionRequest[]>(REQUESTS_STORAGE_KEY, MOCK_REQUESTS);
  }

  public verify(id: string): SessionRequest[] {
    // TODO: Ganti mutasi lokal dengan endpoint POST/PATCH verifikasi pembayaran sesi
    const updated = this.getRequests().map((req) =>
      req.id === id ? { ...req, status: 'Terverifikasi (Aktif)' as const } : req
    );
    this.writeStorage(REQUESTS_STORAGE_KEY, updated);
    return updated;
  }

  public reject(id: string): SessionRequest[] {
    // TODO: Ganti mutasi lokal dengan endpoint POST/PATCH penolakan pembayaran sesi
    const updated = this.getRequests().map((req) =>
      req.id === id ? { ...req, status: 'Ditolak' as const } : req
    );
    this.writeStorage(REQUESTS_STORAGE_KEY, updated);
    return updated;
  }

  public endSession(id: string): SessionRequest[] {
    // TODO: Ganti mutasi lokal dengan endpoint POST/PATCH penyelesaian sesi konsultasi
    const updated = this.getRequests().map((req) =>
      req.id === id ? { ...req, status: 'Selesai' as const } : req
    );
    this.writeStorage(REQUESTS_STORAGE_KEY, updated);
    return updated;
  }

  public getMessages(sessionId: string): MentorshipChatMessage[] {
    // TODO: Ganti fallback localStorage dengan fetch riwayat pesan sesi dari API backend
    const allMessages = this.readStorage<Record<string, MentorshipChatMessage[]>>(
      MESSAGES_STORAGE_KEY,
      INITIAL_MESSAGES
    );
    return allMessages[sessionId] ?? [];
  }

  public sendMessage(
    sessionId: string,
    senderRole: 'penjual' | 'pembeli',
    senderName: string,
    content: string
  ): MentorshipChatMessage {
    // TODO: Ganti penyimpanan localStorage dengan endpoint POST pesan chat sesi
    const allMessages = this.readStorage<Record<string, MentorshipChatMessage[]>>(
      MESSAGES_STORAGE_KEY,
      INITIAL_MESSAGES
    );
    const newMessage: MentorshipChatMessage = {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      sessionId,
      senderRole,
      senderName,
      content,
      timestamp: new Date().toISOString(),
    };
    const existing = allMessages[sessionId] ?? [];
    allMessages[sessionId] = [...existing, newMessage];
    this.writeStorage(MESSAGES_STORAGE_KEY, allMessages);
    return newMessage;
  }
}

export const mentorshipService = new MentorshipService();

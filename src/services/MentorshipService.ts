import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { authService } from '@/services/AuthService';
import type {
  MentorshipChatMessage,
  MentorshipSettings,
  PaymentAccountDetail,
  PaymentMethod,
  SessionRequest,
  SessionStatus,
  Weekday,
} from '@/types/mentorship';

const DEFAULT_FALLBACK_SELLER_ID = 'a0000000-0000-0000-0000-000000000001';
const DEFAULT_MENTOR_IMAGE =
  'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=150';

const EMPTY_SETTINGS: MentorshipSettings = {
  isActive: false,
  hourlyRate: 75000,
  expertise: '',
  experienceYears: 0,
  availableDays: [],
  startTime: '09:00',
  endTime: '17:00',
  paymentMethods: [],
  paymentDetails: {},
};

interface DbMentorRow {
  id: string;
  seller_id?: string | null;
  name: string;
  expertise: string;
  experience_years: number;
  rate: number;
  status: 'aktif' | 'sibuk' | 'offline';
  bio?: string | null;
  available_days?: string[] | null;
  start_time?: string | null;
  end_time?: string | null;
  payment_methods?: string[] | null;
  payment_details?: Record<string, PaymentAccountDetail> | null;
}

interface DbSessionRow {
  id: string;
  mentor_id: string | null;
  buyer_name: string;
  topic: string;
  status: 'aktif' | 'selesai' | 'menunggu' | 'ditolak';
  amount?: number | null;
  payment_method?: string | null;
  duration_minutes?: number | null;
  schedule_label?: string | null;
  created_at: string;
}

interface DbMessageRow {
  id: string;
  session_id: string;
  sender_name: string;
  sender_role: 'pembeli' | 'mentor' | 'sistem';
  content: string;
  created_at: string;
}

function mapDbStatusToSessionStatus(
  status: DbSessionRow['status']
): SessionStatus {
  switch (status) {
    case 'aktif':
      return 'Terverifikasi (Aktif)';
    case 'ditolak':
      return 'Ditolak';
    case 'selesai':
      return 'Selesai';
    default:
      return 'Menunggu Verifikasi';
  }
}

function formatSessionDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export class MentorshipService {
  private getSellerIdentity(): { id: string; name: string; mentorId: string } {
    const currentUser = authService.getCurrentUser();
    const id = currentUser?.id || DEFAULT_FALLBACK_SELLER_ID;
    const name = currentUser?.name || 'Petani Mentor PANENKU';
    return {
      id,
      name,
      mentorId: `mentor-${id}`,
    };
  }

  public async getSettings(): Promise<MentorshipSettings> {
    if (!isSupabaseConfigured) {
      return EMPTY_SETTINGS;
    }

    const { mentorId, id: sellerId } = this.getSellerIdentity();

    try {
      const { data, error } = await supabase
        .from('mentors')
        .select('*')
        .or(`id.eq.${mentorId},seller_id.eq.${sellerId}`)
        .maybeSingle();

      if (error) {
        console.warn('Gagal memuat pengaturan mentor dari Supabase:', error.message);
        return EMPTY_SETTINGS;
      }

      if (!data) {
        return EMPTY_SETTINGS;
      }

      const row = data as DbMentorRow;
      return {
        isActive: row.status === 'aktif',
        hourlyRate: Number(row.rate) || 75000,
        expertise: row.expertise || '',
        experienceYears: Number(row.experience_years) || 0,
        availableDays: (row.available_days ?? []) as Weekday[],
        startTime: row.start_time || '09:00',
        endTime: row.end_time || '17:00',
        paymentMethods: (row.payment_methods ?? []) as PaymentMethod[],
        paymentDetails: row.payment_details ?? {},
      };
    } catch (err) {
      console.warn('Error mengambil pengaturan mentor:', err);
      return EMPTY_SETTINGS;
    }
  }

  public async saveSettings(
    settings: MentorshipSettings
  ): Promise<MentorshipSettings> {
    if (!isSupabaseConfigured) {
      throw new Error('Supabase belum dikonfigurasi.');
    }

    const { id: sellerId, name: sellerName, mentorId } = this.getSellerIdentity();

    const specializations = settings.expertise
      .split(/[,&]/)
      .map((item) => item.trim())
      .filter(Boolean);

    const scheduleSummary =
      settings.availableDays.length > 0
        ? `Tersedia: ${settings.availableDays.join(', ')} (${settings.startTime} - ${settings.endTime} WIB)`
        : 'Siap mendampingi konsultasi budidaya dan agribisnis.';

    const basePayload = {
      id: mentorId,
      name: sellerName,
      expertise: settings.expertise.trim() || 'Konsultasi Pertanian Terpadu',
      specializations:
        specializations.length > 0 ? specializations : ['Konsultasi Pertanian'],
      experience: `${settings.experienceYears} tahun pengalaman lapangan`,
      experience_years: settings.experienceYears,
      rate: settings.hourlyRate,
      image: DEFAULT_MENTOR_IMAGE,
      category: 'Budidaya Padi & Pangan',
      status: settings.isActive ? 'aktif' : 'offline',
      bio: scheduleSummary,
    };

    const extendedPayload = {
      ...basePayload,
      seller_id: sellerId,
      available_days: settings.availableDays,
      start_time: settings.startTime,
      end_time: settings.endTime,
      payment_methods: settings.paymentMethods,
      payment_details: settings.paymentDetails,
    };

    const { error: upsertError } = await supabase
      .from('mentors')
      .upsert(extendedPayload, { onConflict: 'id' });

    if (upsertError) {
      // Fallback ke kolom dasar jika migrasi kolom tambahan belum dijalankan di Supabase
      if (
        upsertError.message.includes('column') ||
        upsertError.message.includes('schema cache')
      ) {
        const { error: baseError } = await supabase
          .from('mentors')
          .upsert(basePayload, { onConflict: 'id' });

        if (baseError) {
          throw new Error(baseError.message);
        }
      } else {
        throw new Error(upsertError.message);
      }
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('mentorship-updated'));
    }

    return settings;
  }

  public async getRequests(): Promise<SessionRequest[]> {
    if (!isSupabaseConfigured) {
      return [];
    }

    const { mentorId } = this.getSellerIdentity();

    try {
      const { data, error } = await supabase
        .from('chat_sessions')
        .select('*')
        .eq('mentor_id', mentorId)
        .order('created_at', { ascending: false });

      if (error) {
        console.warn('Gagal memuat daftar sesi konsultasi:', error.message);
        return [];
      }

      return ((data ?? []) as DbSessionRow[]).map((row) => ({
        id: row.id,
        buyerName: row.buyer_name,
        buyerRoleLabel: 'CALON PETANI',
        amount: Number(row.amount ?? 0),
        topic: row.topic,
        paymentMethod: (row.payment_method as PaymentMethod) || 'BCA',
        date: formatSessionDate(row.created_at),
        durationMinutes: Number(row.duration_minutes ?? 60),
        status: mapDbStatusToSessionStatus(row.status),
        scheduleLabel: row.schedule_label || formatSessionDate(row.created_at),
      }));
    } catch (err) {
      console.warn('Error mengambil daftar sesi konsultasi:', err);
      return [];
    }
  }

  public async verify(id: string): Promise<SessionRequest[]> {
    const { error } = await supabase
      .from('chat_sessions')
      .update({
        status: 'aktif',
        is_paid: true,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id);

    if (error) {
      throw new Error(error.message);
    }

    return this.getRequests();
  }

  public async reject(id: string): Promise<SessionRequest[]> {
    const { error } = await supabase
      .from('chat_sessions')
      .update({
        status: 'ditolak',
        is_paid: false,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id);

    if (error) {
      // Fallback jika constraint status di Supabase belum diperbarui untuk nilai 'ditolak'
      const { error: fallbackError } = await supabase
        .from('chat_sessions')
        .update({
          status: 'selesai',
          is_paid: false,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id);

      if (fallbackError) {
        throw new Error(fallbackError.message);
      }
    }

    return this.getRequests();
  }

  public async endSession(id: string): Promise<SessionRequest[]> {
    const { error } = await supabase
      .from('chat_sessions')
      .update({
        status: 'selesai',
        updated_at: new Date().toISOString(),
      })
      .eq('id', id);

    if (error) {
      throw new Error(error.message);
    }

    return this.getRequests();
  }

  public async getMessages(sessionId: string): Promise<MentorshipChatMessage[]> {
    if (!isSupabaseConfigured) {
      return [];
    }

    const { data, error } = await supabase
      .from('chat_messages')
      .select('*')
      .eq('session_id', sessionId)
      .order('created_at', { ascending: true });

    if (error) {
      console.warn('Gagal mengambil riwayat chat sesi:', error.message);
      return [];
    }

    return ((data ?? []) as DbMessageRow[]).map((row) => ({
      id: row.id,
      sessionId: row.session_id,
      senderRole: row.sender_role === 'mentor' ? 'penjual' : 'pembeli',
      senderName: row.sender_name,
      content: row.content,
      timestamp: row.created_at,
    }));
  }

  public async sendMessage(
    sessionId: string,
    senderRole: 'penjual' | 'pembeli',
    senderName: string,
    content: string
  ): Promise<MentorshipChatMessage> {
    const { id: sellerId } = this.getSellerIdentity();
    const id = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const now = new Date().toISOString();

    const { error } = await supabase.from('chat_messages').insert([
      {
        id,
        session_id: sessionId,
        sender_id: sellerId,
        sender_name: senderName,
        sender_role: senderRole === 'penjual' ? 'mentor' : 'pembeli',
        content,
        is_read: false,
      },
    ]);

    if (error) {
      throw new Error(error.message);
    }

    return {
      id,
      sessionId,
      senderRole,
      senderName,
      content,
      timestamp: now,
    };
  }
}

export const mentorshipService = new MentorshipService();

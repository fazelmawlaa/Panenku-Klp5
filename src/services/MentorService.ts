import type { Mentor, ChatSession, ChatMessage, MentorCategory, MentorStatus } from '@/types';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';

export interface MentorFilterCriteria {
  query?: string;
  category?: MentorCategory | 'Semua';
}

interface DbMentorRecord {
  id: string;
  name: string;
  expertise: string;
  specializations: string[] | null;
  experience: string;
  experience_years: number;
  rate: number;
  image: string;
  category: MentorCategory;
  rating: number | null;
  total_sessions: number | null;
  status: MentorStatus;
  bio: string | null;
}

interface DbChatMessageRecord {
  id: string;
  session_id: string;
  sender_id: string;
  sender_name: string;
  sender_role: 'pembeli' | 'mentor' | 'sistem';
  content: string;
  is_read: boolean;
  created_at: string;
}

interface DbChatSessionRecord {
  id: string;
  mentor_id: string | null;
  mentor_name: string;
  mentor_image: string;
  buyer_id: string | null;
  buyer_name: string;
  topic: string;
  status: 'aktif' | 'selesai' | 'menunggu' | 'ditolak';
  is_paid: boolean;
  created_at: string;
  chat_messages?: DbChatMessageRecord[] | null;
}

export class MentorService {
  private mentors: Mentor[];
  private sessions: ChatSession[];

  constructor(mentors: Mentor[]) {
    this.mentors = mentors;
    this.sessions = [];
  }

  public async fetchMentorsFromSupabase(): Promise<Mentor[]> {
    if (!isSupabaseConfigured) {
      return this.mentors;
    }

    const { data, error } = await supabase
      .from('mentors')
      .select('*')
      .eq('status', 'aktif')
      .order('created_at', { ascending: false });

    if (error) {
      console.warn('Gagal memuat daftar mentor dari Supabase:', error.message);
      return this.mentors;
    }

    this.mentors = ((data ?? []) as DbMentorRecord[]).map((row) => ({
      id: row.id,
      name: row.name,
      expertise: row.expertise,
      specializations: row.specializations ?? [],
      experience: row.experience,
      experienceYears: Number(row.experience_years ?? 0),
      rate: Number(row.rate ?? 0),
      image: row.image,
      category: row.category,
      rating: Number(row.rating ?? 5.0),
      totalSessions: Number(row.total_sessions ?? 0),
      status: row.status,
      bio: row.bio ?? undefined,
    }));

    return this.mentors;
  }

  public async fetchSessionsByBuyerFromSupabase(buyerId: string): Promise<ChatSession[]> {
    if (!isSupabaseConfigured) {
      return this.sessions.filter((s) => s.buyerId === buyerId);
    }

    const { data, error } = await supabase
      .from('chat_sessions')
      .select('*, chat_messages(*)')
      .eq('buyer_id', buyerId)
      .order('created_at', { ascending: false });

    if (error) {
      console.warn('Gagal memuat sesi konsultasi pembeli:', error.message);
      return [];
    }

    this.sessions = ((data ?? []) as DbChatSessionRecord[]).map((row) => {
      const messages: ChatMessage[] = (row.chat_messages ?? [])
        .map((m) => ({
          id: m.id,
          sessionId: m.session_id,
          senderId: m.sender_id,
          senderName: m.sender_name,
          senderRole: (m.sender_role === 'mentor' ? 'mentor' : 'pembeli') as 'pembeli' | 'mentor',
          content: m.content,
          timestamp: m.created_at,
          isRead: m.is_read,
        }))
        .sort((a, b) => a.timestamp.localeCompare(b.timestamp));

      return {
        id: row.id,
        mentorId: row.mentor_id ?? '',
        mentorName: row.mentor_name,
        mentorImage: row.mentor_image,
        buyerId: row.buyer_id ?? buyerId,
        buyerName: row.buyer_name,
        topic: row.topic,
        status: row.status === 'ditolak' ? 'selesai' : row.status,
        createdAt: row.created_at,
        isPaid: row.is_paid,
        messages,
        lastMessage: messages[messages.length - 1],
      };
    });

    return this.sessions;
  }

  getAll(): Mentor[] {
    return this.mentors;
  }

  getById(id: string): Mentor | undefined {
    return this.mentors.find((m) => m.id === id);
  }

  filter(criteria: MentorFilterCriteria): Mentor[] {
    return this.mentors.filter((mentor) => {
      const matchQuery =
        !criteria.query ||
        mentor.name.toLowerCase().includes(criteria.query.toLowerCase()) ||
        mentor.expertise.toLowerCase().includes(criteria.query.toLowerCase()) ||
        mentor.specializations.some((s) =>
          s.toLowerCase().includes(criteria.query!.toLowerCase())
        );

      const matchCategory =
        !criteria.category ||
        criteria.category === 'Semua' ||
        mentor.category === criteria.category;

      return matchQuery && matchCategory;
    });
  }

  getCategories(): MentorCategory[] {
    const cats = new Set(this.mentors.map((m) => m.category));
    return Array.from(cats);
  }

  getSessionsByBuyer(buyerId: string): ChatSession[] {
    return this.sessions.filter((s) => s.buyerId === buyerId);
  }

  getSessionById(sessionId: string): ChatSession | undefined {
    return this.sessions.find((s) => s.id === sessionId);
  }

  startSession(
    mentor: Mentor,
    buyerId: string,
    buyerName: string,
    topic: string
  ): ChatSession {
    const randPrefix = Math.floor(100 + Math.random() * 900);
    const randSuffix = Math.floor(1000 + Math.random() * 9000);
    const sessionId = `SES-${randPrefix}-${randSuffix}`;
    const now = new Date().toISOString();
    const greetingMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      sessionId,
      senderId: mentor.id,
      senderName: mentor.name,
      senderRole: 'mentor',
      content: `Halo ${buyerName}! Saya ${mentor.name}. Permintaan sesi konsultasi Anda untuk topik "${topic}" telah diterima dan sedang menunggu verifikasi pembayaran.`,
      timestamp: now,
      isRead: false,
    };
    const session: ChatSession = {
      id: sessionId,
      mentorId: mentor.id,
      mentorName: mentor.name,
      mentorImage: mentor.image,
      buyerId,
      buyerName,
      topic,
      status: 'menunggu',
      createdAt: now,
      isPaid: false,
      messages: [greetingMsg],
      lastMessage: greetingMsg,
    };
    this.sessions.unshift(session);

    if (isSupabaseConfigured) {
      const baseSessionPayload = {
        id: sessionId,
        mentor_id: mentor.id,
        mentor_name: mentor.name,
        mentor_image: mentor.image,
        buyer_id: buyerId,
        buyer_name: buyerName,
        topic,
        status: 'menunggu',
        is_paid: false,
      };
      const extendedSessionPayload = {
        ...baseSessionPayload,
        amount: mentor.rate,
        payment_method: 'BCA',
        duration_minutes: 60,
        schedule_label: 'Jadwal Fleksibel',
      };

      void (async () => {
        const { error: sessionErr } = await supabase
          .from('chat_sessions')
          .insert([extendedSessionPayload]);

        if (sessionErr) {
          if (
            sessionErr.message.includes('column') ||
            sessionErr.message.includes('schema cache')
          ) {
            await supabase.from('chat_sessions').insert([baseSessionPayload]);
          } else {
            console.warn('Gagal menyimpan sesi ke Supabase:', sessionErr.message);
            return;
          }
        }

        await supabase.from('chat_messages').insert([
          {
            id: greetingMsg.id,
            session_id: sessionId,
            sender_id: mentor.id,
            sender_name: mentor.name,
            sender_role: 'mentor',
            content: greetingMsg.content,
            is_read: false,
          },
        ]);
      })();
    }

    return session;
  }

  sendMessage(
    sessionId: string,
    senderId: string,
    senderName: string,
    senderRole: 'pembeli' | 'mentor',
    content: string
  ): ChatMessage | null {
    const session = this.sessions.find((s) => s.id === sessionId);
    if (!session) return null;

    const msg: ChatMessage = {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      sessionId,
      senderId,
      senderName,
      senderRole,
      content,
      timestamp: new Date().toISOString(),
      isRead: false,
    };
    session.messages.push(msg);
    session.lastMessage = msg;

    if (isSupabaseConfigured) {
      void supabase.from('chat_messages').insert([
        {
          id: msg.id,
          session_id: sessionId,
          sender_id: senderId,
          sender_name: senderName,
          sender_role: senderRole,
          content,
          is_read: false,
        },
      ]);
    }

    return msg;
  }
}

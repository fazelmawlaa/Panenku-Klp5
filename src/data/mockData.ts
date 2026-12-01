import type { Product, User, Mentor, ChatSession, BuyerStats, BuyerTransaction } from '@/types';

// ==============================================================================
// DATA DUMMY TELAH DIHAPUS
// Semua data sekarang diambil dari Supabase database
// ==============================================================================

export const mockProducts: Product[] = [];

export const mockUsers: User[] = [];

export const mockMentors: Mentor[] = [];

export const mockChatSessions: ChatSession[] = [];

export const mockBuyerStats: BuyerStats = {
  pesananAktif: 0,
  pesananSedangPanen: 0,
  penghematan: 0,
  petaniFavorit: 0,
  totalTransaksi: 0,
};

export const mockBuyerTransactions: BuyerTransaction[] = [];

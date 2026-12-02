import type { BuyerStats, BuyerTransaction, Order } from '@/types';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';

export class BuyerDashboardService {
  private stats: BuyerStats;
  private transactions: BuyerTransaction[];

  constructor() {
    this.stats = { pesananAktif: 0, pesananSedangPanen: 0, penghematan: 0, petaniFavorit: 0, totalTransaksi: 0 };
    this.transactions = [];
  }

  /**
   * Fetch buyer's orders and consultations from Supabase
   */
  async fetchFromSupabase(buyerId?: string): Promise<void> {
    if (!isSupabaseConfigured || !buyerId) {
      return;
    }

    try {
      // Fetch orders for this buyer
      const { data: orders, error: ordersError } = await supabase
        .from('orders')
        .select(`
          id,
          buyer_id,
          buyer_name,
          total,
          status,
          created_at,
          order_items (
            product_name,
            product_category
          )
        `)
        .eq('buyer_id', buyerId)
        .order('created_at', { ascending: false });

      if (ordersError) {
        console.warn('Failed to fetch buyer orders:', ordersError.message);
        return;
      }

      // Fetch consultation sessions for this buyer
      const { data: sessions, error: sessionsError } = await supabase
        .from('chat_sessions')
        .select('id, mentor_name, topic, amount, status, created_at, is_paid')
        .eq('buyer_id', buyerId)
        .order('created_at', { ascending: false });

      if (sessionsError) {
        console.warn('Failed to fetch consultation sessions:', sessionsError.message);
      }

      // Convert to transactions
      this.transactions = [];

      // Add orders as transactions
      if (orders) {
        for (const order of orders) {
          const productNames = order.order_items?.map((item: any) => item.product_name).join(', ') || 'Produk';
          this.transactions.push({
            id: order.id,
            code: order.id,
            title: productNames,
            date: new Date(order.created_at).toLocaleDateString('id-ID', {
              day: '2-digit',
              month: 'short',
              year: 'numeric'
            }),
            amount: order.total,
            status: this.mapOrderStatus(order.status),
            type: 'produk'
          });
        }
      }

      // Add consultations as transactions
      if (sessions) {
        for (const session of sessions) {
          this.transactions.push({
            id: session.id,
            code: session.id,
            title: `Konsultasi: ${session.topic}`,
            date: new Date(session.created_at).toLocaleDateString('id-ID', {
              day: '2-digit',
              month: 'short',
              year: 'numeric'
            }),
            amount: session.amount || 0,
            status: session.is_paid ? 'PAID' : 'PENDING',
            type: 'konsultasi'
          });
        }
      }

      // Sort by date (newest first)
      this.transactions.sort((a, b) => {
        const dateA = new Date(a.date).getTime();
        const dateB = new Date(b.date).getTime();
        return dateB - dateA;
      });

      // Calculate stats
      this.calculateStats(orders || [], sessions || []);

    } catch (e) {
      console.error('Error fetching buyer dashboard data:', e);
    }
  }

  private mapOrderStatus(status: string): 'PAID' | 'SELESAI' | 'PENDING' | 'BATAL' {
    if (status === 'Selesai') return 'SELESAI';
    if (status === 'Dibayar' || status === 'Diproses' || status === 'Sedang Panen' || status === 'Pengiriman') return 'PAID';
    if (status === 'Ditolak') return 'BATAL';
    return 'PENDING';
  }

  private calculateStats(orders: any[], sessions: any[]): void {
    const activeStatuses = ['Menunggu', 'Dibayar', 'Diproses', 'Pengiriman'];
    const harvestStatuses = ['Sedang Panen'];
    
    this.stats = {
      pesananAktif: orders.filter(o => activeStatuses.includes(o.status)).length,
      pesananSedangPanen: orders.filter(o => harvestStatuses.includes(o.status)).length,
      penghematan: 0, // TODO: Calculate based on market price vs purchase price
      petaniFavorit: new Set(orders.flatMap(o => o.order_items?.map((i: any) => i.seller_id) || [])).size,
      totalTransaksi: orders.length + sessions.length
    };

    // Dispatch event to update UI
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('dashboard-updated'));
    }
  }

  getStats(): BuyerStats {
    return { ...this.stats };
  }

  getRecentTransactions(limit?: number): BuyerTransaction[] {
    const list = [...this.transactions];
    return limit ? list.slice(0, limit) : list;
  }

  getAllTransactions(): BuyerTransaction[] {
    return [...this.transactions];
  }

  getTransactionById(id: string): BuyerTransaction | undefined {
    return this.transactions.find((t) => t.id === id);
  }

  getTotalActiveOrders(): number {
    return this.stats.pesananAktif;
  }

  getTotalSavings(): number {
    return this.stats.penghematan;
  }
}


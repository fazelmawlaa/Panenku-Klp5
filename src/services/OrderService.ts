import type { Order, OrderStatus } from '@/types';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';

const ORDERS_KEY = 'panenku_orders';

export class OrderService {
  private orders: Order[] = [];

  constructor() {
    this.orders = this.loadOrders();
    if (isSupabaseConfigured) {
      this.fetchFromSupabase().catch(() => {});
    }
  }

  private loadOrders(): Order[] {
    try {
      const stored = localStorage.getItem(ORDERS_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (e) {
      console.error('Failed to parse orders from localStorage', e);
    }
    return [];
  }

  private saveOrders(): void {
    try {
      localStorage.setItem(ORDERS_KEY, JSON.stringify(this.orders));
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('orders-updated', { detail: this.orders }));
      }
    } catch (e) {
      console.error('Failed to save orders to localStorage', e);
    }
  }

  async fetchFromSupabase(): Promise<Order[]> {
    if (!isSupabaseConfigured) return this.orders;

    try {
      const { data, error } = await supabase
        .from('orders')
        .select(`
          id,
          buyer_id,
          buyer_name,
          total,
          status,
          created_at,
          updated_at,
          order_items (
            product_id,
            product_name,
            product_category,
            product_image,
            seller_name,
            price_per_unit,
            qty,
            unit
          )
        `)
        .order('created_at', { ascending: false });

      if (error) {
        console.warn('Failed to load orders from Supabase:', error.message);
        return this.orders;
      }

      if (data && data.length > 0) {
        this.orders = data.map((row: any) => ({
          id: row.id,
          buyerId: row.buyer_id || '',
          buyerName: row.buyer_name || 'Pembeli',
          total: Number(row.total || 0),
          status: row.status as OrderStatus,
          createdAt: row.created_at,
          updatedAt: row.updated_at,
          items: (row.order_items || []).map((item: any) => ({
            qty: Number(item.qty || 1),
            product: {
              id: item.product_id,
              name: item.product_name,
              category: item.product_category || 'Umum',
              type: 'ready',
              origin: 'Indonesia',
              sellerName: item.seller_name || 'Petani',
              pricePerUnit: Number(item.price_per_unit || 0),
              unit: (item.unit || 'kg') as 'kg' | 'pcs',
              stock: 100,
              image: item.product_image || '/images/default.jpg',
            },
          })),
        }));
        this.saveOrders();
      }
    } catch (e) {
      console.error('Error fetching orders from Supabase:', e);
    }

    return this.orders;
  }

  async create(order: Order): Promise<Order> {
    this.orders.unshift(order);
    this.saveOrders();

    if (isSupabaseConfigured) {
      try {
        const { error: orderErr } = await supabase.from('orders').insert([
          {
            id: order.id,
            buyer_id: order.buyerId || null,
            buyer_name: order.buyerName,
            total: order.total,
            status: order.status,
            created_at: order.createdAt,
            updated_at: order.updatedAt,
          },
        ]);

        if (orderErr) {
          console.error('Supabase order insert error:', orderErr.message);
        } else if (order.items && order.items.length > 0) {
          const itemsPayload = order.items.map((item) => ({
            order_id: order.id,
            product_id: item.product.id,
            product_name: item.product.name,
            product_category: item.product.category,
            product_image: item.product.image,
            seller_name: item.product.sellerName,
            price_per_unit: item.product.pricePerUnit,
            qty: item.qty,
            unit: item.product.unit,
            subtotal: item.product.pricePerUnit * item.qty,
          }));

          await supabase.from('order_items').insert(itemsPayload);
        }
      } catch (e) {
        console.error('Failed to create order in Supabase:', e);
      }
    }

    return order;
  }

  getAll(): Order[] {
    return [...this.orders];
  }

  getById(id: string): Order | undefined {
    return this.orders.find((o) => o.id === id);
  }

  getByStatus(status: OrderStatus): Order[] {
    return this.orders.filter((o) => o.status === status);
  }

  getByBuyer(buyerId?: string): Order[] {
    if (!buyerId) return [...this.orders];
    return this.orders.filter((o) => o.buyerId === buyerId);
  }

  async updateStatus(id: string, status: OrderStatus): Promise<Order | undefined> {
    const order = this.orders.find((o) => o.id === id);
    if (order) {
      order.status = status;
      order.updatedAt = new Date().toISOString();
      this.saveOrders();

      if (isSupabaseConfigured) {
        try {
          await supabase
            .from('orders')
            .update({ status, updated_at: order.updatedAt })
            .eq('id', id);
        } catch (e) {
          console.error('Failed to update order status in Supabase:', e);
        }
      }
    }
    return order;
  }
}

export const orderService = new OrderService();

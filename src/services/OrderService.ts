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

  async fetchFromSupabase(sellerId?: string): Promise<Order[]> {
    if (!isSupabaseConfigured) return this.orders;

    try {
      let query = supabase
        .from('orders')
        .select(`
          id,
          buyer_id,
          buyer_name,
          total,
          status,
          shipping_address,
          payment_method,
          notes,
          created_at,
          updated_at,
          order_items (
            product_id,
            product_name,
            product_category,
            product_image,
            product_type,
            seller_id,
            seller_name,
            price_per_unit,
            qty,
            unit
          )
        `)
        .order('created_at', { ascending: false });

      const { data, error } = await query;

      if (error) {
        console.warn('Failed to load orders from Supabase:', error.message);
        return this.orders;
      }

      if (data && data.length > 0) {
        // Filter orders by seller if sellerId is provided
        let filteredData = data;
        if (sellerId) {
          filteredData = data.filter((order: any) => 
            order.order_items.some((item: any) => item.seller_id === sellerId)
          );
        }

        this.orders = filteredData.map((row: any) => {
          // Filter order items by seller if sellerId is provided
          const items = sellerId 
            ? row.order_items.filter((item: any) => item.seller_id === sellerId)
            : row.order_items;

          // Calculate total for this seller's items only
          const sellerTotal = items.reduce((sum: number, item: any) => 
            sum + (Number(item.price_per_unit || 0) * Number(item.qty || 1)), 0
          );

          return {
            id: row.id,
            buyerId: row.buyer_id || '',
            buyerName: row.buyer_name || 'Pembeli',
            total: sellerId ? sellerTotal : Number(row.total || 0),
            status: row.status as OrderStatus,
            shippingAddress: row.shipping_address || '',
            paymentMethod: row.payment_method || '',
            notes: row.notes || '',
            createdAt: row.created_at,
            updatedAt: row.updated_at,
            items: items.map((item: any) => ({
              qty: Number(item.qty || 1),
              product: {
                id: item.product_id,
                name: item.product_name,
                category: item.product_category || 'Umum',
                type: (item.product_type || 'ready') as 'ready' | 'preorder' | 'limbah',
                origin: 'Indonesia',
                sellerName: item.seller_name || 'Petani',
                pricePerUnit: Number(item.price_per_unit || 0),
                unit: (item.unit || 'kg') as 'kg' | 'pcs',
                stock: 100,
                image: item.product_image || '/images/default.jpg',
              },
            })),
          };
        });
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
            shipping_address: order.shippingAddress || '',
            payment_method: order.paymentMethod || '',
            notes: order.notes || '',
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
            seller_id: item.product.sellerId || null,
            product_name: item.product.name,
            product_category: item.product.category,
            product_image: item.product.image,
            product_type: item.product.type || 'ready',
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

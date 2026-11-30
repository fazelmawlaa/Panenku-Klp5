import type { CartItem, Product } from '@/types';
import cabaiBusukImg from '@/assets/cabai_busuk.jpg';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';

const CART_STORAGE_KEY = 'panenku_cart_items';

export const initialCartItems: CartItem[] = [
  {
    product: {
      id: 'limbah-1',
      name: 'Cabai Busuk',
      type: 'limbah',
      category: 'Limbah Pertanian',
      origin: 'Aceh Jaya',
      sellerName: 'Urfan Husain',
      pricePerUnit: 10000,
      unit: 'kg',
      stock: 50,
      image: cabaiBusukImg,
      description:
        'Limbah cabai sortir berkualitas untuk bahan baku pupuk organik dan ekstraksi capsaicin.',
    },
    qty: 4,
  },
];

export class CartService {
  private getStoredItems(): CartItem[] {
    try {
      const stored = localStorage.getItem(CART_STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (e) {
      console.error('Failed to parse cart items', e);
    }
    // Set default initial cart item
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(initialCartItems));
    return initialCartItems;
  }

  public getItems(): CartItem[] {
    return this.getStoredItems();
  }

  public saveItems(items: CartItem[]): void {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('cart-updated', { detail: items }));
    }
  }

  // Sinkronisasi dengan Supabase jika user login
  public async syncWithSupabase(userId?: string): Promise<CartItem[]> {
    if (!isSupabaseConfigured || !userId) {
      return this.getItems();
    }

    try {
      const { data, error } = await supabase
        .from('cart_items')
        .select('qty, product:products(*)')
        .eq('user_id', userId);

      if (error) {
        console.warn('Error fetching cart from Supabase:', error.message);
        return this.getItems();
      }

      if (data && data.length > 0) {
        const syncedItems: CartItem[] = data
          .filter((item: any) => item.product)
          .map((item: any) => ({
            qty: item.qty,
            product: {
              id: item.product.id,
              name: item.product.name,
              type: item.product.type,
              category: item.product.category,
              origin: item.product.origin,
              sellerName: item.product.seller_name || 'Petani',
              pricePerUnit: Number(item.product.price_per_unit),
              unit: item.product.unit || 'kg',
              stock: Number(item.product.stock),
              image: item.product.image,
              description: item.product.description,
            },
          }));

        this.saveItems(syncedItems);
        return syncedItems;
      }
    } catch (e) {
      console.error('Failed to sync cart with Supabase:', e);
    }

    return this.getItems();
  }

  public addItem(product: Product, qty: number = 1, userId?: string): CartItem[] {
    const items = this.getItems();
    const existingIndex = items.findIndex((i) => i.product.id === product.id);

    if (existingIndex > -1) {
      items[existingIndex].qty += qty;
    } else {
      items.push({ product, qty });
    }

    this.saveItems(items);

    if (isSupabaseConfigured && userId) {
      supabase
        .from('cart_items')
        .upsert(
          {
            user_id: userId,
            product_id: product.id,
            qty: items.find((i) => i.product.id === product.id)?.qty || qty,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id,product_id' }
        )
        .then(({ error }) => {
          if (error) console.warn('Supabase cart upsert error:', error.message);
        });
    }

    return items;
  }

  public updateQty(productId: string, qty: number, userId?: string): CartItem[] {
    let items = this.getItems();
    if (qty <= 0) {
      items = items.filter((i) => i.product.id !== productId);
      if (isSupabaseConfigured && userId) {
        supabase
          .from('cart_items')
          .delete()
          .eq('user_id', userId)
          .eq('product_id', productId)
          .then();
      }
    } else {
      const item = items.find((i) => i.product.id === productId);
      if (item) {
        item.qty = qty;
      }
      if (isSupabaseConfigured && userId) {
        supabase
          .from('cart_items')
          .update({ qty, updated_at: new Date().toISOString() })
          .eq('user_id', userId)
          .eq('product_id', productId)
          .then();
      }
    }
    this.saveItems(items);
    return items;
  }

  public removeItem(productId: string, userId?: string): CartItem[] {
    const items = this.getItems().filter((i) => i.product.id !== productId);
    this.saveItems(items);

    if (isSupabaseConfigured && userId) {
      supabase
        .from('cart_items')
        .delete()
        .eq('user_id', userId)
        .eq('product_id', productId)
        .then();
    }

    return items;
  }

  public clearCart(userId?: string): void {
    localStorage.removeItem(CART_STORAGE_KEY);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('cart-updated', { detail: [] }));
    }
    if (isSupabaseConfigured && userId) {
      supabase.from('cart_items').delete().eq('user_id', userId).then();
    }
  }

  public getSubtotal(): number {
    return this.getItems().reduce(
      (sum, item) => sum + item.product.pricePerUnit * item.qty,
      0
    );
  }
}

export const cartService = new CartService();

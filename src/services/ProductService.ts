import type { Product, ProductType } from '@/types';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';

export interface ProductFilterCriteria {
  query?: string;
  type?: ProductType | 'all';
  origin?: string;
  sortBy?: 'price-asc' | 'price-desc' | 'name-asc' | 'stock-desc';
}

export class ProductService {
  private data: Product[];

  constructor(data: Product[]) {
    this.data = [...data];
    // Attempt background fetch if Supabase is available
    if (isSupabaseConfigured) {
      this.fetchFromSupabase().catch((err) => {
        console.warn('Gagal memuat produk dari Supabase, menggunakan data lokal:', err);
      });
    }
  }

  // Helper untuk memetakan row Supabase ke objek Product
  private mapDbToProduct(row: any): Product {
    return {
      id: row.id,
      name: row.name,
      type: row.type as ProductType,
      category: row.category,
      origin: row.origin,
      sellerName: row.seller_name || 'Petani Panenku',
      pricePerUnit: Number(row.price_per_unit || 0),
      unit: (row.unit || 'kg') as 'kg' | 'pcs',
      stock: Number(row.stock || 0),
      maxStock: row.max_stock ? Number(row.max_stock) : undefined,
      rating: row.rating ? Number(row.rating) : 5,
      harvestDate: row.harvest_date || undefined,
      cultivation: row.cultivation as 'Organik' | 'Konvensional' | undefined,
      image: row.image || '/images/default-product.jpg',
      description: row.description || '',
      aiSuggestedPrice: row.ai_suggested_price ? Number(row.ai_suggested_price) : undefined,
      aiAnalysisNote: row.ai_analysis_note || undefined,
    };
  }

  // Sinkronisasi data dari Supabase
  async fetchFromSupabase(): Promise<Product[]> {
    if (!isSupabaseConfigured) {
      return [...this.data];
    }

    try {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.warn('Supabase products query error:', error.message);
        return [...this.data];
      }

      if (data && data.length > 0) {
        const mapped = data.map((item) => this.mapDbToProduct(item));
        this.data = mapped;
        return mapped;
      }
    } catch (e) {
      console.error('Error fetching products from Supabase:', e);
    }

    return [...this.data];
  }

  getAll(type?: ProductType): Product[] {
    return type ? this.data.filter((p) => p.type === type) : [...this.data];
  }

  getById(id: string): Product | undefined {
    return this.data.find((p) => p.id === id);
  }

  search(query: string): Product[] {
    const lowerQuery = query.toLowerCase().trim();
    if (!lowerQuery) return [...this.data];
    return this.data.filter(
      (p) =>
        p.name.toLowerCase().includes(lowerQuery) ||
        p.category.toLowerCase().includes(lowerQuery) ||
        p.origin.toLowerCase().includes(lowerQuery) ||
        p.sellerName.toLowerCase().includes(lowerQuery)
    );
  }

  filter(criteria: ProductFilterCriteria): Product[] {
    let result = [...this.data];

    if (criteria.query && criteria.query.trim()) {
      const q = criteria.query.toLowerCase().trim();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.origin.toLowerCase().includes(q) ||
          p.sellerName.toLowerCase().includes(q)
      );
    }

    if (criteria.type && criteria.type !== 'all') {
      result = result.filter((p) => p.type === criteria.type);
    }

    if (criteria.origin && criteria.origin !== 'all') {
      result = result.filter((p) =>
        p.origin.toLowerCase().includes(criteria.origin!.toLowerCase())
      );
    }

    if (criteria.sortBy) {
      switch (criteria.sortBy) {
        case 'price-asc':
          result.sort((a, b) => a.pricePerUnit - b.pricePerUnit);
          break;
        case 'price-desc':
          result.sort((a, b) => b.pricePerUnit - a.pricePerUnit);
          break;
        case 'name-asc':
          result.sort((a, b) => a.name.localeCompare(b.name));
          break;
        case 'stock-desc':
          result.sort((a, b) => b.stock - a.stock);
          break;
      }
    }

    return result;
  }

  getUniqueOrigins(): string[] {
    const origins = this.data.map((p) => p.origin);
    return Array.from(new Set(origins));
  }

  filterByOrigin(origin: string): Product[] {
    return this.data.filter((p) => p.origin === origin);
  }

  sortByPrice(ascending: boolean = true): Product[] {
    return [...this.data].sort((a, b) =>
      ascending ? a.pricePerUnit - b.pricePerUnit : b.pricePerUnit - a.pricePerUnit
    );
  }

  // Tambah produk baru (Simpan ke Supabase & update local cache)
  async addProduct(newProduct: Omit<Product, 'id'> & { id?: string }): Promise<Product> {
    const productId = newProduct.id || `prod-${Date.now().toString(36)}`;
    const product: Product = {
      ...newProduct,
      id: productId,
    };

    if (isSupabaseConfigured) {
      try {
        const { error } = await supabase.from('products').insert([
          {
            id: product.id,
            name: product.name,
            type: product.type,
            category: product.category,
            origin: product.origin,
            seller_name: product.sellerName,
            price_per_unit: product.pricePerUnit,
            unit: product.unit,
            stock: product.stock,
            max_stock: product.maxStock || product.stock,
            harvest_date: product.harvestDate || null,
            cultivation: product.cultivation || null,
            image: product.image,
            description: product.description || '',
            ai_suggested_price: product.aiSuggestedPrice || null,
            ai_analysis_note: product.aiAnalysisNote || null,
          },
        ]);

        if (error) {
          console.error('Supabase product insert error:', error.message);
        }
      } catch (err) {
        console.error('Error inserting product to Supabase:', err);
      }
    }

    // Always update local memory so UI responds immediately
    this.data.unshift(product);
    return product;
  }

  // Update produk
  async updateProduct(id: string, updates: Partial<Product>): Promise<Product | undefined> {
    const index = this.data.findIndex((p) => p.id === id);
    if (index === -1) return undefined;

    const updated = { ...this.data[index], ...updates };
    this.data[index] = updated;

    if (isSupabaseConfigured) {
      try {
        const dbUpdates: any = {
          updated_at: new Date().toISOString(),
        };
        if (updates.name !== undefined) dbUpdates.name = updates.name;
        if (updates.pricePerUnit !== undefined) dbUpdates.price_per_unit = updates.pricePerUnit;
        if (updates.stock !== undefined) dbUpdates.stock = updates.stock;
        if (updates.description !== undefined) dbUpdates.description = updates.description;
        if (updates.harvestDate !== undefined) dbUpdates.harvest_date = updates.harvestDate;

        await supabase.from('products').update(dbUpdates).eq('id', id);
      } catch (e) {
        console.error('Failed to update product in Supabase:', e);
      }
    }

    return updated;
  }

  // Hapus produk
  async deleteProduct(id: string): Promise<boolean> {
    const initialLen = this.data.length;
    this.data = this.data.filter((p) => p.id !== id);

    if (isSupabaseConfigured) {
      try {
        await supabase.from('products').delete().eq('id', id);
      } catch (e) {
        console.error('Failed to delete product from Supabase:', e);
      }
    }

    return this.data.length < initialLen;
  }
}

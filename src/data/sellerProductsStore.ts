import kopiArabikaImg from '@/assets/kopi_arabika.jpg';

export interface SellerProductItem {
  id: string;
  name: string;
  type: 'preorder' | 'ready' | 'archived';
  category: string;
  categoryBadge: string;
  cultivation: string;
  pricePerUnit: number;
  unit: string;
  stock: number;
  harvestStatus?: string;
  image: string;
  description?: string;
  paymentMethods?: {
    ewallet?: string;
    virtualAccount?: string;
    creditCard?: string;
  };
}

// ==============================================================================
// DATA DUMMY TELAH DIHAPUS - Products sekarang kosong untuk user baru
// ==============================================================================
export const initialSellerProducts: SellerProductItem[] = [];

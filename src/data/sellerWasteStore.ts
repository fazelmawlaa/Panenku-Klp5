export interface SellerWasteItem {
  id: string;
  name: string;
  category: string;
  categoryBadge: string;
  source: string;
  volume: number;
  unit: string;
  pricePerUnit: number;
  image: string;
  description?: string;
  paymentMethods?: {
    ewallet?: string;
    virtualAccount?: string;
    creditCard?: string;
  };
}

// ==============================================================================
// DATA DUMMY TELAH DIHAPUS - Waste items sekarang kosong untuk user baru
// ==============================================================================
export const initialSellerWaste: SellerWasteItem[] = [];

import { mockProducts, mockMentors, mockBuyerStats, mockBuyerTransactions } from '@/data/mockData';
import { ProductService } from './ProductService';
import { OrderService } from './OrderService';
import { MentorService } from './MentorService';
import { BuyerDashboardService } from './BuyerDashboardService';
import { authService, AuthService } from './AuthService';
import { cartService, CartService } from './CartService';
import { aiService, AIService } from './AIService';
import { mentorshipService, MentorshipService } from './MentorshipService';

export const productService = new ProductService([]);
export const orderService = new OrderService();
export const mentorService = new MentorService([]);
export const buyerDashboardService = new BuyerDashboardService(
  { pesananAktif: 0, pesananSedangPanen: 0, penghematan: 0, petaniFavorit: 0, totalTransaksi: 0 },
  []
);

export {
  ProductService,
  OrderService,
  MentorService,
  BuyerDashboardService,
  authService,
  AuthService,
  cartService,
  CartService,
  aiService,
  AIService,
  mentorshipService,
  MentorshipService,
};

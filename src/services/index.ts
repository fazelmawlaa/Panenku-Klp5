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
export const buyerDashboardService = new BuyerDashboardService();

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

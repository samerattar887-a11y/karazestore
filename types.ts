

export enum Category {
  MEN = 'رجالي',
  WOMEN = 'نسائي',
  ORIENTAL = 'شرقي',
}

export interface Product {
  id: string;
  name: string;
  category: Category;
  sizes: { size: string; price: number }[];
  images: string[];
  description: string;
  isAvailable: boolean;
}

export interface CartItem {
  id: string;
  productId: string;
  name:string;
  image:string;
  size: string;
  price: number;
  quantity: number;
}

export enum PaymentMethod {
  COD = 'الدفع عند الاستلام',
  VISA = 'بطاقة فيزا',
}

export interface Order {
  id: string; // The unique UUID from the database
  invoiceNumber: string; // The custom, sequential display ID (e.g., karaze202501)
  customerName: string;
  address: {
    country: string;
    state: string;
    details: string;
  };
  phone: string;
  items: CartItem[];
  total: number;
  paymentMethod: PaymentMethod;
  date: string;
  status: 'Pending' | 'Shipped' | 'Delivered' | 'Canceled';
}

export interface Branch {
  id: string;
  city: string;
  address: string;
  phone: string;
  mapLink: string;
  image?: string;
}

export interface ChatMessage {
    sender: 'user' | 'bot';
    text: string;
}

export interface TimelineItem {
  id: string;
  year: string;
  title: string;
  description: string;
}

export interface AboutUsContent {
  heading: string;
  paragraph: string;
  mainImage: string;
  timelineItems: TimelineItem[];
}

export interface ChatbotConfig {
  name: string;
  icon: string;
  provider: 'gemini' | 'openai';
  apiEndpoint: string;
  systemPrompt: string;
}

export interface LandingPageConfig {
  title: string;
  buttonText: string;
  logoImage: string; // URL
}

export interface BrandConfig {
  logoImage: string;
  socialLinks: {
    facebook: string;
    instagram: string;
    tiktok: string;
  };
}

export interface AdminNotification {
  id: string;
  created_at: string;
  message: string;
  is_read: boolean;
  link_to: string | null;
}
/**
 * Shared Type Definitions for Plata Pods System
 */

export interface Product {
  id: string;
  name: string;
  brand: string;
  flavor: string;
  image_url: string; // Base64 representation or URL
  cost_price: number;
  sell_price: number;
  stock_qty: number;
  min_stock: number;
  supplier: string;
  status: "disponivel" | "esgotado" | "em falta";
  created_at: string;
}

export interface Sale {
  id: string;
  product_id: string;
  quantity: number;
  sell_price: number;
  payment_method: "Pix" | "Dinheiro" | "Cartão de Crédito" | "Cartão de Débito" | "Fiado";
  client_id?: string; // Optional
  notes: string;
  created_at: string;
  delivery_type?: "Retirada" | "Entrega";
  delivery_fee?: number;
  delivery_paid_by?: "Cliente" | "Loja" | "Cortesia";
  client_paid?: boolean;
  client_paid_amount?: number;
}

export interface Client {
  id: string;
  name: string;
  whatsapp: string;
  notes: string;
  created_at: string;
}

export interface Debt {
  id: string;
  client_id: string;
  sale_id?: string; // Optional
  amount: number;
  paid: boolean;
  due_date: string;
  created_at: string;
}

export interface StockEntry {
  id: string;
  product_id: string;
  quantity: number;
  cost_price: number;
  supplier: string;
  purchased_at: string;
}

export interface DbSchema {
  products: Product[];
  sales: Sale[];
  clients: Client[];
  debts: Debt[];
  stock_entries: StockEntry[];
  settings: {
    supabaseUrl: string;
    supabaseKey: string;
    useSupabase: boolean;
    debtsCriticalDays: number; // For notifications, default 7 days
  };
}

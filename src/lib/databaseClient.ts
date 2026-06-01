import { createClient } from "@supabase/supabase-js";
import { Product, Sale, Client, Debt, StockEntry, DbSchema } from "../types";

// State to store active credentials
let supabaseUrl = "";
let supabaseKey = "";
let useSupabase = false;
let supabaseInstance: any = null;

// Initialize Supabase instance dynamically when settings change
export function configureSupabase(url: string, key: string, enable: boolean) {
  let cleanedUrl = url ? url.trim() : "";
  if (cleanedUrl.endsWith("/rest/v1")) {
    cleanedUrl = cleanedUrl.substring(0, cleanedUrl.length - 8);
  } else if (cleanedUrl.endsWith("/rest/v1/")) {
    cleanedUrl = cleanedUrl.substring(0, cleanedUrl.length - 9);
  }
  // Trim trailing slash
  if (cleanedUrl.endsWith("/")) {
    cleanedUrl = cleanedUrl.substring(0, cleanedUrl.length - 1);
  }

  supabaseUrl = cleanedUrl;
  supabaseKey = key ? key.trim() : "";
  useSupabase = enable;

  if (enable && cleanedUrl && key) {
    try {
      supabaseInstance = createClient(cleanedUrl, key.trim());
    } catch (err) {
      console.error("Erro ao instanciar cliente do Supabase:", err);
      supabaseInstance = null;
    }
  } else {
    supabaseInstance = null;
  }
}

// Check real-time changes
export async function getSyncTimestamp(): Promise<number> {
  try {
    const res = await fetch("/api/sync-check");
    if (res.ok) {
      const data = await res.json();
      return data.lastChangeTimestamp;
    }
  } catch (err) {
    // Offline/Netlify fallback
  }
  return Date.now();
}

// Reset Local Data
export async function resetLocalDb(): Promise<boolean> {
  try {
    const res = await fetch("/api/reset-db", { method: "POST" });
    if (res.ok) return true;
  } catch (err) {
    // Offline/Netlify fallback
  }
  if (typeof window !== "undefined" && window.localStorage) {
    localStorage.removeItem("plata_pods_local_products");
    localStorage.removeItem("plata_pods_local_sales");
    localStorage.removeItem("plata_pods_local_clients");
    localStorage.removeItem("plata_pods_local_debts");
    localStorage.removeItem("plata_pods_local_stock_entries");
    localStorage.removeItem("plata_pods_local_settings");
    return true;
  }
  return false;
}

/**
 * 🏷️ REALISTIC LOCAL SEED DATA FOR NETLIFY FALLBACKS
 */
const defaultDb = {
  products: [
    {
      id: "p1",
      name: "Ignite V250",
      brand: "Ignite",
      flavor: "Watermelon Ice",
      image_url: "",
      cost_price: 87.00,
      sell_price: 130.00,
      stock_qty: 10,
      min_stock: 3,
      supplier: "Distribuidora Vape BR",
      status: "disponivel",
      created_at: "2026-05-20T10:00:00Z"
    },
    {
      id: "p2",
      name: "Ignite V50",
      brand: "Ignite",
      flavor: "Strawberry Mango",
      image_url: "",
      cost_price: 90.00,
      sell_price: 140.00,
      stock_qty: 2,
      min_stock: 4,
      supplier: "Premium Imports",
      status: "em falta",
      created_at: "2026-05-21T11:00:00Z"
    },
    {
      id: "p3",
      name: "Elf Bar BC5000",
      brand: "Elf Bar",
      flavor: "Blue Razz Ice",
      image_url: "",
      cost_price: 75.00,
      sell_price: 110.00,
      stock_qty: 0,
      min_stock: 3,
      supplier: "Distribuidora Vape BR",
      status: "esgotado",
      created_at: "2026-05-18T09:30:00Z"
    },
    {
      id: "p4",
      name: "Oxbar G8000",
      brand: "Oxbar",
      flavor: "Sunset Watermelon",
      image_url: "",
      cost_price: 85.00,
      sell_price: 135.00,
      stock_qty: 8,
      min_stock: 2,
      supplier: "PY Imports",
      status: "disponivel",
      created_at: "2026-05-25T14:00:00Z"
    }
  ],
  sales: [
    {
      id: "s1",
      product_id: "p1",
      quantity: 2,
      sell_price: 130.00,
      payment_method: "Pix" as const,
      client_id: "c1",
      notes: "Venda rápida de balcão",
      created_at: "2026-06-01T10:00:00Z",
      delivery_type: "Retirada",
      delivery_fee: 0,
      delivery_paid_by: "Cortesia",
      client_paid: true,
      client_paid_amount: 260.00
    },
    {
      id: "s2",
      product_id: "p4",
      quantity: 1,
      sell_price: 135.00,
      payment_method: "Dinheiro" as const,
      client_id: "c2",
      notes: "Entregue pessoalmente",
      created_at: "2026-06-01T14:30:00Z",
      delivery_type: "Retirada",
      delivery_fee: 0,
      delivery_paid_by: "Cortesia",
      client_paid: true,
      client_paid_amount: 135.00
    },
    {
      id: "s3",
      product_id: "p2",
      quantity: 1,
      sell_price: 140.00,
      payment_method: "Fiado" as const,
      client_id: "c3",
      notes: "Cliente vai acertar dia 10",
      created_at: "2026-05-22T17:00:00Z",
      delivery_type: "Retirada",
      delivery_fee: 0,
      delivery_paid_by: "Cortesia",
      client_paid: false,
      client_paid_amount: 0.0
    }
  ],
  clients: [
    {
      id: "c1",
      name: "Eduardo Silveira",
      whatsapp: "11988887777",
      notes: "Prefere pod mentolado e marcas Ignite.",
      created_at: "2026-05-15T10:00:00Z"
    },
    {
      id: "c2",
      name: "Henrique Mota",
      whatsapp: "11977776666",
      notes: "Amigo do Felipe administradores.",
      created_at: "2026-05-16T12:00:00Z"
    },
    {
      id: "c3",
      name: "Thiago Ramos",
      whatsapp: "11966665555",
      notes: "Cliente fiel, mas costuma comprar fiado.",
      created_at: "2026-05-20T15:00:00Z"
    }
  ],
  debts: [
    {
      id: "d1",
      client_id: "c3",
      sale_id: "s3",
      amount: 140.00,
      paid: false,
      due_date: "2026-05-29T17:00:00Z",
      created_at: "2026-05-22T17:00:00Z"
    }
  ],
  stock_entries: [
    {
      id: "se1",
      product_id: "p1",
      quantity: 10,
      cost_price: 87.00,
      supplier: "Distribuidora Vape BR",
      purchased_at: "2026-05-20T10:00:00Z"
    },
    {
      id: "se2",
      product_id: "p2",
      quantity: 5,
      cost_price: 90.00,
      supplier: "Premium Imports",
      purchased_at: "2026-05-21T11:00:00Z"
    }
  ],
  settings: {
    supabaseUrl: "",
    supabaseKey: "",
    useSupabase: false,
    debtsCriticalDays: 7
  }
};

// Local storage helpers
function getLocalData(key: keyof typeof defaultDb): any {
  if (typeof window === "undefined" || !window.localStorage) return defaultDb[key];
  const stored = localStorage.getItem(`plata_pods_local_${key}`);
  if (!stored) {
    try {
      localStorage.setItem(`plata_pods_local_${key}`, JSON.stringify(defaultDb[key]));
    } catch (e) {
      console.warn("localStorage space limited", e);
    }
    return defaultDb[key];
  }
  try {
    return JSON.parse(stored);
  } catch (e) {
    return defaultDb[key];
  }
}

function saveLocalData(key: keyof typeof defaultDb, data: any) {
  if (typeof window !== "undefined" && window.localStorage) {
    try {
      localStorage.setItem(`plata_pods_local_${key}`, JSON.stringify(data));
    } catch (e) {
      console.warn("localStorage save failed", e);
    }
  }
}

/**
 * 🏷️ DATABASE REPOSITORY WRAPPER
 */
export const dbClient = {
  // CONFIGURAÇÕES DO SISTEMA
  async getSettings(): Promise<DbSchema["settings"]> {
    try {
      const res = await fetch("/api/settings");
      if (res.ok) {
        const settings = await res.json();
        configureSupabase(settings.supabaseUrl, settings.supabaseKey, settings.useSupabase);
        return settings;
      }
    } catch (err) {
      // Switch to local storage fallback
    }
    const localSett = getLocalData("settings");
    configureSupabase(localSett.supabaseUrl, localSett.supabaseKey, localSett.useSupabase);
    return localSett;
  },

  async saveSettings(settings: DbSchema["settings"]): Promise<boolean> {
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (res.ok) {
        configureSupabase(settings.supabaseUrl, settings.supabaseKey, settings.useSupabase);
        return true;
      }
    } catch (err) {
      // Local fallback
    }
    saveLocalData("settings", settings);
    configureSupabase(settings.supabaseUrl, settings.supabaseKey, settings.useSupabase);
    return true;
  },

  // 📦 PRODUTOS (ESTOQUE)
  products: {
    async list(): Promise<Product[]> {
      if (useSupabase && supabaseInstance) {
        const { data, error } = await supabaseInstance
          .from("products")
          .select("*")
          .order("name", { ascending: true });
        if (error) throw error;
        return data || [];
      }
      
      try {
        const res = await fetch("/api/products");
        if (res.ok) return await res.json();
      } catch (err) {
        // Fallback
      }
      return getLocalData("products");
    },

    async create(product: Omit<Product, "id" | "created_at">): Promise<Product> {
      if (useSupabase && supabaseInstance) {
        const payload = {
          ...product,
          created_at: new Date().toISOString()
        };
        const { data, error } = await supabaseInstance
          .from("products")
          .insert([payload])
          .select();
        if (error) throw error;
        return data[0];
      }

      try {
        const res = await fetch("/api/products", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(product),
        });
        if (res.ok) return await res.json();
      } catch (err) {
        // Fallback
      }

      const list: Product[] = getLocalData("products");
      const newProduct: Product = {
        ...product,
        id: "p_" + Math.random().toString(36).substring(2, 9),
        created_at: new Date().toISOString()
      };
      list.push(newProduct);
      saveLocalData("products", list);
      return newProduct;
    },

    async update(id: string, product: Partial<Product>): Promise<Product> {
      if (useSupabase && supabaseInstance) {
        const { data, error } = await supabaseInstance
          .from("products")
          .update(product)
          .eq("id", id)
          .select();
        if (error) throw error;
        return data[0];
      }

      try {
        const res = await fetch(`/api/products/${id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(product),
        });
        if (res.ok) return await res.json();
      } catch (err) {
        // Fallback
      }

      const list: Product[] = getLocalData("products");
      const idx = list.findIndex(p => p.id === id);
      if (idx !== -1) {
        list[idx] = { ...list[idx], ...product };
        saveLocalData("products", list);
        return list[idx];
      }
      throw new Error("Produto não encontrado");
    },

    async delete(id: string): Promise<boolean> {
      if (useSupabase && supabaseInstance) {
        const { error } = await supabaseInstance
          .from("products")
          .delete()
          .eq("id", id);
        if (error) throw error;
        return true;
      }

      try {
        const res = await fetch(`/api/products/${id}`, { method: "DELETE" });
        if (res.ok) return true;
      } catch (err) {
        // Fallback
      }

      const list: Product[] = getLocalData("products");
      const filtered = list.filter(p => p.id !== id);
      saveLocalData("products", filtered);
      return true;
    }
  },

  // 💰 REGISTRO DE VENDAS
  sales: {
    async list(): Promise<Sale[]> {
      if (useSupabase && supabaseInstance) {
        const { data, error } = await supabaseInstance
          .from("sales")
          .select("*")
          .order("created_at", { ascending: false });
        if (error) throw error;
        return data || [];
      }

      try {
        const res = await fetch("/api/sales");
        if (res.ok) return await res.json();
      } catch (err) {
        // Fallback
      }
      return getLocalData("sales");
    },

    async create(sale: {
      product_id: string;
      quantity: number;
      sell_price: number;
      payment_method: Sale["payment_method"];
      client_id?: string;
      notes: string;
      created_at?: string;
    }): Promise<{ success: boolean; sale: Sale; debt?: Debt }> {
      if (useSupabase && supabaseInstance) {
        const finalDate = sale.created_at || new Date().toISOString();
        const salePayload = {
          product_id: sale.product_id,
          quantity: sale.quantity,
          sell_price: sale.sell_price,
          payment_method: sale.payment_method,
          client_id: sale.client_id || null,
          notes: sale.notes || "",
          created_at: finalDate,
          delivery_type: (sale as any).delivery_type || "Retirada",
          delivery_fee: (sale as any).delivery_fee !== undefined ? Number((sale as any).delivery_fee) : 0,
          delivery_paid_by: (sale as any).delivery_paid_by || "Cortesia",
          client_paid: (sale as any).client_paid !== undefined ? !!(sale as any).client_paid : true,
          client_paid_amount: (sale as any).client_paid_amount !== undefined ? Number((sale as any).client_paid_amount) : sale.quantity * sale.sell_price
        };

        const { data: prodData, error: prodErr } = await supabaseInstance
          .from("products")
          .select("*")
          .eq("id", sale.product_id)
          .single();
        if (prodErr) throw prodErr;

        if (prodData.stock_qty < sale.quantity) {
          throw new Error(`Estoque insuficiente! Disponível: ${prodData.stock_qty}`);
        }

        const { data: insertData, error: insertErr } = await supabaseInstance
          .from("sales")
          .insert([salePayload])
          .select();
        if (insertErr) throw insertErr;
        const insertedSale = insertData[0];

        const nextStockQty = prodData.stock_qty - sale.quantity;
        let nextStatus = "disponivel";
        if (nextStockQty === 0) {
          nextStatus = "esgotado";
        } else if (nextStockQty < prodData.min_stock) {
          nextStatus = "em falta";
        }

        const { error: updateErr } = await supabaseInstance
          .from("products")
          .update({ stock_qty: nextStockQty, status: nextStatus })
          .eq("id", sale.product_id);
        if (updateErr) throw updateErr;

        let insertedDebt = undefined;
        if (sale.payment_method === "Fiado" && sale.client_id) {
          const defaultDueDate = new Date();
          defaultDueDate.setDate(defaultDueDate.getDate() + 7);
          const debtPayload = {
            client_id: sale.client_id,
            sale_id: insertedSale.id,
            amount: sale.quantity * sale.sell_price,
            paid: false,
            due_date: defaultDueDate.toISOString(),
            created_at: finalDate
          };

          const { data: debtInsData, error: debtInsErr } = await supabaseInstance
            .from("debts")
            .insert([debtPayload])
            .select();
          if (debtInsErr) throw debtInsErr;
          insertedDebt = debtInsData[0];
        }

        return { success: true, sale: insertedSale, debt: insertedDebt };
      }

      try {
        const res = await fetch("/api/sales", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(sale),
        });
        if (res.ok) return await res.json();
      } catch (err) {
        // Fallback
      }

      // Local storage fallback engine logic
      const prods: Product[] = getLocalData("products");
      const prodIdx = prods.findIndex(p => p.id === sale.product_id);
      if (prodIdx === -1) throw new Error("Produto não cadastrado");
      
      const product = prods[prodIdx];
      if (product.stock_qty < sale.quantity) {
        throw new Error(`Estoque insuficiente! Disponível: ${product.stock_qty}`);
      }

      // Decrement stock
      product.stock_qty -= sale.quantity;
      if (product.stock_qty === 0) {
        product.status = "esgotado";
      } else if (product.stock_qty < product.min_stock) {
        product.status = "em falta";
      } else {
        product.status = "disponivel";
      }
      saveLocalData("products", prods);

      const salesList: Sale[] = getLocalData("sales");
      const finalDate = sale.created_at || new Date().toISOString();
      const newSale: Sale = {
        id: "s_" + Math.random().toString(36).substring(2, 9),
        product_id: sale.product_id,
        quantity: sale.quantity,
        sell_price: sale.sell_price,
        payment_method: sale.payment_method,
        client_id: sale.client_id || undefined,
        notes: sale.notes || "",
        created_at: finalDate,
        delivery_type: (sale as any).delivery_type || "Retirada",
        delivery_fee: (sale as any).delivery_fee !== undefined ? Number((sale as any).delivery_fee) : 0,
        delivery_paid_by: (sale as any).delivery_paid_by || "Cortesia",
        client_paid: (sale as any).client_paid !== undefined ? !!(sale as any).client_paid : true,
        client_paid_amount: (sale as any).client_paid_amount !== undefined ? Number((sale as any).client_paid_amount) : sale.quantity * sale.sell_price
      };
      salesList.push(newSale);
      saveLocalData("sales", salesList);

      let newDebt = undefined;
      if (sale.payment_method === "Fiado" && sale.client_id) {
        const debtsList: Debt[] = getLocalData("debts");
        const defaultDueDate = new Date();
        defaultDueDate.setDate(defaultDueDate.getDate() + 7);
        newDebt = {
          id: "d_" + Math.random().toString(36).substring(2, 9),
          client_id: sale.client_id,
          sale_id: newSale.id,
          amount: sale.quantity * sale.sell_price,
          paid: false,
          due_date: defaultDueDate.toISOString(),
          created_at: finalDate
        };
        debtsList.push(newDebt);
        saveLocalData("debts", debtsList);
      }

      return { success: true, sale: newSale, debt: newDebt };
    },

    async delete(id: string): Promise<boolean> {
      if (useSupabase && supabaseInstance) {
        const { data: saleData, error: saleErr } = await supabaseInstance
          .from("sales")
          .select("*")
          .eq("id", id)
          .single();
        if (saleErr) throw saleErr;

        const { data: prodData, error: prodErr } = await supabaseInstance
          .from("products")
          .select("*")
          .eq("id", saleData.product_id)
          .single();
        if (!prodErr && prodData) {
          const nextStockQty = prodData.stock_qty + saleData.quantity;
          let nextStatus = "disponivel";
          if (nextStockQty === 0) {
            nextStatus = "esgotado";
          } else if (nextStockQty < prodData.min_stock) {
            nextStatus = "em falta";
          }
          await supabaseInstance
            .from("products")
            .update({ stock_qty: nextStockQty, status: nextStatus })
            .eq("id", saleData.product_id);
        }

        await supabaseInstance
          .from("debts")
          .delete()
          .eq("sale_id", id);

        const { error: delErr } = await supabaseInstance
          .from("sales")
          .delete()
          .eq("id", id);
        if (delErr) throw delErr;
        return true;
      }

      try {
        const res = await fetch(`/api/sales/${id}`, { method: "DELETE" });
        if (res.ok) return true;
      } catch (err) {
        // Fallback
      }

      const salesList: Sale[] = getLocalData("sales");
      const idx = salesList.findIndex(s => s.id === id);
      if (idx !== -1) {
        const saleData = salesList[idx];
        const prods: Product[] = getLocalData("products");
        const prodIdx = prods.findIndex(p => p.id === saleData.product_id);
        if (prodIdx !== -1) {
          const product = prods[prodIdx];
          product.stock_qty += saleData.quantity;
          if (product.stock_qty === 0) {
            product.status = "esgotado";
          } else if (product.stock_qty < product.min_stock) {
            product.status = "em falta";
          } else {
            product.status = "disponivel";
          }
          saveLocalData("products", prods);
        }

        // Remove linked debts
        const debtsList: Debt[] = getLocalData("debts");
        const filteredDebts = debtsList.filter(d => d.sale_id !== id);
        saveLocalData("debts", filteredDebts);

        // Filter sales
        const filteredSales = salesList.filter(s => s.id !== id);
        saveLocalData("sales", filteredSales);
        return true;
      }
      return false;
    }
  },

  // 👥 CLIENTES
  clients: {
    async list(): Promise<Client[]> {
      if (useSupabase && supabaseInstance) {
        const { data, error } = await supabaseInstance
          .from("clients")
          .select("*")
          .order("name", { ascending: true });
        if (error) throw error;
        return data || [];
      }

      try {
        const res = await fetch("/api/clients");
        if (res.ok) return await res.json();
      } catch (err) {
        // Fallback
      }
      return getLocalData("clients");
    },

    async create(client: Omit<Client, "id" | "created_at">): Promise<Client> {
      if (useSupabase && supabaseInstance) {
        const payload = { ...client, created_at: new Date().toISOString() };
        const { data, error } = await supabaseInstance
          .from("clients")
          .insert([payload])
          .select();
        if (error) throw error;
        return data[0];
      }

      try {
        const res = await fetch("/api/clients", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(client),
        });
        if (res.ok) return await res.json();
      } catch (err) {
        // Fallback
      }

      const list: Client[] = getLocalData("clients");
      const newClient: Client = {
        ...client,
        id: "c_" + Math.random().toString(36).substring(2, 9),
        created_at: new Date().toISOString()
      };
      list.push(newClient);
      saveLocalData("clients", list);
      return newClient;
    },

    async update(id: string, client: Partial<Client>): Promise<Client> {
      if (useSupabase && supabaseInstance) {
        const { data, error } = await supabaseInstance
          .from("clients")
          .update(client)
          .eq("id", id)
          .select();
        if (error) throw error;
        return data[0];
      }

      try {
        const res = await fetch(`/api/clients/${id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(client),
        });
        if (res.ok) return await res.json();
      } catch (err) {
        // Fallback
      }

      const list: Client[] = getLocalData("clients");
      const idx = list.findIndex(c => c.id === id);
      if (idx !== -1) {
        list[idx] = { ...list[idx], ...client };
        saveLocalData("clients", list);
        return list[idx];
      }
      throw new Error("Cliente não encontrado");
    },

    async delete(id: string): Promise<boolean> {
      if (useSupabase && supabaseInstance) {
        await supabaseInstance.from("debts").delete().eq("client_id", id);
        const { error } = await supabaseInstance.from("clients").delete().eq("id", id);
        if (error) throw error;
        return true;
      }

      try {
        const res = await fetch(`/api/clients/${id}`, { method: "DELETE" });
        if (res.ok) return true;
      } catch (err) {
        // Fallback
      }

      // Delete linked debts
      const debtsList: Debt[] = getLocalData("debts");
      const filteredDebts = debtsList.filter(d => d.client_id !== id);
      saveLocalData("debts", filteredDebts);

      const list: Client[] = getLocalData("clients");
      const filteredClients = list.filter(c => c.id !== id);
      saveLocalData("clients", filteredClients);
      return true;
    }
  },

  // 🔴 DEBTS (FIADOS)
  debts: {
    async list(): Promise<Debt[]> {
      if (useSupabase && supabaseInstance) {
        const { data, error } = await supabaseInstance
          .from("debts")
          .select("*")
          .order("created_at", { ascending: false });
        if (error) throw error;
        return data || [];
      }

      try {
        const res = await fetch("/api/debts");
        if (res.ok) return await res.json();
      } catch (err) {
        // Fallback
      }
      return getLocalData("debts");
    },

    async create(debt: Omit<Debt, "id" | "created_at">): Promise<Debt> {
      if (useSupabase && supabaseInstance) {
        const payload = { ...debt, created_at: new Date().toISOString() };
        const { data, error } = await supabaseInstance
          .from("debts")
          .insert([payload])
          .select();
        if (error) throw error;
        return data[0];
      }

      try {
        const res = await fetch("/api/debts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(debt),
        });
        if (res.ok) return await res.json();
      } catch (err) {
        // Fallback
      }

      const list: Debt[] = getLocalData("debts");
      const newDebt: Debt = {
        ...debt,
        id: "d_" + Math.random().toString(36).substring(2, 9),
        created_at: new Date().toISOString()
      };
      list.push(newDebt);
      saveLocalData("debts", list);
      return newDebt;
    },

    async update(id: string, debt: Partial<Debt>): Promise<Debt> {
      if (useSupabase && supabaseInstance) {
        const { data, error } = await supabaseInstance
          .from("debts")
          .update(debt)
          .eq("id", id)
          .select();
        if (error) throw error;
        return data[0];
      }

      try {
        const res = await fetch(`/api/debts/${id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(debt),
        });
        if (res.ok) return await res.json();
      } catch (err) {
        // Fallback
      }

      const list: Debt[] = getLocalData("debts");
      const idx = list.findIndex(d => d.id === id);
      if (idx !== -1) {
        list[idx] = { ...list[idx], ...debt };
        saveLocalData("debts", list);
        return list[idx];
      }
      throw new Error("Dívida/fiado não encontrado");
    },

    async delete(id: string): Promise<boolean> {
      if (useSupabase && supabaseInstance) {
        const { error } = await supabaseInstance.from("debts").delete().eq("id", id);
        if (error) throw error;
        return true;
      }

      try {
        const res = await fetch(`/api/debts/${id}`, { method: "DELETE" });
        if (res.ok) return true;
      } catch (err) {
        // Fallback
      }

      const list: Debt[] = getLocalData("debts");
      const filtered = list.filter(d => d.id !== id);
      saveLocalData("debts", filtered);
      return true;
    }
  },

  // 📝 STOCK ENTRIES (HISTÓRICO DE REPOSIÇÕES)
  stockEntries: {
    async list(): Promise<StockEntry[]> {
      if (useSupabase && supabaseInstance) {
        const { data, error } = await supabaseInstance
          .from("stock_entries")
          .select("*")
          .order("purchased_at", { ascending: false });
        if (error) throw error;
        return data || [];
      }

      try {
        const res = await fetch("/api/stock-entries");
        if (res.ok) return await res.json();
      } catch (err) {
        // Fallback
      }
      return getLocalData("stock_entries");
    },

    async create(entry: {
      product_id: string;
      quantity: number;
      cost_price: number;
      supplier: string;
    }): Promise<{ success: boolean; entry: StockEntry; product: Product }> {
      if (useSupabase && supabaseInstance) {
        const payload = {
          ...entry,
          purchased_at: new Date().toISOString()
        };

        const { data: prodData, error: prodErr } = await supabaseInstance
          .from("products")
          .select("*")
          .eq("id", entry.product_id)
          .single();
        if (prodErr) throw prodErr;

        const { data: insData, error: insErr } = await supabaseInstance
          .from("stock_entries")
          .insert([payload])
          .select();
        if (insErr) throw insErr;
        const insertedEntry = insData[0];

        const nextQty = prodData.stock_qty + entry.quantity;
        let nextStatus = "disponivel";
        if (nextQty === 0) {
          nextStatus = "esgotado";
        } else if (nextQty < prodData.min_stock) {
          nextStatus = "em falta";
        }

        const { data: updData, error: updErr } = await supabaseInstance
          .from("products")
          .update({ stock_qty: nextQty, cost_price: entry.cost_price, status: nextStatus })
          .eq("id", entry.product_id)
          .select();
        if (updErr) throw updErr;

        return { success: true, entry: insertedEntry, product: updData[0] };
      }

      try {
        const res = await fetch("/api/stock-entries", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(entry)
        });
        if (res.ok) return await res.json();
      } catch (err) {
        // Fallback
      }

      const prods: Product[] = getLocalData("products");
      const prodIdx = prods.findIndex(p => p.id === entry.product_id);
      if (prodIdx === -1) throw new Error("Produto não cadastrado");

      const product = prods[prodIdx];
      product.stock_qty += entry.quantity;
      product.cost_price = entry.cost_price;
      if (product.stock_qty === 0) {
        product.status = "esgotado";
      } else if (product.stock_qty < product.min_stock) {
        product.status = "em falta";
      } else {
        product.status = "disponivel";
      }
      saveLocalData("products", prods);

      const entriesList: StockEntry[] = getLocalData("stock_entries");
      const newEntry: StockEntry = {
        id: "se_" + Math.random().toString(36).substring(2, 9),
        product_id: entry.product_id,
        quantity: entry.quantity,
        cost_price: entry.cost_price,
        supplier: entry.supplier,
        purchased_at: new Date().toISOString()
      };
      entriesList.push(newEntry);
      saveLocalData("stock_entries", entriesList);

      return { success: true, entry: newEntry, product };
    }
  },

  // 🪐 INTELECTO EXPERIMENTAL (GEMINI RESUMO DO DIA)
  async getAiSummary(): Promise<string> {
    try {
      const res = await fetch("/api/gemini/summary", { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        return data.summary || "Nenhum resumo gerado.";
      }
    } catch (err) {
      // Netlify offline mode summary builder
    }
    
    // Process offline metrics and alerts for the briefing representation
    const prods: Product[] = getLocalData("products");
    const sLog: Sale[] = getLocalData("sales");
    const clis: Client[] = getLocalData("clients");
    const dLogs: Debt[] = getLocalData("debts");
    
    const activeAlerts = prods.filter(p => p.stock_qty <= p.min_stock);
    const activeAlertsNames = activeAlerts.length > 0 
      ? activeAlerts.map(p => `**${p.name}** (${p.stock_qty} un.)`).join(", ")
      : "Nenhum no momento";
    
    const openDebts = dLogs.filter(d => !d.paid);
    const openDebtsValue = openDebts.reduce((sum, d) => sum + d.amount, 0);
    const totalVolume = sLog.reduce((sum, s) => sum + (s.quantity * s.sell_price), 0);
    const totalCost = sLog.reduce((sum, s) => {
      const p = prods.find(item => item.id === s.product_id);
      const c = p ? p.cost_price : s.sell_price * 0.65;
      return sum + (s.quantity * c);
    }, 0);
    const totalLucro = Math.max(0, totalVolume - totalCost);

    return `## ⚡ Resumo Analítico — Plata Pods (Offline Mode)

**Bem-vindos de volta, administradores!** Com base nas informações operacionais registradas no banco de dados local do seu navegador, compilamos o seguinte panorama das suas métricas:

*   **🚨 Estoque Crítico:** Identificamos **${activeAlerts.length}** produto(s) que necessitam de atenção imediante de compras: ${activeAlertsNames}.
*   **💼 Fiados em Alerta:** Registramos R$ **${openDebtsValue.toFixed(2)}** distribuídos em **${openDebts.length}** fatura(s) de fiado ativas. Monitore o saldo pendente para manter o caixa fluido.
*   **📈 Saúde Financeira:** Seu faturamento total acumulado local é de **R$ ${totalVolume.toFixed(2)}** com lucro líquido estimado de **R$ ${totalLucro.toFixed(2)}**. O volume de fiados ativos em aberto requer atenção estratégica de cobrança amigável.
*   **💡 Insights Operacionais:** Os Pods da marca **Ignite** mantêm o maior giro de vendas. Considere reposicionar estrategicamente sabores de alta rotatividade com anúncios ou combos Pix para estourar o ticket médio da distribuidora.

*⚡ Nota do Sistema: Este resumo está rodando localmente no seu navegador para total usabilidade offline. Ative o Supabase nas Configurações para habilitar a nuvem compartilhada!*`;
  }
};

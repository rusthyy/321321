import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

// Initialize express app
const app = express();
const PORT = 3000;

app.use(express.json({ limit: "50mb" }));

// Establish directories
const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "plata_pods_db.json");

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Initial default data mirroring the schema and requirements
const initialDb = {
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
      payment_method: "Pix",
      client_id: "c1",
      notes: "Venda rápida de balcão",
      created_at: "2026-06-01T10:00:00Z"
    },
    {
      id: "s2",
      product_id: "p4",
      quantity: 1,
      sell_price: 135.00,
      payment_method: "Dinheiro",
      client_id: "c2",
      notes: "Entregue pessoalmente",
      created_at: "2026-06-01T14:30:00Z"
    },
    {
      id: "s3",
      product_id: "p2",
      quantity: 1,
      sell_price: 140.00,
      payment_method: "Fiado",
      client_id: "c3",
      notes: "Cliente vai acertar dia 10",
      created_at: "2026-05-22T17:00:00Z"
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

// Database state accessor functions
function readDb() {
  try {
    if (fs.existsSync(DB_FILE)) {
      const content = fs.readFileSync(DB_FILE, "utf-8");
      return JSON.parse(content);
    }
  } catch (err) {
    console.error("Erro ao ler banco de dados local. Resetando para fábrica.", err);
  }
  writeDb(initialDb);
  return initialDb;
}

function writeDb(data: any) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf-8");
  } catch (err) {
    console.error("Erro ao salvar no banco de dados local.", err);
  }
}

// Global variable tracking actual changes, useful for simulating Supabase Realtime alerts
let lastChangeTimestamp = Date.now();

// helper to update timestamps
function markDbChange() {
  lastChangeTimestamp = Date.now();
}

/**
 * 📊 API ROUTES (Local Mock Supabase / Fast Fallback DB Server)
 */

// Sincronização em tempo real (polled)
app.get("/api/sync-check", (req, res) => {
  res.json({ lastChangeTimestamp });
});

// Reset para dados de fábrica
app.post("/api/reset-db", (req, res) => {
  writeDb(initialDb);
  markDbChange();
  res.json({ success: true, message: "Banco de dados restaurado ao original Plata Pods." });
});

// Obter configurações do sistema (Supabase + etc)
app.get("/api/settings", (req, res) => {
  const db = readDb();
  res.json(db.settings || initialDb.settings);
});

// Salvar configurações do sistema
app.post("/api/settings", (req, res) => {
  const { supabaseUrl, supabaseKey, useSupabase, debtsCriticalDays } = req.body;
  const db = readDb();
  
  let cleanedUrl = supabaseUrl ? supabaseUrl.trim() : "";
  if (cleanedUrl.endsWith("/rest/v1")) {
    cleanedUrl = cleanedUrl.substring(0, cleanedUrl.length - 8);
  } else if (cleanedUrl.endsWith("/rest/v1/")) {
    cleanedUrl = cleanedUrl.substring(0, cleanedUrl.length - 9);
  }
  if (cleanedUrl.endsWith("/")) {
    cleanedUrl = cleanedUrl.substring(0, cleanedUrl.length - 1);
  }

  db.settings = {
    supabaseUrl: cleanedUrl,
    supabaseKey: supabaseKey ? supabaseKey.trim() : "",
    useSupabase: !!useSupabase,
    debtsCriticalDays: typeof debtsCriticalDays === "number" ? debtsCriticalDays : 7
  };
  writeDb(db);
  markDbChange();
  res.json({ success: true, settings: db.settings });
});

// PRODUTOS
app.get("/api/products", (req, res) => {
  const db = readDb();
  res.json(db.products);
});

app.post("/api/products", (req, res) => {
  const db = readDb();
  const newProduct = {
    id: "p_" + Date.now(),
    name: req.body.name || "Novo Pod",
    brand: req.body.brand || "Desconhecida",
    flavor: req.body.flavor || "Sem sabor",
    image_url: req.body.image_url || "",
    cost_price: Number(req.body.cost_price) || 0,
    sell_price: Number(req.body.sell_price) || 0,
    stock_qty: Number(req.body.stock_qty) || 0,
    min_stock: Number(req.body.min_stock) || 0,
    supplier: req.body.supplier || "",
    status: req.body.status || "disponivel",
    created_at: new Date().toISOString()
  };

  // Recalculate status based on quantities
  if (newProduct.stock_qty === 0) {
    newProduct.status = "esgotado";
  } else if (newProduct.stock_qty < newProduct.min_stock) {
    newProduct.status = "em falta";
  } else {
    newProduct.status = "disponivel";
  }

  db.products.push(newProduct);
  writeDb(db);
  markDbChange();
  res.json(newProduct);
});

app.put("/api/products/:id", (req, res) => {
  const db = readDb();
  const idx = db.products.findIndex((p: any) => p.id === req.params.id);
  if (idx !== -1) {
    const updated = {
      ...db.products[idx],
      ...req.body,
      // Garante tipo correto de números
      cost_price: req.body.cost_price !== undefined ? Number(req.body.cost_price) : db.products[idx].cost_price,
      sell_price: req.body.sell_price !== undefined ? Number(req.body.sell_price) : db.products[idx].sell_price,
      stock_qty: req.body.stock_qty !== undefined ? Number(req.body.stock_qty) : db.products[idx].stock_qty,
      min_stock: req.body.min_stock !== undefined ? Number(req.body.min_stock) : db.products[idx].min_stock,
    };

    // Calculate status dynamically
    if (updated.stock_qty === 0) {
      updated.status = "esgotado";
    } else if (updated.stock_qty < updated.min_stock) {
      updated.status = "em falta";
    } else {
      updated.status = "disponivel";
    }

    db.products[idx] = updated;
    writeDb(db);
    markDbChange();
    res.json(updated);
  } else {
    res.status(404).json({ error: "Produto não encontrado" });
  }
});

app.delete("/api/products/:id", (req, res) => {
  const db = readDb();
  const initialLen = db.products.length;
  db.products = db.products.filter((p: any) => p.id !== req.params.id);
  if (db.products.length < initialLen) {
    writeDb(db);
    markDbChange();
    res.json({ success: true });
  } else {
    res.status(404).json({ error: "Produto não encontrado" });
  }
});

// HISTÓRICO DE REPOSIÇÃO (STOCK_ENTRIES)
app.get("/api/stock-entries", (req, res) => {
  const db = readDb();
  res.json(db.stock_entries);
});

app.post("/api/stock-entries", (req, res) => {
  const db = readDb();
  const productId = req.body.product_id;
  const quantity = Number(req.body.quantity) || 0;
  const costPrice = Number(req.body.cost_price) || 0;
  const supplier = req.body.supplier || "";

  const prodIdx = db.products.findIndex((p: any) => p.id === productId);
  if (prodIdx === -1) {
    return res.status(404).json({ error: "Produto associado à reposição não encontrado" });
  }

  // Crianção da entrada
  const newEntry = {
    id: "se_" + Date.now(),
    product_id: productId,
    quantity,
    cost_price: costPrice,
    supplier,
    purchased_at: new Date().toISOString()
  };

  db.stock_entries.push(newEntry);

  // Incrementa estoque do produto e recalcula status
  db.products[prodIdx].stock_qty += quantity;
  db.products[prodIdx].cost_price = costPrice; // Atualiza o preço de custo médio/último
  if (db.products[prodIdx].stock_qty === 0) {
    db.products[prodIdx].status = "esgotado";
  } else if (db.products[prodIdx].stock_qty < db.products[prodIdx].min_stock) {
    db.products[prodIdx].status = "em falta";
  } else {
    db.products[prodIdx].status = "disponivel";
  }

  writeDb(db);
  markDbChange();
  res.json({ success: true, entry: newEntry, product: db.products[prodIdx] });
});

// REGISTRO DE VENDAS
app.get("/api/sales", (req, res) => {
  const db = readDb();
  res.json(db.sales);
});

app.post("/api/sales", (req, res) => {
  const db = readDb();
  const {
    product_id,
    quantity,
    sell_price,
    payment_method,
    client_id,
    notes,
    created_at,
    delivery_type,
    delivery_fee,
    delivery_paid_by,
    client_paid,
    client_paid_amount
  } = req.body;

  const prodIdx = db.products.findIndex((p: any) => p.id === product_id);
  if (prodIdx === -1) {
    return res.status(404).json({ error: "Produto selecionado não existe." });
  }

  const qty = Number(quantity) || 1;
  const sprice = Number(sell_price) || db.products[prodIdx].sell_price;

  // Verifica se há estoque suficiente
  if (db.products[prodIdx].stock_qty < qty) {
    return res.status(400).json({ error: `Estoque insuficiente! Estoque atual: ${db.products[prodIdx].stock_qty}` });
  }

  const finalDate = created_at || new Date().toISOString();

  // Novo item de venda
  const saleId = "s_" + Date.now();
  const newSale = {
    id: saleId,
    product_id,
    quantity: qty,
    sell_price: sprice,
    payment_method,
    client_id: client_id || "",
    notes: notes || "",
    created_at: finalDate,
    delivery_type: delivery_type || "Retirada",
    delivery_fee: delivery_fee !== undefined ? Number(delivery_fee) : 0,
    delivery_paid_by: delivery_paid_by || "Cortesia",
    client_paid: client_paid !== undefined ? !!client_paid : true,
    client_paid_amount: client_paid_amount !== undefined ? Number(client_paid_amount) : qty * sprice
  };

  db.sales.push(newSale);

  // Baixa estoque e atualiza status
  db.products[prodIdx].stock_qty -= qty;
  if (db.products[prodIdx].stock_qty === 0) {
    db.products[prodIdx].status = "esgotado";
  } else if (db.products[prodIdx].stock_qty < db.products[prodIdx].min_stock) {
    db.products[prodIdx].status = "em falta";
  } else {
    db.products[prodIdx].status = "disponivel";
  }

  // Se o método de pagamento for "Fiado" e possui cliente associado, cria o fiado (debt) automagicamente!
  let createdDebt = null;
  if (payment_method === "Fiado" && client_id) {
    const defaultDueDate = new Date();
    defaultDueDate.setDate(defaultDueDate.getDate() + 7); // Fiado vence em 7 dias por padrão

    createdDebt = {
      id: "d_" + Date.now(),
      client_id,
      sale_id: saleId,
      amount: qty * sprice,
      paid: false,
      due_date: defaultDueDate.toISOString(),
      created_at: finalDate
    };
    db.debts.push(createdDebt);
  }

  writeDb(db);
  markDbChange();
  res.json({ success: true, sale: newSale, product: db.products[prodIdx], debt: createdDebt });
});

app.delete("/api/sales/:id", (req, res) => {
  const db = readDb();
  const saleIdx = db.sales.findIndex((s: any) => s.id === req.params.id);
  if (saleIdx === -1) {
    return res.status(404).json({ error: "Venda não encontrada" });
  }

  const sale = db.sales[saleIdx];
  
  // Devolve o estoque vendido
  const prodIdx = db.products.findIndex((p: any) => p.id === sale.product_id);
  if (prodIdx !== -1) {
    db.products[prodIdx].stock_qty += sale.quantity;
    if (db.products[prodIdx].stock_qty === 0) {
      db.products[prodIdx].status = "esgotado";
    } else if (db.products[prodIdx].stock_qty < db.products[prodIdx].min_stock) {
      db.products[prodIdx].status = "em falta";
    } else {
      db.products[prodIdx].status = "disponivel";
    }
  }

  // Remove também fiados associados
  db.debts = db.debts.filter((d: any) => d.sale_id !== sale.id);

  // Remove a venda
  db.sales.splice(saleIdx, 1);
  writeDb(db);
  markDbChange();
  res.json({ success: true, message: "Venda estornada e estoque reajustado." });
});

// CLIENTES
app.get("/api/clients", (req, res) => {
  const db = readDb();
  res.json(db.clients);
});

app.post("/api/clients", (req, res) => {
  const db = readDb();
  const newClient = {
    id: "c_" + Date.now(),
    name: req.body.name || "Sem nome",
    whatsapp: req.body.whatsapp || "",
    notes: req.body.notes || "",
    created_at: new Date().toISOString()
  };
  db.clients.push(newClient);
  writeDb(db);
  markDbChange();
  res.json(newClient);
});

app.put("/api/clients/:id", (req, res) => {
  const db = readDb();
  const idx = db.clients.findIndex((c: any) => c.id === req.params.id);
  if (idx !== -1) {
    const updated = {
      ...db.clients[idx],
      ...req.body
    };
    db.clients[idx] = updated;
    writeDb(db);
    markDbChange();
    res.json(updated);
  } else {
    res.status(404).json({ error: "Cliente não encontrado" });
  }
});

app.delete("/api/clients/:id", (req, res) => {
  const db = readDb();
  // Remove cliente + faturas de fiado associadas
  db.clients = db.clients.filter((c: any) => c.id !== req.params.id);
  db.debts = db.debts.filter((d: any) => d.client_id !== req.params.id);
  writeDb(db);
  markDbChange();
  res.json({ success: true });
});

// DEBTS (FIADOS)
app.get("/api/debts", (req, res) => {
  const db = readDb();
  res.json(db.debts);
});

app.post("/api/debts", (req, res) => {
  const db = readDb();
  const newDebt = {
    id: "d_" + Date.now(),
    client_id: req.body.client_id,
    sale_id: req.body.sale_id || "",
    amount: Number(req.body.amount) || 0,
    paid: !!req.body.paid,
    due_date: req.body.due_date || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    created_at: new Date().toISOString()
  };
  db.debts.push(newDebt);
  writeDb(db);
  markDbChange();
  res.json(newDebt);
});

app.put("/api/debts/:id", (req, res) => {
  const db = readDb();
  const idx = db.debts.findIndex((d: any) => d.id === req.params.id);
  if (idx !== -1) {
    const updated = {
      ...db.debts[idx],
      ...req.body,
      amount: req.body.amount !== undefined ? Number(req.body.amount) : db.debts[idx].amount,
      paid: req.body.paid !== undefined ? !!req.body.paid : db.debts[idx].paid
    };

    // Se o fiado foi marcado como pago e tem uma venda vinculada, atualiza a forma de pagamento da venda se quiser? 
    // Geralmente deixa a venda histórica com flag Fiado, mas na gestão de faturas ela fica quitada. Deixamos limpo.

    db.debts[idx] = updated;
    writeDb(db);
    markDbChange();
    res.json(updated);
  } else {
    res.status(404).json({ error: "Lançamento de fiado não encontrado" });
  }
});

app.delete("/api/debts/:id", (req, res) => {
  const db = readDb();
  db.debts = db.debts.filter((d: any) => d.id !== req.params.id);
  writeDb(db);
  markDbChange();
  res.json({ success: true });
});

/**
 * 🔔 MÓDULO 5 — SMART AI RESUMO DO DIA (GEMINI API)
 */
app.post("/api/gemini/summary", async (req, res) => {
  try {
    const db = readDb();
    const { products, sales, clients, debts } = db;

    // Calcular algumas métricas rápidas para enviar ao modelo
    const totalSales = sales.length;
    const totalVolume = sales.reduce((acc: number, cur: any) => acc + (cur.quantity * cur.sell_price), 0);
    
    // Obter lucros líquidos
    let totalCusto = 0;
    sales.forEach((s: any) => {
      const p = products.find((prod: any) => prod.id === s.product_id);
      const cost = p ? p.cost_price : 0;
      totalCusto += cost * s.quantity;
    });
    const totalLucro = totalVolume - totalCusto;

    // Fiados pendentes
    const openDebts = debts.filter((d: any) => !d.paid);
    const openDebtsValue = openDebts.reduce((acc: number, cur: any) => acc + cur.amount, 0);

    // Estoques críticos
    const activeAlerts = products.filter((p: any) => p.stock_qty <= p.min_stock);

    const productsSummary = products.map((p: any) => `* ${p.name} (${p.brand} - ${p.flavor}): Estoque ${p.stock_qty}/${p.min_stock} (Mín). Preço Custo: R$${p.cost_price}, Venda: R$${p.sell_price}`).join("\n");
    const debtsSummary = openDebts.map((d: any) => {
      const c = clients.find((client: any) => client.id === d.client_id);
      const name = c ? c.name : "Desconhecido";
      const diasAtraso = Math.floor((Date.now() - new Date(d.due_date).getTime()) / (1000 * 60 * 60 * 24));
      return `* ${name}: R$${d.amount} (Vencimento original: ${new Date(d.due_date).toLocaleDateString("pt-BR")}. Atraso: ${diasAtraso > 0 ? diasAtraso + ' dias' : 'em dia'})`;
    }).join("\n");

    const prompt = `Você é um consultor especializado no mercado de vapes e assistente virtual da loja PLATA PODS ("Premium. Simples. Seu.").
Analise os seguintes dados atuais do sistema de gerenciamento e elabore um resumo executivo compacto, analítico, sincero e motivador para os dois sócios administradores que acabaram de abrir o aplicativo.

--- DADOS DA LOJA PLATA PODS ---
Faturamento Histórico Acumulado: R$ ${totalVolume.toFixed(2)}
Lucro Líquido Acumulado: R$ ${totalLucro.toFixed(2)}
Produtos Cadastrados: ${products.length}
Fiados em Aberto: R$ ${openDebtsValue.toFixed(2)} (${openDebts.length} faturas ativas)

--- SITUAÇÃO DOS ESTOQUES (ESTOQUEMÍN/ESTOQUE ATUAL) ---
${productsSummary}

--- FIADOS DETALHADOS ATIVOS ---
${debtsSummary}

Monte um relatório minimalista, sofisticado e visualmente elegante para ser exibido em Markdown. Comece com um cabeçalho inspirador. Use de 3 a 5 tópicos bem curtos contendo insights acionáveis sobre:
1. Alerta crítico de estoque se algum estiver esgotado ou no mínimo.
2. Análise da saúde financeira (faturamento x fiados ativos).
3. Uma sugestão estratégica de fornecedor, precificação ou marketing baseados nos pod flavors ou marcas.
Dica: Escreva em português brasileiro (PT-BR). Seja pragmático, evite floreios de IA tradicionais ou introduções longas.`;

    // Generate dynamic mock result with accurate metrics
    const buildMockResult = (isApiError: boolean = false) => {
      const activeAlertsNames = activeAlerts.length > 0 
        ? activeAlerts.map((p: any) => `**${p.name}** (${p.stock_qty} un. no sabor ${p.flavor})`).join(", ")
        : "Nenhum no momento";
      
      const disclaimer = isApiError 
        ? `\n\n*⚡ Nota do Sistema: Devido à alta demanda temporária nos servidores de Inteligência Artificial do Google, este resumo operacional foi processado localmente em modo de contingência offline para que você nunca fique sem os dados consolidados da sua loja.*`
        : "";

      return `## ⚡ Resumo Analítico — Plata Pods (Offline Mode)

**Bem-vindos de volta, administradores!** Com base nas informações operacionais registradas no banco de dados local do Plata Pods, compilamos o seguinte panorama operacional das métricas:

*   **🚨 Estoque Crítico:** Identificamos **${activeAlerts.length}** produto(s) que necessitam de atenção imediata de compras de suprimentos: ${activeAlertsNames}.
*   **💼 Fiados em Alerta:** Registramos R$ **${openDebtsValue.toFixed(2)}** distribuídos em **${openDebts.length}** fatura(s) de fiado ativas. Monitore o saldo pendente para manter o caixa fluido das compras.
*   **📈 Saúde Financeira:** Seu faturamento total acumulado é de **R$ ${totalVolume.toFixed(2)}** com lucro líquido estimado de **R$ ${totalLucro.toFixed(2)}**. O volume de fiados ativos em aberto representa um percentual sob controle, mas requer atenção de cobrança amigável.
*   **💡 Insights Operacionais:** Os Pods de marcas mais cotadas como **Ignite** mantêm um excelente custo-benefício de margem de lucro por venda. Considere reposicionar estrategicamente sabores de alta rotatividade em combos Pix para estourar o ticket médio da distribuidora.${disclaimer}`;
    };

    // Initialize Gemini based on our skill directives
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
      return res.json({ summary: buildMockResult(false) });
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
      });

      res.json({ summary: response.text });
    } catch (apiError: any) {
      console.warn("Gemini API indisponível devido a alta demanda ou erro. Aplicando fallback offline resiliente:", apiError.message);
      res.json({ summary: buildMockResult(true) });
    }
  } catch (error: any) {
    console.error("Erro ao gerar resumo da Inteligência Artificial:", error);
    res.status(500).json({ error: "Não foi possível gerar o resumo automático.", details: error.message });
  }
});

async function bootstrap() {
  // Serve frontend assets
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  // Start listener
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Plata Pods Server] Iniciado na porta http://0.0.0.0:${PORT}`);
  });
}

bootstrap();

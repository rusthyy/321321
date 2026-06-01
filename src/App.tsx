import React, { useState, useEffect, useRef } from "react";
import { Product, Sale, Client, Debt, StockEntry, DbSchema } from "./types";
import { dbClient, getSyncTimestamp, configureSupabase } from "./lib/databaseClient";
import Header from "./components/Header";
import DashboardTab from "./components/DashboardTab";
import ProductsTab from "./components/ProductsTab";
import SalesTab from "./components/SalesTab";
import ClientsTab from "./components/ClientsTab";
import ConfigTab from "./components/ConfigTab";
import LoginScreen from "./components/LoginScreen";

import {
  LayoutDashboard,
  ShoppingBag,
  PlusCircle,
  Users,
  CreditCard,
  Settings,
  AlertTriangle,
  Zap,
  Info,
  Calendar,
  Sparkles,
  RefreshCw,
  TrendingUp,
  RotateCcw,
  LogOut
} from "lucide-react";

export default function App() {
  // Persistent login state
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    return localStorage.getItem("plata_pods_logged_in") === "true";
  });
  const [sessionUser, setSessionUser] = useState<string>(() => {
    return localStorage.getItem("plata_pods_username") || "admin";
  });

  // Mobile/desktop tab selection
  const [activeTab, setActiveTab ] = useState<"dashboard" | "estoque" | "vender" | "clientes" | "configuracoes">("dashboard");

  // Global State Stores
  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [debts, setDebts] = useState<Debt[]>([]);
  const [stockEntries, setStockEntries] = useState<StockEntry[]>([]);
  const [settings, setSettings] = useState<DbSchema["settings"]>({
    supabaseUrl: "",
    supabaseKey: "",
    useSupabase: false,
    debtsCriticalDays: 7,
  });

  // UI state variables
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadingComplete, setLoadingComplete] = useState(false);

  // Módulo 5 — Alertas e Resumos
  const [aiSummary, setAiSummary] = useState("");
  const [loadingAiSummary, setLoadingAiSummary] = useState(false);

  // Sync timing tracking
  const lastSyncTimestampRef = useRef<number>(Date.now());

  // Logout Handler
  const handleLogout = () => {
    localStorage.removeItem("plata_pods_logged_in");
    localStorage.removeItem("plata_pods_username");
    setIsLoggedIn(false);
  };

  // Function to gather all databases records
  const loadAllSystemData = async (silent = false) => {
    if (!silent) setIsRefreshing(true);
    try {
      // 1. Fetch settings and configure Supabase connectivity on-load
      const sett = await dbClient.getSettings();
      setSettings(sett);

      // 2. Load lists
      const [prods, sLog, clis, dLogs, stockE] = await Promise.all([
        dbClient.products.list(),
        dbClient.sales.list(),
        dbClient.clients.list(),
        dbClient.debts.list(),
        dbClient.stockEntries.list(),
      ]);

      setProducts(prods);
      setSales(sLog);
      setClients(clis);
      setDebts(dLogs);
      setStockEntries(stockE);
      
      // Update our cursor to match the server latest state
      const t = await getSyncTimestamp();
      lastSyncTimestampRef.current = t;
    } catch (err) {
      console.error("Erro ao sincronizar dados da base Plata Pods:", err);
    } finally {
      if (!silent) {
        setIsRefreshing(false);
        setLoadingComplete(true);
      }
    }
  };

  // Run initial state loading on mount
  useEffect(() => {
    loadAllSystemData();
  }, []);

  // Polling Real-time Check
  // Sincroniza estoque em tempo real entre os dois usuários cooperativos consultando a data de alteração
  useEffect(() => {
    const checkInterval = setInterval(async () => {
      try {
        const latestServerTimestamp = await getSyncTimestamp();
        if (latestServerTimestamp > lastSyncTimestampRef.current) {
          console.log("[Sync] Detectadas alterações no servidor. Sincronizando estado...");
          await loadAllSystemData(true);
          lastSyncTimestampRef.current = latestServerTimestamp;
        }
      } catch (err) {
        // Suppress polling logging
      }
    }, 5000); // 5 seconds polling check is robust and simulates active websockets seamlessly

    return () => clearInterval(checkInterval);
  }, []);

  // AI Daily Summary Trigger
  const generateVoiceSummarizedBriefing = async () => {
    setLoadingAiSummary(true);
    try {
      const summary = await dbClient.getAiSummary();
      setAiSummary(summary);
    } catch (err: any) {
      setAiSummary("Não foi possível gerar o briefing com o Gemini neste momento. " + err.message);
    } finally {
      setLoadingAiSummary(false);
    }
  };

  // Generate briefing upon loading complete
  useEffect(() => {
    if (loadingComplete) {
      generateVoiceSummarizedBriefing();
    }
  }, [loadingComplete]);

  /**
   * 🪐 GLOBAL DATABASE ACTION CALLBACK MUTATORS
   */

  const handleAddProduct = async (product: any) => {
    const res = await dbClient.products.create(product);
    await loadAllSystemData(true);
    return res;
  };

  const handleUpdateProduct = async (id: string, product: any) => {
    const res = await dbClient.products.update(id, product);
    await loadAllSystemData(true);
    return res;
  };

  const handleDeleteProduct = async (id: string) => {
    const success = await dbClient.products.delete(id);
    await loadAllSystemData(true);
    return success;
  };

  const handleAddSale = async (sale: any) => {
    const res = await dbClient.sales.create(sale);
    await loadAllSystemData(true);
    return res;
  };

  const handleDeleteSale = async (id: string) => {
    const success = await dbClient.sales.delete(id);
    await loadAllSystemData(true);
    return success;
  };

  const handleAddClient = async (client: any) => {
    const res = await dbClient.clients.create(client);
    await loadAllSystemData(true);
    return res;
  };

  const handleUpdateClient = async (id: string, client: any) => {
    const res = await dbClient.clients.update(id, client);
    await loadAllSystemData(true);
    return res;
  };

  const handleDeleteClient = async (id: string) => {
    const success = await dbClient.clients.delete(id);
    await loadAllSystemData(true);
    return success;
  };

  const handleUpdateDebt = async (id: string, debt: any) => {
    const res = await dbClient.debts.update(id, debt);
    await loadAllSystemData(true);
    return res;
  };

  const handleAddStockEntry = async (entry: any) => {
    const res = await dbClient.stockEntries.create(entry);
    await loadAllSystemData(true);
    return res;
  };

  const handleSaveSettings = async (nextSettings: DbSchema["settings"]) => {
    const success = await dbClient.saveSettings(nextSettings);
    if (success) {
      setSettings(nextSettings);
      await loadAllSystemData(true);
    }
    return success;
  };

  const handleResetDb = async () => {
    return await dbClient.saveSettings({
      supabaseUrl: "",
      supabaseKey: "",
      useSupabase: false,
      debtsCriticalDays: 7
    }).then(async () => {
      const res = await fetch("/api/reset-db", { method: "POST" });
      return res.ok;
    });
  };

  /**
   * 🔔 CRITICAL NOTIFICATIONS CALCULATION (MÓDULO 5)
   */
  const systemAlerts = React.useMemo(() => {
    const activeAlerts: string[] = [];
    const critLimit = settings.debtsCriticalDays || 7;

    // 1. Stock warning checks
    products.forEach((p) => {
      if (p.stock_qty === 0) {
        activeAlerts.push(`🔥 Pod "${p.brand} ${p.name} - ${p.flavor}" está COMPLETAMENTE ESGOTADO!`);
      } else if (p.stock_qty <= p.min_stock) {
        activeAlerts.push(`⚠️ Pod "${p.brand} ${p.name} - ${p.flavor}" está no estoque mínimo de segurança (${p.stock_qty} un restantes).`);
      }
    });

    // 2. Delinquent fiados checks (unpaid debts older than debtsCriticalDays)
    debts.forEach((d) => {
      if (!d.paid) {
        const createD = new Date(d.created_at);
        const limitMs = critLimit * 24 * 60 * 60 * 1000;
        const diffMs = Date.now() - createD.getTime();
        
        if (diffMs > limitMs) {
          const c = clients.find((cli) => cli.id === d.client_id);
          const nameStr = c ? c.name : "Cliente";
          const daysOver = Math.floor(diffMs / (1000 * 60 * 60 * 24));
          activeAlerts.push(`🔴 Fiado pendente de R$ ${d.amount.toFixed(2)} com "${nameStr}" está em atraso há ${daysOver} dias!`);
        }
      }
    });

    return activeAlerts;
  }, [products, debts, clients, settings]);

  const unpaidDebtsCount = React.useMemo(() => {
    return debts.filter((d) => !d.paid).length;
  }, [debts]);

  if (!isLoggedIn) {
    return (
      <LoginScreen
        onLoginSuccess={(user) => {
          setIsLoggedIn(true);
          setSessionUser(user);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#0A0A0A] flex flex-col font-sans select-none pb-24 md:pb-0 text-white">
      
      {/* BRAND HEADER BAR */}
      <Header
        useSupabase={settings.useSupabase}
        onRefresh={() => loadAllSystemData()}
        isRefreshing={isRefreshing}
        unpaidDebtsCount={unpaidDebtsCount}
        onLogout={handleLogout}
      />

      <div className="flex-1 flex w-full">
        
        {/* 💻 SIDEBAR DE NAVEGAÇÃO DESKTOP */}
        <aside className="hidden md:flex flex-col w-64 bg-black border-r border-[#1c1c1e] p-5 justify-between">
          <div className="space-y-6">
            
            {/* PLATA PODS BRAND HEADER LOGO */}
            <div className="flex items-center gap-3.5 px-1 select-none">
              <div className="h-10 w-10 bg-white rounded-xl flex flex-col justify-center items-center font-sans shrink-0 border border-white/10 shadow-[0_4px_12px_rgba(255,255,255,0.08)]">
                <span className="font-black text-[12px] text-black uppercase tracking-tight">Pl</span>
                <span className="font-black text-[11px] text-black uppercase tracking-tight mt-[-2px]">at</span>
              </div>
              <div className="flex flex-col justify-center">
                <h1 className="font-sans font-bold text-sm tracking-widest text-white leading-none uppercase">Plata Pods</h1>
                <span className="text-[9px] text-[#808080] font-mono tracking-widest uppercase mt-1">GESTÃO</span>
              </div>
            </div>

            {/* Menu Sections */}
            <div className="space-y-5">
              
              {/* SECTION: PRINCIPAL */}
              <div className="space-y-1.5">
                <span className="text-[9px] text-[#444444] uppercase font-mono tracking-widest block pl-3.5 mb-1 text-[8.5px] font-bold">PRINCIPAL</span>
                {[
                  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
                  { id: "estoque", label: "Estoque", icon: ShoppingBag, count: products.filter(p => p.stock_qty <= p.min_stock).length, alertColor: "bg-amber-950/30 text-amber-550 border border-amber-900/30" },
                  { id: "vender", label: "Vendas", icon: PlusCircle },
                ].map((item) => {
                  const IsActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => setActiveTab(item.id as any)}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl cursor-pointer text-[10px] font-semibold uppercase tracking-[0.12em] transition-all duration-300 ${
                        IsActive
                          ? "bg-[#111111] text-white border border-[#222222] shadow-[0_2px_8px_rgba(0,0,0,0.5)]"
                          : "text-[#A0A0A0] hover:bg-[#111111]/60 hover:text-white border border-transparent"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <item.icon className={`h-3.5 w-3.5 ${IsActive ? 'text-white' : 'text-[#808080]'}`} />
                        <span>{item.label}</span>
                      </div>
                      {item.count !== undefined && item.count > 0 && (
                        <span className={`px-1.5 py-0.5 text-[8px] rounded-md font-mono font-bold ${item.alertColor}`}>
                          {item.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* SECTION: CLIENTES */}
              <div className="space-y-1.5">
                <span className="text-[9px] text-[#444444] uppercase font-mono tracking-widest block pl-3.5 mb-1 text-[8.5px] font-bold">CLIENTES</span>
                {[
                  { id: "clientes", label: "Clientes", icon: Users },
                  { 
                    id: "clientes", // points to clients tab as well
                    label: "Fiados", 
                    icon: CreditCard, 
                    count: debts.filter(d => !d.paid).length, 
                    alertColor: "bg-red-950/40 text-red-400 border border-red-900/30",
                    showWhiteIndicator: true
                  },
                ].map((item, idx) => {
                  const IsActive = activeTab === item.id && (item.label === "Clientes" ? true : true); // mapped
                  // Custom active check to distinguish: let's highlight active if activeTab is "clientes"
                  const ReallyActive = activeTab === "clientes";
                  // To let them toggle elegantly:
                  return (
                    <button
                      key={item.label + idx}
                      onClick={() => setActiveTab("clientes")}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl cursor-pointer text-[10px] font-semibold uppercase tracking-[0.12em] transition-all duration-300 ${
                        ReallyActive && ((item.label === "Clientes" && idx === 0) || (item.label === "Fiados" && idx === 1))
                          ? "bg-[#111111] text-white border border-[#222222]"
                          : "text-[#A0A0A0] hover:bg-[#111111]/60 hover:text-white border border-transparent"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <item.icon className={`h-3.5 w-3.5 ${ReallyActive ? 'text-white' : 'text-[#808080]'}`} />
                        <span>{item.label}</span>
                      </div>
                      {item.count !== undefined && item.count > 0 ? (
                        <span className={`px-1.5 py-0.5 text-[8px] rounded-md font-mono font-bold ${item.alertColor}`}>
                          {item.count}
                        </span>
                      ) : item.showWhiteIndicator ? (
                        /* white notification bullet dot as seen in screenshot */
                        <span className="h-1 text-white bg-white w-1 mr-1 rounded-full inline-block animate-pulse"></span>
                      ) : null}
                    </button>
                  );
                })}
              </div>

              {/* SECTION: SISTEMA */}
              <div className="space-y-1.5">
                <span className="text-[9px] text-[#444444] uppercase font-mono tracking-widest block pl-3.5 mb-1 text-[8.5px] font-bold">SISTEMA</span>
                {[
                  { id: "configuracoes", label: "Config.", icon: Settings },
                ].map((item) => {
                  const IsActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => setActiveTab(item.id as any)}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl cursor-pointer text-[10px] font-semibold uppercase tracking-[0.12em] transition-all duration-300 ${
                        IsActive
                          ? "bg-[#111111] text-white border border-[#222222]"
                          : "text-[#A0A0A0] hover:bg-[#111111]/60 hover:text-white border border-transparent"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <item.icon className={`h-3.5 w-3.5 ${IsActive ? 'text-white' : 'text-[#808080]'}`} />
                        <span>{item.label}</span>
                      </div>
                    </button>
                  );
                })}
              </div>

            </div>

          </div>

          {/* 👤 BOTTON USER AVATAR CARD (MATCHING SCREENSHOT 2 PERFECTLY!) */}
          <div className="pt-4 border-t border-[#1c1c1e] select-none">
            <div className="flex items-center justify-between p-3 bg-[#111111] border border-[#222222] rounded-xl">
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 bg-zinc-100 text-black font-extrabold flex items-center justify-center rounded-full text-[10px] font-sans uppercase">
                  VS
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] text-white font-bold leading-none font-sans">Você</span>
                  <span className="text-[8px] text-[#777777] font-mono uppercase tracking-wider mt-0.5">ADMIN</span>
                </div>
              </div>
              
              {/* Logout Button */}
              <button
                onClick={handleLogout}
                title="Sair do Sistema"
                className="p-2 hover:text-red-500 text-[#555] hover:bg-red-950/25 rounded-lg cursor-pointer transition duration-300 flex items-center justify-center shrink-0"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </aside>

        {/* 📱 CONTEÚDO PRINCIPAL (DYNAMIC VIEW) */}
        <main className="flex-1 p-5 md:p-8 overflow-y-auto max-w-full">
          
          {/* TAB: ESTOQUE (MÓDULO 1) */}
          {activeTab === "estoque" && (
            <ProductsTab
              products={products}
              stockEntries={stockEntries}
              onAddProduct={handleAddProduct}
              onUpdateProduct={handleUpdateProduct}
              onDeleteProduct={handleDeleteProduct}
              onAddStockEntry={handleAddStockEntry}
            />
          )}

          {/* TAB: VENDER (MÓDULO 2) */}
          {activeTab === "vender" && (
            <SalesTab
              products={products}
              sales={sales}
              clients={clients}
              onAddSale={handleAddSale}
              onDeleteSale={handleDeleteSale}
            />
          )}

          {/* TAB: CLIENTES (MÓDULO 4) */}
          {activeTab === "clientes" && (
            <ClientsTab
              products={products}
              sales={sales}
              clients={clients}
              debts={debts}
              onAddClient={handleAddClient}
              onUpdateClient={handleUpdateClient}
              onDeleteClient={handleDeleteClient}
              onUpdateDebt={handleUpdateDebt}
            />
          )}

          {/* TAB: DASHBOARD (MÓDULO 3) */}
          {activeTab === "dashboard" && (
            <DashboardTab
              products={products}
              sales={sales}
              systemAlerts={systemAlerts}
            />
          )}

          {/* TAB: CONFIGURAÇÕES */}
          {activeTab === "configuracoes" && (
            <ConfigTab
              settings={settings}
              onSaveSettings={handleSaveSettings}
              onResetDb={handleResetDb}
              products={products}
              sales={sales}
              clients={clients}
              debts={debts}
              stockEntries={stockEntries}
            />
          )}

        </main>
      </div>

      {/* 📱 BOTTOM NAVIGATION (MOBILE BAR) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-black/95 backdrop-blur-md border-t border-[#222222] py-2 px-4 flex justify-between justify-items-center items-center z-40 shadow-xl">
        {[
          { id: "dashboard", label: "Dash", icon: LayoutDashboard },
          { id: "estoque", label: "Estoque", icon: ShoppingBag },
          { id: "vender", label: "Vendas", icon: PlusCircle },
          { id: "clientes", label: "Clientes", icon: Users },
          { id: "configuracoes", label: "Config", icon: Settings },
        ].map((item) => {
          const IsActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id as any)}
              className="flex-1 flex flex-col items-center justify-center gap-1 cursor-pointer transition text-center"
            >
              <item.icon className={`h-5 w-5 ${IsActive ? 'text-white' : 'text-[#606060]'}`} />
              <span className={`text-[9px] uppercase tracking-wider font-semibold ${IsActive ? 'text-white' : 'text-[#606060]'}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

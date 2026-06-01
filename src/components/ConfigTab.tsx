import React, { useState, useEffect } from "react";
import { SlidersHorizontal, Settings, RefreshCw, RefreshCcw, Database, Key, HelpCircle, Code, CheckCircle, AlertOctagon, Download, FileSpreadsheet, FileText } from "lucide-react";
import { DbSchema, Product, Sale, Client, Debt, StockEntry } from "../types";

interface ConfigTabProps {
  settings: DbSchema["settings"];
  onSaveSettings: (settings: DbSchema["settings"]) => Promise<boolean>;
  onResetDb: () => Promise<boolean>;
  products: Product[];
  sales: Sale[];
  clients: Client[];
  debts: Debt[];
  stockEntries: StockEntry[];
}

export default function ConfigTab({ 
  settings, 
  onSaveSettings, 
  onResetDb,
  products,
  sales,
  clients,
  debts,
  stockEntries
}: ConfigTabProps) {
  const [supabaseUrl, setSupabaseUrl] = useState(settings.supabaseUrl || "");
  const [supabaseKey, setSupabaseKey] = useState(settings.supabaseKey || "");
  const [useSupabase, setUseSupabase] = useState(settings.useSupabase || false);
  const [debtsCriticalDays, setDebtsCriticalDays] = useState(settings.debtsCriticalDays || 7);

  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [copied, setCopied] = useState(false);

  // Helper function to handle downloads safely
  const downloadFile = (content: string, filename: string, contentType: string) => {
    const blob = new Blob([content], { type: contentType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExportJSON = () => {
    const fullBackup = {
      exported_at: new Date().toISOString(),
      products: products || [],
      sales: sales || [],
      clients: clients || [],
      debts: debts || [],
      stock_entries: stockEntries || [],
      settings: settings
    };
    downloadFile(JSON.stringify(fullBackup, null, 2), `plata_pods_backup_${new Date().toISOString().split("T")[0]}.json`, "application/json");
  };

  const handleExportCSV = (type: "products" | "sales" | "clients" | "debts") => {
    let headers: string[] = [];
    let rows: any[] = [];
    
    if (type === "products") {
      headers = ["ID", "Nome", "Marca", "Sabor", "Preco Custo", "Preco Venda", "Estoque Atual", "Estoque Minimo", "Fornecedor", "Status", "Criado Em"];
      rows = (products || []).map(p => [
        p.id,
        p.name,
        p.brand,
        p.flavor,
        p.cost_price,
        p.sell_price,
        p.stock_qty,
        p.min_stock,
        p.supplier,
        p.status,
        p.created_at
      ]);
    } else if (type === "sales") {
      headers = ["ID Venda", "ID Produto", "Quantidade", "Preco Venda", "Metodo Pagamento", "ID Cliente", "Notas", "Criado Em", "Tipo Entrega", "Taxa Entrega", "Pago Por"];
      rows = (sales || []).map(s => [
        s.id,
        s.product_id,
        s.quantity,
        s.sell_price,
        s.payment_method,
        s.client_id || "",
        s.notes,
        s.created_at,
        s.delivery_type || "Retirada",
        s.delivery_fee || 0,
        s.delivery_paid_by || ""
      ]);
    } else if (type === "clients") {
      headers = ["ID Cliente", "Nome", "WhatsApp", "Notas", "Criado Em"];
      rows = (clients || []).map(c => [
        c.id,
        c.name,
        c.whatsapp,
        c.notes,
        c.created_at
      ]);
    } else if (type === "debts") {
      headers = ["ID Fiado", "ID Cliente", "ID Venda", "Valor Fatura", "Status Pago", "Vencimento", "Criado Em"];
      rows = (debts || []).map(d => [
        d.id,
        d.client_id,
        d.sale_id || "",
        d.amount,
        d.paid ? "Sim" : "Nao",
        d.due_date,
        d.created_at
      ]);
    }

    const csvContent = "\uFEFF" + [
      headers.join(";"),
      ...rows.map(row => row.map((val: any) => `"${String(val).replace(/"/g, '""')}"`).join(";"))
    ].join("\n");

    downloadFile(csvContent, `plata_pods_${type}_${new Date().toISOString().split("T")[0]}.csv`, "text/csv;charset=utf-8;");
  };

  // Elegant status message
  const [status, setStatus] = useState<{ text: string; type: "success" | "error" } | null>(null);
  
  // Sleek confirmation dialog toggle
  const [showConfirmReset, setShowConfirmReset] = useState(false);

  // CRITICAL FIX: Sync parent settings to local state when it loads asynchronously
  useEffect(() => {
    if (settings) {
      setSupabaseUrl(settings.supabaseUrl || "");
      setSupabaseKey(settings.supabaseKey || "");
      setUseSupabase(settings.useSupabase || false);
      setDebtsCriticalDays(settings.debtsCriticalDays || 7);
    }
  }, [settings]);

  // Schema creation script to present beautifully
  const supabaseSQLSchema = `
-- 1. Tabela de Clientes
CREATE TABLE IF NOT EXISTS public.clients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    whatsapp TEXT,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Tabela de Produtos (Estoque)
CREATE TABLE IF NOT EXISTS public.products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    brand TEXT NOT NULL,
    flavor TEXT NOT NULL,
    image_url TEXT,
    cost_price NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    sell_price NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    stock_qty INTEGER NOT NULL DEFAULT 0,
    min_stock INTEGER NOT NULL DEFAULT 3,
    supplier TEXT,
    status TEXT NOT NULL DEFAULT 'disponivel', -- disponivel | esgotado | em falta
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Tabela de Vendas
CREATE TABLE IF NOT EXISTS public.sales (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID REFERENCES public.products(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL DEFAULT 1,
    sell_price NUMERIC(10, 2) NOT NULL,
    payment_method TEXT NOT NULL, -- Pix | Dinheiro | Cartão de Crédito | Cartão de Débito | Fiado
    client_id UUID REFERENCES public.clients(id) ON DELETE SET NULL,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Tabela de Controles e Dívidas (Fiados)
CREATE TABLE IF NOT EXISTS public.debts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES public.clients(id) ON DELETE CASCADE,
    sale_id UUID REFERENCES public.sales(id) ON DELETE CASCADE,
    amount NUMERIC(10, 2) NOT NULL,
    paid BOOLEAN NOT NULL DEFAULT false,
    due_date TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. Tabela de Entradas de Lote (Histórico Reposições)
CREATE TABLE IF NOT EXISTS public.stock_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID REFERENCES public.products(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL,
    cost_price NUMERIC(10, 2) NOT NULL,
    supplier TEXT,
    purchased_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 6. DESATIVAR RLS (Row Level Security) - CRÍTICO PARA EVITAR ERROS DE PERMISSÃO / SINCRONIZAÇÃO
ALTER TABLE public.clients DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.products DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.debts DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_entries DISABLE ROW LEVEL SECURITY;

-- 7. RECARREGAR CACHE DE SCHEMA E CONCEDER TODOS OS ACESSOS (CORREÇÃO DE ERROR DE CACHE)
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, postgres, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, postgres, service_role;
NOTIFY pgrst, 'reload schema';
`;

  const handleCopy = () => {
    navigator.clipboard.writeText(supabaseSQLSchema.trim());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatus(null);
    try {
      const payload = {
        supabaseUrl: supabaseUrl.trim(),
        supabaseKey: supabaseKey.trim(),
        useSupabase,
        debtsCriticalDays: Number(debtsCriticalDays) || 7,
      };
      
      const success = await onSaveSettings(payload);
      if (success) {
        setStatus({ text: "Configurações atualizadas com sucesso e persistidas!", type: "success" });
      } else {
        setStatus({ text: "Erro ao enviar dados de configuração ao servidor.", type: "error" });
      }
    } catch (err: any) {
      setStatus({ text: "Houve um problema ao salvar: " + err.message, type: "error" });
    } finally {
      setSaving(false);
      // Auto dismiss success messages after 4s
      setTimeout(() => {
        setStatus((prev) => prev?.type === "success" ? null : prev);
      }, 4000);
    }
  };

  const handleResetDb = async () => {
    setResetting(true);
    setStatus(null);
    try {
      const success = await onResetDb();
      if (success) {
        setStatus({ text: "Banco de dados local restaurado. Atualizando em instantes...", type: "success" });
        setTimeout(() => {
          window.location.reload();
        }, 1500);
      } else {
        setStatus({ text: "Ocorreu um erro no servidor ao restaurar.", type: "error" });
      }
    } catch (err: any) {
      setStatus({ text: "Erro ao redefinir base: " + err.message, type: "error" });
    } finally {
      setResetting(false);
      setShowConfirmReset(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 fade-in pb-16">
      
      {/* 🔐 CONEXÃO COM O SUPABASE */}
      <div className="lg:col-span-5 bg-[#111] border border-[#222] p-6 rounded-2xl space-y-6 h-fit shadow-[0_4px_24px_rgba(0,0,0,0.4)]">
        
        <div>
          <h3 className="font-sans font-semibold text-white text-sm tracking-[0.12em] uppercase flex items-center gap-2.5">
            <Database className="h-4 w-4 text-emerald-400" />
            Vincular Plataforma Supabase
          </h3>
          <p className="text-[11px] text-[#8A8A8A] mt-1.5 leading-relaxed">
            Sincronize estoque, fiados e vendas em tempo real para múltiplos usuários.
          </p>
        </div>

        {/* Dynamic Status Notifications */}
        {status && (
          <div className={`p-4 rounded-xl border text-xs leading-relaxed flex items-start gap-2.5 transition-all ${
            status.type === "success" 
              ? "bg-[#0A2F1D]/40 text-emerald-400 border-emerald-500/20" 
              : "bg-[#3D0A0A]/40 text-red-400 border-red-500/20"
          }`}>
            <div className="mt-0.5 shrink-0">
              {status.type === "success" ? (
                <CheckCircle className="h-4 w-4 text-emerald-400" />
              ) : (
                <AlertOctagon className="h-4 w-4 text-red-400" />
              )}
            </div>
            <span>{status.text}</span>
          </div>
        )}

        <form onSubmit={handleSaveSettings} className="space-y-4">
          
          <div className="flex items-center justify-between p-3.5 bg-black/40 border border-[#222] rounded-xl text-xs">
            <div className="space-y-0.5 pr-2">
              <span className="font-sans font-semibold text-white">Sincronização Ativa</span>
              <p className="text-[10px] text-[#808080]">Redireciona leituras para o Supabase configurado.</p>
            </div>
            
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={useSupabase}
                onChange={(e) => setUseSupabase(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-[#222] rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500"></div>
            </label>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[10px] uppercase font-mono text-[#808080] tracking-wider">URL do Projeto (API Endpoint)</label>
            <div className="relative">
              <Database className="absolute left-3 top-3 h-4 w-4 text-[#555]" />
              <input
                type="text"
                placeholder="https://yourprojectid.supabase.co"
                value={supabaseUrl}
                onChange={(e) => setSupabaseUrl(e.target.value)}
                className="w-full bg-black border border-[#222] text-xs pl-9 pr-3 py-2.5 rounded-xl text-white focus:outline-none focus:border-white transition-all duration-300 font-mono"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[10px] uppercase font-mono text-[#808080] tracking-wider">Chave Anon Key (Chave Pública)</label>
            <div className="relative">
              <Key className="absolute left-3 top-3 h-4 w-4 text-[#555]" />
              <input
                type="password"
                placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                value={supabaseKey}
                onChange={(e) => setSupabaseKey(e.target.value)}
                className="w-full bg-black border border-[#222] text-xs pl-9 pr-3 py-2.5 rounded-xl text-white focus:outline-none focus:border-white transition-all duration-300 font-mono"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[10px] uppercase font-mono text-[#808080] tracking-wider">Vencimento de Fiados Tolerado (Dias)</label>
            <input
              type="number"
              value={debtsCriticalDays}
              onChange={(e) => setDebtsCriticalDays(Math.max(1, parseInt(e.target.value) || 7))}
              className="w-full bg-black border border-[#222] text-xs px-3 py-2.5 rounded-xl text-white focus:outline-none focus:border-white transition-all duration-300 font-mono"
            />
            <span className="text-[9px] text-[#808080] block mt-1 leading-normal">
              Dias tolerados a partir da venda até classificar a fatura do fiado como atrasada nos alertas do topo.
            </span>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 bg-white text-black hover:bg-[#EAEAEA] active:scale-[0.98] font-bold text-xs uppercase tracking-widest rounded-xl transition-all duration-300 cursor-pointer disabled:opacity-50"
          >
            {saving ? "Salvando..." : "Salvar Configurações"}
          </button>
        </form>

        <div className="pt-4 border-t border-[#222222]/85 space-y-4">
          <div>
            <h4 className="font-sans font-bold text-white text-xs tracking-wide uppercase flex items-center gap-1.5 text-amber-500">
              <SlidersHorizontal className="h-4 w-4" />
              Reset do Simulador Local
            </h4>
            <p className="text-[10px] text-[#808080] mt-1 leading-normal">
              Seu parceiro limpou a base? Limpe o banco local de demonstração para os produtos de fábrica.
            </p>
          </div>

          {!showConfirmReset ? (
            <button
              onClick={() => setShowConfirmReset(true)}
              className="w-full py-2.5 bg-transparent text-red-400 border border-red-500/20 hover:bg-red-500/10 hover:border-red-500/40 active:scale-[0.98] font-semibold text-[10px] uppercase tracking-widest rounded-xl cursor-pointer flex items-center justify-center gap-2 transition-all duration-300"
            >
              <RefreshCcw className="h-3.5 w-3.5" />
              Restaurar Dados Locais
            </button>
          ) : (
            <div className="bg-[#1a0c0c] border border-red-500/25 p-4 rounded-xl space-y-3">
              <p className="text-[10px] text-[#E5C4C4] leading-relaxed">
                Atenção: Isso excluirá todas as modificações locais de estoque, faturamento e clientes, restaurando a lista inicial da Plata Pods.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleResetDb}
                  disabled={resetting}
                  className="flex-1 py-1.5 bg-red-600 hover:bg-red-700 text-white text-[10px] uppercase font-bold tracking-wider rounded-lg transition"
                >
                  {resetting ? "Resetando..." : "Sim, Apagar"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowConfirmReset(false)}
                  className="flex-1 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-[#CCC] text-[10px] uppercase font-bold tracking-wider rounded-lg transition"
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 📦 EXPORTAR / BAIXAR DADOS DA LOJA */}
      <div className="lg:col-span-5 bg-[#111] border border-[#222] p-6 rounded-2xl space-y-5 shadow-[0_4px_24px_rgba(0,0,0,0.4)] h-fit">
        <div>
          <h3 className="font-sans font-semibold text-white text-sm tracking-[0.12em] uppercase flex items-center gap-2.5">
            <Download className="h-4 w-4 text-emerald-400" />
            Baixar & Exportar Dados
          </h3>
          <p className="text-[11px] text-[#8A8A8A] mt-1.5 leading-relaxed">
            Salve backups estruturados de toda a sua operação local ou em nuvem para segurança e planilhas.
          </p>
        </div>

        <div className="space-y-3.5">
          {/* Backup JSON Completo */}
          <div className="p-4 bg-black/45 border border-[#222] rounded-xl space-y-3">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-emerald-950/20 border border-emerald-500/20 text-emerald-400">
                <Database className="h-4 w-4" />
              </div>
              <div className="space-y-0.5">
                <span className="font-sans font-bold text-xs text-white block">Backup Geral do Banco</span>
                <p className="text-[10px] text-[#808080]">Arquivo JSON consolidado contendo produtos, clientes, vendas e débitos.</p>
              </div>
            </div>
            <button
              onClick={handleExportJSON}
              className="w-full py-2.5 bg-emerald-500 text-black hover:bg-emerald-450 active:scale-[0.98] font-bold text-[10px] uppercase tracking-wider rounded-lg transition duration-200 flex items-center justify-center gap-2 cursor-pointer shadow-[0_0_15px_rgba(16,185,129,0.15)] hover:shadow-[0_0_20px_rgba(16,185,129,0.3)]"
            >
              <Download className="h-3 w-3" />
              Baixar Backup Completo (.JSON)
            </button>
          </div>

          {/* Exportação CSV Individual */}
          <div className="p-4 bg-black/45 border border-[#222] rounded-xl space-y-3">
            <span className="font-sans font-bold text-xs text-white block">Planilhas Detalhadas (Excel / CSV)</span>
            <p className="text-[10px] text-[#808080] leading-snug">
              Exporta as tabelas em formato compatível com o Microsoft Excel e Planilhas Google utilizando separadores regionais (;).
            </p>
            
            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-[#1e1e1e]/80 mt-1">
              <button
                onClick={() => handleExportCSV("products")}
                className="py-2 px-2.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 font-semibold text-[10px] uppercase tracking-wider rounded-lg border border-[#222] hover:border-[#333] transition duration-200 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-450 shrink-0" />
                Estoque
              </button>

              <button
                onClick={() => handleExportCSV("sales")}
                className="py-2 px-2.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 font-semibold text-[10px] uppercase tracking-wider rounded-lg border border-[#222] hover:border-[#333] transition duration-200 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-450 shrink-0" />
                Vendas
              </button>

              <button
                onClick={() => handleExportCSV("clients")}
                className="py-2 px-2.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 font-semibold text-[10px] uppercase tracking-wider rounded-lg border border-[#222] hover:border-[#333] transition duration-200 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-450 shrink-0" />
                Clientes
              </button>

              <button
                onClick={() => handleExportCSV("debts")}
                className="py-2 px-2.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 font-semibold text-[10px] uppercase tracking-wider rounded-lg border border-[#222] hover:border-[#333] transition duration-200 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-450 shrink-0" />
                Fiados
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 💻 SCHEMA DO SUPABASE SQL EDITOR */}
      <div className="lg:col-span-12 xl:col-span-7 bg-[#111] border border-[#222] p-6 rounded-2xl space-y-4 shadow-[0_4px_24px_rgba(0,0,0,0.4)]">
        <div className="flex justify-between items-center flex-wrap gap-4">
          <div>
            <h3 className="font-sans font-semibold text-white text-sm tracking-[0.12em] uppercase flex items-center gap-2.5">
              <Code className="h-4.5 w-4.5 text-zinc-400" />
              Estrutura SQL Oficial
            </h3>
            <p className="text-[11px] text-[#8A8A8A] mt-1">Crie as tabelas no Supabase SQL Editor para garantir a comunicação.</p>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className={`px-3.5 py-1.5 text-[9px] font-bold uppercase tracking-widest rounded-xl transition-all duration-300 flex items-center gap-1.5 cursor-pointer ${
              copied 
                ? "bg-emerald-500 text-black shadow-[0_0_12px_rgba(16,185,129,0.3)]" 
                : "bg-black text-[#A0A0A0] hover:text-white hover:bg-zinc-900 border border-[#222] hover:border-zinc-750"
            }`}
          >
            {copied ? (
              <>
                <CheckCircle className="h-3 w-3" />
                Copiado!
              </>
            ) : (
              <>
                <Code className="h-3 w-3" />
                Copiar Script SQL
              </>
            )}
          </button>
        </div>

        <p className="text-xs text-[#8A8A8A] leading-relaxed">
          Para sincronizar com êxito, copie as tabelas abaixo, acesse seu painel do{" "}
          <strong>Supabase &gt; SQL Editor &gt; New Query</strong>, cole as linhas e clique em <strong>Run</strong>.
        </p>
        
        <div className="p-3.5 bg-amber-950/20 border border-amber-500/15 rounded-xl text-[11px] text-amber-400 leading-relaxed font-sans">
          <strong>⚠️ Nota de Segurança & Permissão:</strong> As políticas de RLS (Row Level Security) estão desativadas neste script para garantir a sincronização imediata sem autenticação obrigatória. Certifique-se de executar todas as linhas do script (incluindo os comandos <code className="font-mono bg-black/60 px-1 py-0.5 rounded text-amber-550 border border-amber-950/25">DISABLE ROW LEVEL SECURITY</code> ao final) para evitar erros de permissão insatisfatória no aplicativo.
        </div>

        <div className="bg-black/90 border border-[#222] p-4 rounded-xl max-h-96 overflow-y-auto">
          <pre className="text-[10px] text-zinc-400 font-mono leading-relaxed whitespace-pre scrollbar-thin">
            {supabaseSQLSchema.trim()}
          </pre>
        </div>
      </div>
    </div>
  );
}

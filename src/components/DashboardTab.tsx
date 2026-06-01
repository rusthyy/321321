import React, { useState, useMemo } from "react";
import { Product, Sale } from "../types";
import { ArrowUpRight, ArrowDownRight, Minus, Smartphone, Check, HelpCircle, AlertTriangle } from "lucide-react";

interface DashboardTabProps {
  products: Product[];
  sales: Sale[];
  systemAlerts?: string[];
}

export default function DashboardTab({ products, sales, systemAlerts = [] }: DashboardTabProps) {
  // Timeframe filter state: "7d" | "30d" | "90d"
  const [timeframe, setTimeframe] = useState<"7d" | "30d" | "90d">("30d");

  // Format today's date in Portuguese (e.g. "Segunda-feira, 2 jun 2025")
  const todayFormatted = useMemo(() => {
    const d = new Date();
    const weekday = d.toLocaleDateString("pt-BR", { weekday: "long" });
    const formattedWeekday = weekday.charAt(0).toUpperCase() + weekday.slice(1);
    
    const day = d.getDate();
    const month = d.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "");
    const year = d.getFullYear();
    
    return `${formattedWeekday}, ${day} ${month} ${year}`;
  }, []);

  // Filter sales based on the selected timeframe
  const filteredSales = useMemo(() => {
    const now = Date.now();
    const limitDays = timeframe === "7d" ? 7 : timeframe === "30d" ? 30 : 90;
    const limitMs = limitDays * 24 * 60 * 60 * 1000;
    
    return sales.filter((s) => {
      const saleTime = new Date(s.created_at).getTime();
      return now - saleTime <= limitMs;
    });
  }, [sales, timeframe]);

  // Sales for the previous period (to calculate realistic trends!)
  const previousSales = useMemo(() => {
    const now = Date.now();
    const limitDays = timeframe === "7d" ? 7 : timeframe === "30d" ? 30 : 90;
    const msPerDay = 24 * 60 * 60 * 1000;
    const currentLimitMs = limitDays * msPerDay;
    const previousLimitMs = limitDays * 2 * msPerDay;
    
    return sales.filter((s) => {
      const diff = now - new Date(s.created_at).getTime();
      return diff > currentLimitMs && diff <= previousLimitMs;
    });
  }, [sales, timeframe]);

  // Compute metrics for current filtered sales list
  const metrics = useMemo(() => {
    // 1. Current Period faturamento
    const faturamento = filteredSales.reduce((sum, s) => sum + (s.quantity * s.sell_price), 0);
    
    // 2. Current Period cost price
    const salesCost = filteredSales.reduce((sum, s) => {
      const p = products.find((prod) => prod.id === s.product_id);
      const cost = p ? p.cost_price : 0;
      return sum + (cost * s.quantity);
    }, 0);
    
    const lucroLiquido = faturamento - salesCost;
    const unidadesVendidas = filteredSales.reduce((sum, s) => sum + s.quantity, 0);
    const ticketMedio = filteredSales.length > 0 ? faturamento / filteredSales.length : 0;

    // 3. Previous Period Metrics for trend comparison
    const prevFaturamento = previousSales.reduce((sum, s) => sum + (s.quantity * s.sell_price), 0);
    const prevSalesCost = previousSales.reduce((sum, s) => {
      const p = products.find((prod) => prod.id === s.product_id);
      const cost = p ? p.cost_price : 0;
      return sum + (cost * s.quantity);
    }, 0);
    const prevLucroLiquido = prevFaturamento - prevSalesCost;
    const prevUnidadesVendidas = previousSales.reduce((sum, s) => sum + s.quantity, 0);
    const prevTicketMedio = previousSales.length > 0 ? prevFaturamento / previousSales.length : 0;

    // Percentage Helper
    const calcPercentageDiff = (curr: number, prev: number) => {
      if (prev === 0) return curr > 0 ? 100 : 0;
      return ((curr - prev) / prev) * 100;
    };

    return {
      faturamento,
      faturamentoTrend: calcPercentageDiff(faturamento, prevFaturamento),
      lucroLiquido,
      lucroTrend: calcPercentageDiff(lucroLiquido, prevLucroLiquido),
      unidadesVendidas,
      unidadesTrend: calcPercentageDiff(unidadesVendidas, prevUnidadesVendidas),
      ticketMedio,
      ticketTrend: calcPercentageDiff(ticketMedio, prevTicketMedio)
    };
  }, [filteredSales, previousSales, products]);

  // Daily weekday sales metrics distribution for Segment "VENDAS POR DIA"
  const weekdaySalesDistribution = useMemo(() => {
    const daysMap: Record<string, number> = {
      "Seg": 0,
      "Ter": 0,
      "Qua": 0,
      "Qui": 0,
      "Sex": 0,
      "Sáb": 0,
      "Dom": 0
    };

    filteredSales.forEach((s) => {
      const d = new Date(s.created_at);
      const dayIndex = d.getDay(); // 0 (Sun) to 6 (Sat)
      const dayLabels: Record<number, string> = {
        1: "Seg",
        2: "Ter",
        3: "Qua",
        4: "Qui",
        5: "Sex",
        6: "Sáb",
        0: "Dom"
      };
      const label = dayLabels[dayIndex];
      if (label !== undefined) {
        daysMap[label] += s.quantity * s.sell_price;
      }
    });

    const totalsArray = Object.entries(daysMap).map(([day, total]) => ({ day, total }));
    const maxTotal = Math.max(...totalsArray.map((x) => x.total), 1);

    return totalsArray.map(({ day, total }) => ({
      day,
      total,
      percentage: maxTotal > 0 ? (total / maxTotal) * 100 : 0
    }));
  }, [filteredSales]);

  // Payment Methods stats mapping
  const paymentMethodsStats = useMemo(() => {
    const methods = {
      Pix: { label: "Pix", total: 0, color: "bg-white" },
      Dinheiro: { label: "Dinheiro", total: 0, color: "bg-[#777777]" },
      "Cartão de Crédito": { label: "Crédito", total: 0, color: "bg-[#444444]" },
      "Cartão de Débito": { label: "Débito", total: 0, color: "bg-[#252525]" },
      Fiado: { label: "Fiado", total: 0, color: "bg-[#B91C1C]" }, // red-700
    };

    filteredSales.forEach((s) => {
      const val = s.quantity * s.sell_price;
      const key = s.payment_method;
      if (methods[key]) {
        methods[key].total += val;
      }
    });

    const grandTotal = Object.values(methods).reduce((sum, item) => sum + item.total, 0);

    return Object.entries(methods).map(([key, data]) => {
      const percentage = grandTotal > 0 ? (data.total / grandTotal) * 100 : 0;
      return {
        name: data.label,
        total: data.total,
        percentage,
        color: data.color
      };
    });
  }, [filteredSales]);

  return (
    <div className="space-y-7 fade-in pb-16">
      
      {/* 🚀 HEADER DASHBOARD */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-2 border-b border-[#1c1c1e] gap-4">
        <div>
          <h2 className="font-sans font-bold text-xl md:text-2xl text-white tracking-wide uppercase">Dashboard</h2>
          <p className="text-xs text-[#A0A0A0] mt-1 font-sans">{todayFormatted}</p>
        </div>

        {/* TIME RANGE SELECTION PILLS */}
        <div className="flex items-center bg-[#111111]/80 border border-[#222222] rounded-xl p-1 shrink-0">
          {(["7d", "30d", "90d"] as const).map((t) => {
            const IsActive = timeframe === t;
            return (
              <button
                key={t}
                onClick={() => setTimeframe(t)}
                className={`px-4.5 py-1.5 rounded-lg text-[10px] font-semibold tracking-wider uppercase transition-all duration-300 cursor-pointer ${
                  IsActive
                    ? "bg-[#252525] text-white border border-[#444444] shadow-[0_2px_8px_rgba(0,0,0,0.5)]"
                    : "text-[#808080] hover:text-white"
                }`}
              >
                {t}
              </button>
            );
          })}
        </div>
      </div>

      {/* 📊 METRICS ROW (4 COLUMNS) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* 1. FATURAMENTO */}
        <div className="bg-[#111111] border border-[#222222] p-5 rounded-2xl flex flex-col justify-between hover:border-zinc-800 transition duration-300">
          <div>
            <span className="text-[9px] font-mono tracking-[0.15em] text-[#808080] uppercase block">Faturamento</span>
            <div className="mt-2.5 flex items-baseline gap-1">
              <span className="text-sm md:text-base font-bold text-zinc-500 select-none">R$</span>
              <strong className="text-white text-2.5xl md:text-3xl lg:text-3.5xl font-sans font-extrabold tracking-tight">
                {metrics.faturamento.toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
              </strong>
            </div>
          </div>
          
          <div className="mt-4.5 flex items-center gap-1">
            {metrics.faturamentoTrend > 0 ? (
              <div className="flex items-center text-emerald-400 text-[10px] font-semibold gap-0.5">
                <ArrowUpRight className="h-3 w-3" />
                <span>+{metrics.faturamentoTrend.toFixed(0)}% vs anterior</span>
              </div>
            ) : metrics.faturamentoTrend < 0 ? (
              <div className="flex items-center text-red-400 text-[10px] font-semibold gap-0.5">
                <ArrowDownRight className="h-3 w-3" />
                <span>{metrics.faturamentoTrend.toFixed(0)}% vs anterior</span>
              </div>
            ) : (
              <div className="flex items-center text-[#777] text-[10px] font-semibold gap-0.5">
                <Minus className="h-3 w-3" />
                <span>estável</span>
              </div>
            )}
          </div>
        </div>

        {/* 2. LUCRO LÍQUIDO */}
        <div className="bg-[#111111] border border-[#222222] p-5 rounded-2xl flex flex-col justify-between hover:border-zinc-800 transition duration-300">
          <div>
            <span className="text-[9px] font-mono tracking-[0.15em] text-[#808080] uppercase block">Lucro Líquido</span>
            <div className="mt-2.5 flex items-baseline gap-1">
              <span className="text-sm md:text-base font-bold text-zinc-500 select-none">R$</span>
              <strong className="text-white text-2.5xl md:text-3xl lg:text-3.5xl font-sans font-extrabold tracking-tight">
                {metrics.lucroLiquido.toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
              </strong>
            </div>
          </div>

          <div className="mt-4.5 flex items-center gap-1">
            {metrics.lucroTrend > 0 ? (
              <div className="flex items-center text-emerald-400 text-[10px] font-semibold gap-0.5">
                <ArrowUpRight className="h-3 w-3" />
                <span>+{metrics.lucroTrend.toFixed(0)}% vs anterior</span>
              </div>
            ) : metrics.lucroTrend < 0 ? (
              <div className="flex items-center text-red-400 text-[10px] font-semibold gap-0.5">
                <ArrowDownRight className="h-3 w-3" />
                <span>{metrics.lucroTrend.toFixed(0)}% vs anterior</span>
              </div>
            ) : (
              <div className="flex items-center text-[#777] text-[10px] font-semibold gap-0.5">
                <Minus className="h-3 w-3" />
                <span>estável</span>
              </div>
            )}
          </div>
        </div>

        {/* 3. UNIDADES VENDIDAS */}
        <div className="bg-[#111111] border border-[#222222] p-5 rounded-2xl flex flex-col justify-between hover:border-zinc-800 transition duration-300">
          <div>
            <span className="text-[9px] font-mono tracking-[0.15em] text-[#808080] uppercase block">Unidades Vendidas</span>
            <div className="mt-2.5 flex items-baseline gap-1">
              <span className="text-sm md:text-base font-bold text-zinc-500 select-none">un.</span>
              <strong className="text-white text-2.5xl md:text-3xl lg:text-3.5xl font-sans font-extrabold tracking-tight">
                {metrics.unidadesVendidas}
              </strong>
            </div>
          </div>

          <div className="mt-4.5 flex items-center gap-1">
            {metrics.unidadesTrend > 0 ? (
              <div className="flex items-center text-emerald-400 text-[10px] font-semibold gap-0.5">
                <ArrowUpRight className="h-3 w-3" />
                <span>+{metrics.unidadesTrend.toFixed(0)}% vs anterior</span>
              </div>
            ) : metrics.unidadesTrend < 0 ? (
              <div className="flex items-center text-red-400 text-[10px] font-semibold gap-0.5">
                <ArrowDownRight className="h-3 w-3" />
                <span>{metrics.unidadesTrend.toFixed(0)}% vs anterior</span>
              </div>
            ) : (
              <div className="flex items-center text-[#777] text-[10px] font-semibold gap-0.5">
                <Minus className="h-3 w-3" />
                <span>estável</span>
              </div>
            )}
          </div>
        </div>

        {/* 4. TICKET MÉDIO */}
        <div className="bg-[#111111] border border-[#222222] p-5 rounded-2xl flex flex-col justify-between hover:border-zinc-800 transition duration-300">
          <div>
            <span className="text-[9px] font-mono tracking-[0.15em] text-[#808080] uppercase block">Ticket Médio</span>
            <div className="mt-2.5 flex items-baseline gap-1">
              <span className="text-sm md:text-base font-bold text-zinc-500 select-none">R$</span>
              <strong className="text-white text-2.5xl md:text-3xl lg:text-3.5xl font-sans font-extrabold tracking-tight">
                {metrics.ticketMedio.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </strong>
            </div>
          </div>

          <div className="mt-4.5 flex items-center gap-1">
            {metrics.ticketTrend > 0 ? (
              <div className="flex items-center text-emerald-400 text-[10px] font-semibold gap-0.5">
                <ArrowUpRight className="h-3 w-3" />
                <span>+{metrics.ticketTrend.toFixed(0)}% vs anterior</span>
              </div>
            ) : metrics.ticketTrend < 0 ? (
              <div className="flex items-center text-red-200 text-[10px] font-semibold gap-0.5">
                <ArrowDownRight className="h-3 w-3" />
                <span>{metrics.ticketTrend.toFixed(0)}% vs anterior</span>
              </div>
            ) : (
              <div className="flex items-center text-[#777] text-[10px] font-semibold gap-1">
                <Minus className="h-2 w-3.5 bg-zinc-700 rounded-sm inline-block shrink-0" />
                <span>estável</span>
              </div>
            )}
          </div>
        </div>

      </div>

      {/* 📉 MIDDLE INNER GRID (VENDAS POR DIA & FORMA DE PAGAMENTO) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* LEFT COLUMN: VENDAS POR DIA */}
        <div className="bg-[#111111] border border-[#222222] p-6 rounded-2xl flex flex-col space-y-5">
          <div>
            <h3 className="font-sans font-bold text-[10px] uppercase text-[#A0A0A0] tracking-[0.2em]">Vendas por Dia</h3>
          </div>

          <div className="space-y-4 flex-1 flex flex-col justify-between">
            {weekdaySalesDistribution.map((item) => (
              <div key={item.day} className="flex items-center justify-between gap-4 text-xs">
                {/* Weekday abbreviation */}
                <span className="w-8 shrink-0 font-sans text-xs text-[#A0A0A0]">{item.day}</span>
                
                {/* Horizontal Progress bar */}
                <div className="flex-1 h-2 bg-[#1c1c1e] rounded-full overflow-hidden relative">
                  <div 
                    className="h-full bg-white rounded-full transition-all duration-500"
                    style={{ width: `${Math.max(item.percentage, item.total > 0 ? 5 : 0)}%` }}
                  ></div>
                </div>
                
                {/* Capital value on the right */}
                <span className="w-16 text-right font-mono text-xs text-white font-semibold">
                  R$ {item.total.toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT COLUMN: FORMA DE PAGAMENTO */}
        <div className="bg-[#111111] border border-[#222222] p-6 rounded-2xl flex flex-col space-y-5">
          <div>
            <h3 className="font-sans font-bold text-[10px] uppercase text-[#A0A0A0] tracking-[0.2em]">Forma de Pagamento</h3>
          </div>

          <div className="space-y-4 flex-1 flex flex-col justify-between">
            {paymentMethodsStats.map((item) => (
              <div key={item.name} className="flex items-center justify-between gap-4 text-xs pb-1 border-b border-[#222222]/40 last:border-0">
                <div className="flex items-center gap-3.5">
                  {/* Status bullet dot */}
                  <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${item.color}`}></span>
                  <span className="text-white font-medium">{item.name}</span>
                </div>
                
                <div className="flex items-center gap-4 font-mono">
                  <span className={`font-bold ${item.name === "Fiado" ? "text-red-400" : "text-white"}`}>
                    R$ {item.total.toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                  </span>
                  <span className="text-[#808080] text-[10px] w-9 text-right font-semibold">
                    {item.percentage.toFixed(0)}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* 📦 PRODUTOS EM ESTOQUE ATIVOS GRID (SCREEN 2 REFERENCE!) */}
      <div className="space-y-4 pt-2">
        <div className="flex justify-between items-center pb-2 border-b border-[#1c1c1e]">
          <h3 className="font-sans font-bold text-[10px] uppercase text-[#A0A0A0] tracking-[0.2em]">Produtos em Estoque</h3>
          <span className="text-[9px] font-mono text-[#606060] uppercase">{products.length} modelos cadastrados</span>
        </div>

        {products.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {products.map((p) => {
              const IsLowStock = p.stock_qty <= p.min_stock;
              const IsOutOfStock = p.stock_qty === 0;

              return (
                <div 
                  key={p.id}
                  className="bg-[#111111] border border-[#222222] rounded-2xl p-4.5 flex flex-col justify-between hover:border-zinc-800 transition duration-300 group"
                >
                  {/* cover visual image container with modern pod-smartphone visual or real image */}
                  <div className="w-full aspect-square bg-[#161616]/80 rounded-xl flex items-center justify-center border border-[#222222]/80 group-hover:bg-[#1a1a1a] transition duration-350 relative overflow-hidden mb-4 p-3.5">
                    {/* decorative subtle glowing radial */}
                    <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/15"></div>
                    {p.image_url ? (
                      <img
                        src={p.image_url}
                        alt={p.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-contain filter drop-shadow-[0_4px_8px_rgba(255,255,255,0.08)] group-hover:scale-105 transition duration-300 relative z-10"
                      />
                    ) : (
                      <Smartphone className="h-8 w-8 text-[#282828] group-hover:text-zinc-600 transition duration-300 relative z-10" />
                    )}
                  </div>

                  {/* Brand & Name specs */}
                  <div className="space-y-1">
                    <span className="block text-[8px] uppercase font-mono tracking-widest text-[#777] font-bold">
                      {p.brand}
                    </span>
                    <h4 className="font-sans font-bold text-xs text-white leading-snug group-hover:text-zinc-300 transition line-clamp-2">
                      {p.name} {p.flavor ? `— ${p.flavor}` : ""}
                    </h4>
                  </div>

                  {/* Pricing and Stock badging */}
                  <div className="flex items-center justify-between pt-3 mt-3 border-t border-[#222222]/50">
                    <span className="font-mono text-xs text-white font-bold">
                      R$ {p.sell_price.toFixed(2)}
                    </span>

                    {/* Stock badging */}
                    <span className={`px-2 py-0.5 rounded-md text-[9px] font-mono font-bold uppercase tracking-wider ${
                      IsOutOfStock
                        ? "bg-red-950/40 text-red-400 border border-red-900/30"
                        : IsLowStock
                        ? "bg-amber-950/40 text-amber-500 border border-amber-900/40"
                        : "bg-emerald-950/20 text-emerald-400 border border-emerald-900/10"
                    }`}>
                      {p.stock_qty} un
                    </span>
                  </div>

                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-10 border border-[#222] bg-black rounded-2xl text-center">
            <p className="text-xs text-[#606060] font-mono uppercase">Nenhum vape cadastrado na prateleira.</p>
          </div>
        )}
      </div>

    </div>
  );
}

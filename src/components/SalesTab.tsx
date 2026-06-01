import React, { useState, useMemo } from "react";
import { Product, Sale, Client } from "../types";
import { Search, ShoppingBag, Plus, CreditCard, ChevronRight, DollarSign, Wallet, FileText, Calendar, Loader2, Trash2, AlertTriangle } from "lucide-react";

interface SalesTabProps {
  products: Product[];
  sales: Sale[];
  clients: Client[];
  onAddSale: (sale: any) => Promise<any>;
  onDeleteSale: (id: string) => Promise<boolean>;
}

export const PAYMENT_METHODS = [
  { id: "Pix", label: "PIX", color: "border-emerald-500/30 hover:border-emerald-500 text-emerald-400 bg-emerald-950/10" },
  { id: "Dinheiro", label: "DINHEIRO", color: "border-[#C0C0C0]/30 hover:border-[#C0C0C0] text-[#FFFFFF] bg-[#1a1a1a]" },
  { id: "Cartão de Crédito", label: "CRÉDITO", color: "border-[#A0A0A0]/30 hover:border-white text-white bg-black" },
  { id: "Cartão de Débito", label: "DÉBITO", color: "border-[#606060]/30 hover:border-[#A0A0A0] text-white bg-black" },
  { id: "Fiado", label: "FIADO", color: "border-red-500/30 hover:border-red-500 text-red-400 bg-red-950/10" },
];

export default function SalesTab({ products, sales, clients, onAddSale, onDeleteSale }: SalesTabProps) {
  // Checkout Form States
  const [selectedProductId, setSelectedProductId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [sellPrice, setSellPrice] = useState("");
  const [clientId, setClientId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<Sale["payment_method"]>("Pix");
  const [customDate, setCustomDate] = useState("");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  // Delivery and client payment states
  const [deliveryType, setDeliveryType] = useState<"Retirada" | "Entrega">("Retirada");
  const [deliveryFee, setDeliveryFee] = useState("0");
  const [deliveryPaidBy, setDeliveryPaidBy] = useState<"Cliente" | "Loja" | "Cortesia">("Cliente");
  const [clientPaid, setClientPaid] = useState(true);
  const [clientPaidAmount, setClientPaidAmount] = useState("");

  // Local premium inline states
  const [errorSale, setErrorSale] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Search filter for sales history
  const [historySearch, setHistorySearch] = useState("");
  const [filterPayment, setFilterPayment] = useState("TODOS");

  // Filter out available products
  const availableProducts = useMemo(() => {
    return products.filter((p) => p.stock_qty > 0);
  }, [products]);

  // Handle product select (prefills standard sell price)
  const handleProductSelect = (id: string) => {
    setSelectedProductId(id);
    const prod = products.find((p) => p.id === id);
    if (prod) {
      setSellPrice(prod.sell_price.toString());
    }
  };

  // Autocomplete quick search for pods during sell
  const [podSearch, setPodSearch] = useState("");
  const filteredAutocompleteProducts = useMemo(() => {
    if (!podSearch.trim()) return [];
    const q = podSearch.toLowerCase();
    return availableProducts.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.flavor.toLowerCase().includes(q)
    );
  }, [availableProducts, podSearch]);

  // Register checkout
  const handleSubmitSale = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorSale(null);
    if (!selectedProductId) {
      setErrorSale("Por favor selecione um pod descartável da busca ou do estoque.");
      return;
    }

    const prod = products.find((p) => p.id === selectedProductId);
    if (!prod) return;

    if (prod.stock_qty < quantity) {
      setErrorSale(`Quantidade selecionada supera o estoque disponível (${prod.stock_qty} un).`);
      return;
    }

    // Fiado check
    if (paymentMethod === "Fiado" && !clientId) {
      setErrorSale("Você deve associar a venda a um Cliente Cadastrado para registrar Fiados pendentes no financeiro.");
      return;
    }

    let finalDate: string | undefined = undefined;
    if (customDate) {
      const parsed = new Date(customDate);
      if (isNaN(parsed.getTime())) {
        setErrorSale("Data/Hora retroativa inválida. Se desejar, limpe o campo para salvar no horário de agora.");
        return;
      }
      finalDate = parsed.toISOString();
    }

    setIsSubmitting(true);
    try {
      const orderTotal = Number(quantity) * (parseFloat(sellPrice) || prod.sell_price);
      const payload = {
        product_id: selectedProductId,
        quantity: Number(quantity),
        sell_price: parseFloat(sellPrice) || prod.sell_price,
        payment_method: paymentMethod,
        client_id: clientId || undefined,
        notes: notes || "",
        created_at: finalDate,
        delivery_type: deliveryType,
        delivery_fee: deliveryType === "Entrega" ? parseFloat(deliveryFee) || 0 : 0,
        delivery_paid_by: deliveryType === "Entrega" ? deliveryPaidBy : "Cortesia",
        client_paid: clientPaid,
        client_paid_amount: clientPaid ? (clientPaidAmount ? parseFloat(clientPaidAmount) || 0 : orderTotal) : 0,
      };

      await onAddSale(payload);
      
      // Visual feedback animation
      setShowSuccess(true);
      setErrorSale(null);
      setTimeout(() => setShowSuccess(false), 3000);

      // Clean form fields
      setSelectedProductId("");
      setQuantity(1);
      setSellPrice("");
      setClientId("");
      setPaymentMethod("Pix");
      setCustomDate("");
      setNotes("");
      setPodSearch("");
      setDeliveryType("Retirada");
      setDeliveryFee("0");
      setDeliveryPaidBy("Cliente");
      setClientPaid(true);
      setClientPaidAmount("");
    } catch (err: any) {
      setErrorSale("Erro ao validar transação: " + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Sales list formatting with full metadata search
  const filteredSalesHistory = useMemo(() => {
    let result = [...sales];

    if (historySearch.trim()) {
      const q = historySearch.toLowerCase();
      result = result.filter((s) => {
        const prod = products.find((p) => p.id === s.product_id);
        const nameMatch = prod?.name.toLowerCase().includes(q) || prod?.brand.toLowerCase().includes(q) || prod?.flavor.toLowerCase().includes(q);
        const cli = clients.find((c) => c.id === s.client_id);
        const clientMatch = cli?.name.toLowerCase().includes(q);
        const noteMatch = s.notes.toLowerCase().includes(q);
        return nameMatch || clientMatch || noteMatch;
      });
    }

    if (filterPayment !== "TODOS") {
      result = result.filter((s) => s.payment_method === filterPayment);
    }

    return result;
  }, [sales, products, clients, historySearch, filterPayment]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 fade-in pb-16">
      
      {/* 🚀 LADO ESQUERDO: PDV CHECKOUT RÁPIDO */}
      <div className="lg:col-span-5 bg-[#111] border border-[#222] p-5 rounded-2xl space-y-5 h-fit relative">
        {showSuccess && (
          <div className="absolute inset-0 bg-[#0A0a0A]/95 backdrop-blur-md rounded-2xl z-30 flex flex-col items-center justify-center text-center p-6 space-y-3 animate-fade-in">
            <div className="h-14 w-14 bg-emerald-500 rounded-full flex items-center justify-center border-4 border-emerald-950 shadow-[0_0_20px_#10b981]">
              <svg className="w-8 h-8 text-black" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h4 className="font-sans font-bold text-white text-lg tracking-wide uppercase">Venda Registrada!</h4>
            <p className="text-xs text-[#A0A0A0] max-w-xs leading-relaxed">Estoque atualizado e transação consolidada nas métricas financeiras.</p>
          </div>
        )}

        <div>
          <h3 className="font-sans font-bold text-white text-base tracking-wide uppercase">Atendimento Digital (PDV)</h3>
          <p className="text-xs text-[#A0A0A0] mt-0.5">Registre vendas em menos de 4 toques em telas de celular.</p>
        </div>

        {errorSale && (
          <div className="p-3 bg-red-950/20 border border-red-500/15 text-red-400 text-xs rounded-xl flex items-center gap-2 animate-shake">
            <AlertTriangle className="h-4 w-4 shrink-0 text-red-500" />
            <span>{errorSale}</span>
          </div>
        )}

        <form onSubmit={handleSubmitSale} className="space-y-4">
          
          {/* Autocomplete Produto */}
          <div className="space-y-1.5">
            <label className="block text-[10px] uppercase font-mono text-[#A0A0A0] tracking-wider">Buscar Pod Vape</label>
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-[#606060]" />
              <input
                type="text"
                placeholder="Busque por sabor, marca do vape..."
                value={podSearch}
                onChange={(e) => {
                  setPodSearch(e.target.value);
                  if (e.target.value === "") {
                    setSelectedProductId("");
                    setSellPrice("");
                  }
                }}
                className="w-full bg-black border border-[#222] text-xs pl-9 pr-3 py-2.5 rounded-lg focus:outline-none focus:border-[#C0C0C0]"
              />
            </div>

            {/* Grid de Autocomplete Instantâneo */}
            {filteredAutocompleteProducts.length > 0 && (
              <div className="z-20 max-h-48 overflow-y-auto border border-[#222] bg-black text-xs rounded-lg shadow-xl divide-y divide-[#222]">
                {filteredAutocompleteProducts.slice(0, 5).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      handleProductSelect(p.id);
                      setPodSearch(`${p.brand} ${p.name} - ${p.flavor}`);
                    }}
                    className="w-full text-left px-3 py-2.5 hover:bg-[#111] text-white flex justify-between items-center cursor-pointer transition"
                  >
                    <div>
                      <span className="font-medium text-white">{p.brand} {p.name}</span>
                      <p className="text-[10px] text-[#A0A0A0] font-light mt-0.5">Sabor: {p.flavor}</p>
                    </div>
                    <div className="text-right font-mono">
                      <span className="bg-emerald-950/20 border border-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded text-[10px]">
                        R$ {p.sell_price.toFixed(2)}
                      </span>
                      <p className="text-[9px] text-[#A0A0A0] mt-0.5">{p.stock_qty} un em estoque</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Seletor dropdown clássico caso queira clicar */}
          {!podSearch && (
            <div className="space-y-1.5">
              <label className="block text-[10px] uppercase font-mono text-[#A0A0A0] tracking-wider">Produtos em Estoque</label>
              <select
                value={selectedProductId}
                onChange={(e) => handleProductSelect(e.target.value)}
                className="w-full bg-black border border-[#222] text-xs px-3 py-2.5 rounded-lg focus:outline-none focus:border-[#C0C0C0]"
              >
                <option value="">Selecione um vape do estoque...</option>
                {availableProducts.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.brand} {p.name} ({p.flavor}) — R$ {p.sell_price.toFixed(2)} (Qtd: {p.stock_qty})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Quantidade e Preço de Venda */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-[10px] uppercase font-mono text-[#A0A0A0] tracking-wider">Quantidade</label>
              <input
                type="number"
                min="1"
                required
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-full bg-black border border-[#222] text-white text-xs px-3 py-2.5 rounded-lg focus:outline-none focus:border-[#C0C0C0] font-mono text-center"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[10px] uppercase font-mono text-[#A0A0A0] tracking-wider">Preço Cobrado (R$)</label>
              <input
                type="number"
                step="0.01"
                required
                value={sellPrice}
                onChange={(e) => setSellPrice(e.target.value)}
                className="w-full bg-black border border-[#222] text-white text-xs px-3 py-2.5 rounded-lg focus:outline-none focus:border-[#C0C0C0] font-mono"
                placeholder="R$ 0,00"
              />
            </div>
          </div>

          {/* Escolha do Cliente (Opcional) */}
          <div className="space-y-1.5">
            <label className="block text-[10px] uppercase font-mono text-[#A0A0A0] tracking-wider">
              Cliente {paymentMethod === "Fiado" && <span className="text-red-400 font-bold">*</span>}
            </label>
            <select
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              className="w-full bg-black border border-[#222] text-xs px-3 py-2.5 rounded-lg focus:outline-none"
            >
              <option value="">Consumidor Final (Sem cadastro)</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.whatsapp})
                </option>
              ))}
            </select>
          </div>

          {/* Formas de Pagamento em Botões Tácteis Gigantes */}
          <div className="space-y-3">
            <label className="block text-[10px] uppercase font-mono text-[#A0A0A0] tracking-wider">Forma de Pagamento</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {PAYMENT_METHODS.map((m) => {
                const isSelected = paymentMethod === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPaymentMethod(m.id as Sale["payment_method"])}
                    className={`border px-3 py-2.5 rounded-xl text-[10px] font-bold text-center uppercase tracking-wide cursor-pointer transition ${
                      isSelected
                        ? `${m.color} scale-102 border-current shadow-[0_0_10px_rgba(255,255,255,0.05)]`
                        : "border-[#222]/80 hover:border-[#1a1a1a] text-[#A0A0A0]"
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 🚗 DADOS DE ENTREGA & PAGAMENTO */}
          <div className="bg-[#18181b]/35 border border-zinc-800/80 p-4.5 rounded-xl space-y-3.5">
            <span className="block text-[9.5px] uppercase font-mono tracking-wider text-[#A0A0A0] font-bold">Entrega & Recebimento</span>
            
            {/* Tipo de Entrega */}
            <div className="space-y-1.5">
              <label className="block text-[10px] uppercase font-mono text-[#808080]">Como o cliente obterá o produto?</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDeliveryType("Retirada")}
                  className={`px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer transition ${
                    deliveryType === "Retirada"
                      ? "bg-zinc-800 text-white border border-zinc-700"
                      : "bg-transparent text-zinc-400 border border-transparent hover:text-white"
                  }`}
                >
                  Veio Buscar (Retirada)
                </button>
                <button
                  type="button"
                  onClick={() => setDeliveryType("Entrega")}
                  className={`px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer transition ${
                    deliveryType === "Entrega"
                      ? "bg-white text-black border border-white"
                      : "bg-transparent text-zinc-400 border border-transparent hover:text-white"
                  }`}
                >
                  Fazer Entrega (Delivery)
                </button>
              </div>
            </div>

            {/* Condicionais de Entrega */}
            {deliveryType === "Entrega" && (
              <div className="grid grid-cols-2 gap-3 p-3 bg-black/40 rounded-xl border border-zinc-900 animate-slide-down">
                <div className="space-y-1.5">
                  <label className="block text-[10px] uppercase font-mono text-[#A0A0A0]">Quem paga a entrega?</label>
                  <select
                    value={deliveryPaidBy}
                    onChange={(e) => setDeliveryPaidBy(e.target.value as any)}
                    className="w-full bg-black border border-[#222] text-xs px-2.5 py-2 rounded-lg text-white"
                  >
                    <option value="Cliente">Cliente Pagou</option>
                    <option value="Loja">Eu Paguei (Loja)</option>
                    <option value="Cortesia">Cortesia / Grátis</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[10px] uppercase font-mono text-[#A0A0A0]">Valor da Entrega (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="R$ 0,00"
                    value={deliveryFee}
                    onChange={(e) => setDeliveryFee(e.target.value)}
                    className="w-full bg-black border border-[#222] text-white text-xs px-3 py-2 rounded-lg font-mono"
                  />
                </div>
              </div>
            )}

            {/* Recebimento (Se o cliente pagou) */}
            <div className="space-y-1.5 border-t border-zinc-905 pt-3">
              <label className="block text-[10px] uppercase font-mono text-[#808080]">O cliente já pagou?</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setClientPaid(true);
                    setClientPaidAmount("");
                  }}
                  className={`px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer transition ${
                    clientPaid
                      ? "bg-emerald-950/20 text-emerald-400 border border-emerald-500/20"
                      : "bg-transparent text-zinc-400 border border-transparent hover:text-white"
                  }`}
                >
                  Sim, Pago
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setClientPaid(false);
                    setClientPaidAmount("0");
                  }}
                  className={`px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer transition ${
                    !clientPaid
                      ? "bg-red-950/20 text-red-400 border border-red-500/20"
                      : "bg-transparent text-zinc-400 border border-transparent hover:text-white"
                  }`}
                >
                  Não (Fiado / Pendente)
                </button>
              </div>
            </div>

            {/* Valor Pago pelo cliente if yes */}
            {clientPaid && (
              <div className="space-y-1.5 animate-slide-down">
                <div className="flex justify-between items-center text-[10px] uppercase font-mono text-[#A0A0A0]">
                  <label>Quanto pago pelo Cliente (R$)</label>
                  <span className="text-[9px] text-zinc-600 font-bold">Opcional</span>
                </div>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder={`Integral: R$ ${(quantity * (parseFloat(sellPrice) || (products.find(p => p.id === selectedProductId)?.sell_price || 0))).toFixed(2)}`}
                  value={clientPaidAmount}
                  onChange={(e) => setClientPaidAmount(e.target.value)}
                  className="w-full bg-black border border-[#222] text-white text-xs px-3 py-2 rounded-lg font-mono"
                />
                <span className="block text-[9px] text-zinc-500 leading-normal">
                  Deixe vazio se pagou 100%. Digite o valor caso tenha pago entrada ou sinal.
                </span>
              </div>
            )}
          </div>

          {/* Data Opcional retroativa se for o caso */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center mb-1">
              <label className="block text-[10px] uppercase font-mono text-[#A0A0A0] tracking-wider">Retroagir Data (Opcional)</label>
              <span className="text-[9px] font-mono text-[#606060]">Default: Agora</span>
            </div>
            <input
              type="datetime-local"
              value={customDate}
              onChange={(e) => setCustomDate(e.target.value)}
              className="w-full bg-black border border-[#222] text-xs px-3 py-2 rounded-lg"
            />
          </div>

          {/* Observações da venda */}
          <div className="space-y-1.5">
            <label className="block text-[10px] uppercase font-mono text-[#A0A0A0] tracking-wider">Observações / Detalhes</label>
            <textarea
              rows={2}
              placeholder="Digite notas extras sobre a entrega, etc."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full bg-black border border-[#222] text-xs px-3 py-2 rounded-lg text-white"
            />
          </div>

          {/* Botão Final de Submissão */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 bg-white text-black hover:bg-opacity-90 font-bold text-xs uppercase tracking-widest rounded-xl transition cursor-pointer flex items-center justify-center gap-2 shadow-md hover:shadow-lg"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Processando...
              </>
            ) : (
              <>
                <ShoppingBag className="h-4 w-4" />
                Registrar Venda (R$ {(quantity * (parseFloat(sellPrice) || 0)).toFixed(2)})
              </>
            )}
          </button>
        </form>
      </div>

      {/* 🧾 LADO DIREITO: HISTÓRICO DE VENDAS */}
      <div className="lg:col-span-7 space-y-4">
        <div className="bg-[#111] border border-[#222] p-4 rounded-xl flex flex-col sm:flex-row gap-3 items-center">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#A0A0A0]" />
            <input
              type="text"
              placeholder="Buscar histórico por produto ou cliente..."
              value={historySearch}
              onChange={(e) => setHistorySearch(e.target.value)}
              className="w-full bg-black border border-[#222] text-xs pl-9 pr-3 py-2 rounded-lg"
            />
          </div>

          <div className="w-full sm:w-auto">
            <select
              value={filterPayment}
              onChange={(e) => setFilterPayment(e.target.value)}
              className="w-full bg-black border border-[#222] text-xs px-3 py-2 rounded-lg"
            >
              <option value="TODOS">Todos os Métodos</option>
              <option value="Pix">PIX</option>
              <option value="Dinheiro">Dinheiro</option>
              <option value="Cartão de Crédito">Cartão de Crédito</option>
              <option value="Cartão de Débito">Cartão de Débito</option>
              <option value="Fiado">Fiado</option>
            </select>
          </div>
        </div>

        {/* Lista de Registros */}
        <div className="space-y-3.5 max-h-[70vh] overflow-y-auto pr-1">
          {filteredSalesHistory.length > 0 ? (
            filteredSalesHistory.map((s) => {
              const prod = products.find((p) => p.id === s.product_id);
              const cli = clients.find((c) => c.id === s.client_id);
              const orderTotal = s.quantity * s.sell_price;
              const payColor = PAYMENT_METHODS.find((pm) => pm.id === s.payment_method);

              return (
                <div
                  key={s.id}
                  className="bg-[#111111] border border-[#222222] hover:border-[#333] p-4 rounded-xl transition duration-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative group"
                >
                  <div className="space-y-1 max-w-lg">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono text-[#A0A0A0]">
                        {new Date(s.created_at).toLocaleDateString("pt-BR", {
                          day: "2-digit",
                          month: "2-digit",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                      <span className="text-[9px] bg-black/60 border border-[#222] text-[#A0A0A0] px-1.5 py-0.5 rounded font-mono">
                        ID: {s.id}
                      </span>
                    </div>

                    <h4 className="font-sans font-bold text-white text-sm">
                      {prod ? `${prod.brand} ${prod.name}` : "Vape Deletado"}
                    </h4>

                    {prod && <p className="text-xs text-[#A0A0A0] font-light">Sabor: {prod.flavor}</p>}

                    {/* Cliente associado */}
                    {cli ? (
                      <p className="text-xs text-[#C0C0C0] font-sans">
                        Cliente: <strong className="text-white font-medium">{cli.name}</strong>
                      </p>
                    ) : (
                      s.client_id && <p className="text-xs text-[#A0A0A0] font-sans">Cliente ID: {s.client_id}</p>
                    )}

                    {/* Dados de entrega, buscar e quanto pagou */}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {s.delivery_type === "Entrega" ? (
                        <span className="text-[10px] bg-sky-950/25 text-sky-450 border border-sky-900/30 px-2 py-0.5 rounded font-mono">
                          🚚 Entrega (Taxa R$ {(s.delivery_fee || 0).toFixed(2)} — {s.delivery_paid_by === "Cliente" ? "Pago pelo Cliente" : s.delivery_paid_by === "Loja" ? "Pago pela Loja/Eu" : "Cortesia / Grátis"})
                        </span>
                      ) : (
                        <span className="text-[10px] bg-zinc-900 text-zinc-455 border border-zinc-800 px-2 py-0.5 rounded font-mono">
                          🛍️ Retirada (Veio buscar)
                        </span>
                      )}

                      {s.client_paid === false ? (
                        <span className="text-[10px] bg-red-950/25 text-red-400 border border-red-900/40 px-2 py-0.5 rounded font-mono font-bold">
                          🔴 CLIENTE NÃO PAGOU (Pendente)
                        </span>
                      ) : (
                        <span className="text-[10px] bg-emerald-950/20 text-emerald-400 border border-emerald-900/30 px-2 py-0.5 rounded font-mono font-size-[11px]">
                          🟢 Cliente Pagou: R$ {(s.client_paid_amount !== undefined ? s.client_paid_amount : orderTotal).toFixed(2)}
                        </span>
                      )}
                    </div>

                    {s.notes && (
                      <p className="text-[10px] text-amber-300 bg-amber-950/10 px-2 py-1 rounded inline-block block mt-1">
                        Notas: {s.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex sm:flex-col items-baseline sm:items-end justify-between sm:justify-center gap-1.5">
                    <span className="font-mono text-sm font-bold text-white">R$ {orderTotal.toFixed(2)}</span>
                    <span className="text-[9px] text-[#A0A0A0] font-mono">
                      ({s.quantity} {s.quantity === 1 ? 'unidade' : 'unidades'} x R$ {s.sell_price.toFixed(2)})
                    </span>

                    <span className="text-[10px] uppercase font-bold border border-[#222] bg-black text-[#C0C0C0] px-2 py-0.5 rounded-full mt-1.5">
                      {s.payment_method}
                    </span>

                    {confirmDeleteId === s.id ? (
                      <div className="flex items-center gap-1.5 bg-red-950/20 border border-red-500/20 p-1.5 rounded-lg mt-1.5">
                        <span className="text-[8px] text-red-400 font-mono uppercase font-bold pl-1 animate-pulse">Estornar?</span>
                        <button
                          onClick={async () => {
                            await onDeleteSale(s.id);
                            setConfirmDeleteId(null);
                          }}
                          className="px-2 py-0.5 text-[8px] uppercase font-bold text-white bg-red-600 hover:bg-red-700 rounded transition cursor-pointer"
                        >
                          Sim
                        </button>
                        <button
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-0.5 text-[8px] uppercase font-bold text-zinc-400 bg-zinc-800 hover:bg-zinc-700 rounded transition cursor-pointer"
                        >
                          Não
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setConfirmDeleteId(s.id)}
                        className="text-[10px] text-red-500 hover:text-red-400 bg-red-950/20 px-2.5 py-1 rounded border border-red-900/10 hover:border-red-500/20 transition cursor-pointer md:opacity-0 md:group-hover:opacity-100 self-end mt-1.5 block"
                      >
                        Estornar
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="py-12 bg-[#111] border border-[#222] text-center rounded-xl text-xs text-[#606060] font-mono leading-relaxed">
              Nenhuma venda registrada na base com os critérios informados.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

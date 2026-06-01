import React, { useState, useMemo } from "react";
import { Product, Sale, Client, Debt } from "../types";
import { Plus, Search, HelpCircle, Phone, MessageSquare, Edit2, Trash2, Check, AlertCircle, ShoppingCart } from "lucide-react";

interface ClientsTabProps {
  products: Product[];
  sales: Sale[];
  clients: Client[];
  debts: Debt[];
  onAddClient: (client: any) => Promise<any>;
  onUpdateClient: (id: string, client: any) => Promise<any>;
  onDeleteClient: (id: string) => Promise<boolean>;
  onUpdateDebt: (id: string, debt: any) => Promise<any>;
}

export default function ClientsTab({
  products,
  sales,
  clients,
  debts,
  onAddClient,
  onUpdateClient,
  onDeleteClient,
  onUpdateDebt,
}: ClientsTabProps) {
  // App States
  const [search, setSearch] = useState("");
  const [isCriaOpen, setIsCriaOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);

  // Local premium inline feedback states
  const [errorClient, setErrorClient] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmPayId, setConfirmPayId] = useState<string | null>(null);

  // Form Client States
  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  // Filter clients
  const filteredClients = useMemo(() => {
    if (!search.trim()) return clients;
    const q = search.toLowerCase();
    return clients.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.whatsapp.includes(q) ||
        c.notes.toLowerCase().includes(q)
    );
  }, [clients, search]);

  // Aggregate customer calculations (debts, purchase count, total spent)
  const clientPortfolio = useMemo(() => {
    return filteredClients.map((c) => {
      // Find sales
      const clientSales = sales.filter((s) => s.client_id === c.id);
      const totalPurchases = clientSales.length;
      const totalSpent = clientSales.reduce((acc, cur) => acc + cur.quantity * cur.sell_price, 0);

      // Find debts
      const clientDebts = debts.filter((d) => d.client_id === c.id);
      const unpaidDebts = clientDebts.filter((d) => !d.paid);
      const totalOwed = unpaidDebts.reduce((acc, cur) => acc + cur.amount, 0);

      // Find max latency (days overdue)
      let maxOverdueDays = 0;
      unpaidDebts.forEach((d) => {
        const dueDate = new Date(d.due_date);
        const now = new Date();
        if (dueDate < now) {
          const diffMs = now.getTime() - dueDate.getTime();
          const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
          maxOverdueDays = Math.max(maxOverdueDays, diffDays);
        }
      });

      return {
        client: c,
        totalPurchases,
        totalSpent,
        totalOwed,
        unpaidDebts,
        maxOverdueDays,
      };
    });
  }, [filteredClients, sales, debts]);

  // Total devedor geral do período
  const totalOutstandingOwed = useMemo(() => {
    return debts.filter((d) => !d.paid).reduce((acc, cur) => acc + cur.amount, 0);
  }, [debts]);

  // Submit client creation
  const handleClientSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorClient(null);
    if (!name.trim()) {
      setErrorClient("O nome do comprador ou sócio é obrigatório.");
      return;
    }

    setSaving(true);
    try {
      if (editingClient) {
        // Edit mode
        await onUpdateClient(editingClient.id, { name, whatsapp, notes });
      } else {
        // Create mode
        await onAddClient({ name, whatsapp, notes });
      }

      // Reset
      setName("");
      setWhatsapp("");
      setNotes("");
      setEditingClient(null);
      setErrorClient(null);
      setIsCriaOpen(false);
    } catch (err: any) {
      setErrorClient("Erro ao salvar cliente: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  // Pre-fill fields for editing
  const handleStartEdit = (c: Client) => {
    setEditingClient(c);
    setName(c.name);
    setWhatsapp(c.whatsapp);
    setNotes(c.notes);
    setIsCriaOpen(true);
  };

  // WhatsApp billing text builder
  const handleWhatsAppBilling = (cName: string, phone: string, amount: number, debtDate: string, podName: string) => {
    // Treat phone string (keep numbers only)
    const rawNumber = phone.replace(/\D/g, "");
    
    // Auto prefix 55 if length is standard mobile without country code
    const ddiPhone = rawNumber.startsWith("55") ? rawNumber : `55${rawNumber}`;
    
    const dFmt = new Date(debtDate).toLocaleDateString("pt-BR");
    const msg = `Olá ${cName}! Tudo bem? Passando para lembrar da fatura em aberto de R$ ${amount.toFixed(2)} vencida em ${dFmt} referente ao seu pod descartável (${podName}). Se puder me mandar o PIX, ajuda a liberar seu próximo pedido! Forte abraço da Plata Pods.`;
    
    const encoded = encodeURIComponent(msg);
    window.open(`https://wa.me/${ddiPhone}?text=${encoded}`, "_blank");
  };

  return (
    <div className="space-y-6 fade-in pb-16">
      
      {/* Cards de Fiados Pendentes */}
      <div className="bg-red-950/10 border border-red-500/20 p-5 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex gap-3 items-center">
          <div className="h-10 w-10 bg-red-950/20 border border-red-500/30 rounded-xl flex items-center justify-center text-red-400">
            <AlertCircle className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-sans font-bold text-white text-sm tracking-wide uppercase">Dívidas e Fiados em Aberto</h3>
            <p className="text-xs text-[#A0A0A0] mt-0.5">Gestão das faturas pendentes dos clientes da Plata Pods.</p>
          </div>
        </div>
        <div className="text-left md:text-right font-mono">
          <span className="text-[10px] text-[#A0A0A0] block uppercase tracking-wider">Total em Carteira</span>
          <span className="text-[#FFFFFF] py-0.5 rounded text-lg md:text-xl font-bold block mt-1">
            R$ {totalOutstandingOwed.toFixed(2)}
          </span>
        </div>
      </div>

      {/* Caixa de Pesquisa / Criar */}
      <div className="bg-[#111] border border-[#222] p-4 rounded-xl flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-[#A0A0A0]" />
          <input
            type="text"
            placeholder="Pesquisar cliente por nome, whatsapp..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-black border border-[#222] text-xs pl-9 pr-4 py-2.5 rounded-lg focus:outline-none focus:border-[#C0C0C0]"
          />
        </div>
        <button
          onClick={() => {
            setEditingClient(null);
            setName("");
            setWhatsapp("");
            setNotes("");
            setIsCriaOpen(true);
          }}
          className="px-4 py-2.5 bg-white text-black hover:opacity-90 font-semibold text-xs rounded-lg flex items-center justify-center gap-1.5 transition cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Novo Sócio/Cliente
        </button>
      </div>

      {/* Container de Grid para Portfólio dos Clientes */}
      <div className="space-y-4">
        {clientPortfolio.length > 0 ? (
          clientPortfolio.map(({ client, totalPurchases, totalSpent, totalOwed, unpaidDebts, maxOverdueDays }) => {
            return (
              <div
                key={client.id}
                className="bg-[#111111] border border-[#222222] hover:border-[#C0C0C0]/20 p-5 rounded-2xl space-y-4 transition-all duration-200"
              >
                {/* Header Info */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h4 className="font-sans font-bold text-white text-base tracking-wide flex items-center gap-2">
                      {client.name}
                      {totalOwed > 0 && (
                        <span className="px-2 py-0.5 text-[8px] uppercase font-bold text-red-400 bg-red-950/30 border border-red-500/20 rounded">
                          Fiado Ativo
                        </span>
                      )}
                      {maxOverdueDays > 7 && (
                        <span className="px-2 py-0.5 text-[8px] uppercase font-bold text-white bg-red-600 rounded">
                          Atraso &gt; 7 dias
                        </span>
                      )}
                    </h4>
                    
                    <div className="flex items-center gap-1.5 text-xs text-[#A0A0A0] mt-1">
                      <Phone className="h-3.5 w-3.5 text-[#C0C0C0]" />
                      <span>{client.whatsapp || "Nenhum WhatsApp cadastrado"}</span>
                    </div>
                  </div>

                  <div className="flex gap-2 items-center">
                    <button
                      onClick={() => handleStartEdit(client)}
                      className="p-2 bg-black border border-[#222] hover:border-[#A0A0A0] rounded-lg transition text-xs text-[#A0A0A0] hover:text-white cursor-pointer"
                      title="Editar Perfil"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    {confirmDeleteId === client.id ? (
                      <div className="flex items-center gap-1.5 bg-red-950/20 border border-red-500/20 p-1.5 rounded-lg">
                        <span className="text-[9px] uppercase font-bold text-red-400 font-mono pl-1 animate-pulse">Apagar?</span>
                        <button
                          onClick={async () => {
                            await onDeleteClient(client.id);
                            setConfirmDeleteId(null);
                          }}
                          className="px-2 py-1 text-[8px] uppercase font-bold text-white bg-red-600 rounded transition cursor-pointer"
                        >
                          Sim
                        </button>
                        <button
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1 text-[8px] uppercase font-bold text-zinc-400 bg-zinc-800 rounded transition cursor-pointer"
                        >
                          Não
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setConfirmDeleteId(client.id)}
                        className="p-2 bg-red-950/30 border border-transparent hover:border-red-500/30 text-red-400 rounded-lg transition text-xs cursor-pointer"
                        title="Excluir Perfil"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Observações Internas */}
                {client.notes && (
                  <p className="text-xs text-[#A0A0A0] bg-black/40 border border-[#222] px-3.5 py-2.5 rounded-lg italic">
                    Notas: {client.notes}
                  </p>
                )}

                {/* Métricas do cliente */}
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="bg-black/30 border border-[#222]/80 p-2.5 rounded-xl">
                    <span className="block text-[8px] uppercase font-mono text-[#606060]">Compras Totais</span>
                    <span className="block font-sans font-bold text-white text-sm mt-0.5">{totalPurchases} pods</span>
                  </div>
                  <div className="bg-black/30 border border-[#222]/80 p-2.5 rounded-xl">
                    <span className="block text-[8px] uppercase font-mono text-[#606060]">Tíquete Acumulado</span>
                    <span className="block font-sans font-semibold text-white text-sm mt-0.5">R$ {totalSpent.toFixed(2)}</span>
                  </div>
                  <div className="bg-black/30 border border-[#222]/80 p-2.5 rounded-xl">
                    <span className="block text-[8px] uppercase font-mono text-red-400">Total em Aberto</span>
                    <span className={`block font-sans font-bold text-sm mt-0.5 ${totalOwed > 0 ? "text-red-400" : "text-[#A0A0A0]"}`}>
                      R$ {totalOwed.toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* Lista de Faturas Fiado Pendentes */}
                {unpaidDebts.length > 0 && (
                  <div className="pt-3 border-t border-[#222222]/80 space-y-2">
                    <h5 className="text-[10px] uppercase font-bold text-red-400 tracking-wider">Lanctos à Receber</h5>
                    <div className="space-y-2 max-h-40 overflow-y-auto">
                      {unpaidDebts.map((d) => {
                        // Locate sale corresponding to active debt
                        const linkedSale = sales.find((s) => s.id === d.sale_id);
                        const linkedProd = linkedSale ? products.find((prod) => prod.id === linkedSale.product_id) : null;
                        const prodName = linkedProd ? `${linkedProd.brand} ${linkedProd.name}` : "Sabor de Vapor";

                        const isOverdue = new Date(d.due_date) < new Date();

                        return (
                          <div
                            key={d.id}
                            className="bg-black/60 border border-[#222] px-3.5 py-3 rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs"
                          >
                            <div className="space-y-0.5">
                              <span className="font-sans font-medium text-white">{prodName}</span>
                              <div className="flex gap-2 text-[10px]">
                                <span className={`font-mono ${isOverdue ? "text-red-400" : "text-[#A0A0A0]"}`}>
                                  {isOverdue ? "🔥 Vencido em " : "📅 Vence em "} 
                                  {new Date(d.due_date).toLocaleDateString("pt-BR")}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-white text-xs">R$ {d.amount.toFixed(2)}</span>
                              
                              <button
                                onClick={() => handleWhatsAppBilling(client.name, client.whatsapp, d.amount, d.due_date, prodName)}
                                className="p-1 px-2.5 bg-emerald-950/20 border border-emerald-500/30 hover:border-emerald-400 text-emerald-400 rounded-lg text-[10px] font-semibold flex items-center gap-1 cursor-pointer transition"
                                title="Enviar lembrete WhatsApp"
                              >
                                <MessageSquare className="h-3 w-3" />
                                Cobrar
                              </button>

                              {confirmPayId === d.id ? (
                                <div className="flex items-center gap-1 bg-[#1a2c1e] border border-emerald-500/15 p-1 rounded-lg">
                                  <span className="text-[8px] text-emerald-400 uppercase font-mono font-bold px-1 select-none">Pago?</span>
                                  <button
                                    onClick={async () => {
                                      await onUpdateDebt(d.id, { paid: true });
                                      setConfirmPayId(null);
                                    }}
                                    className="px-1.5 py-0.5 text-[8px] uppercase font-bold text-black bg-emerald-400 hover:bg-emerald-500 rounded cursor-pointer"
                                  >
                                    Sim
                                  </button>
                                  <button
                                    onClick={() => setConfirmPayId(null)}
                                    className="px-1.5 py-0.5 text-[8px] uppercase font-bold text-zinc-300 bg-zinc-800 hover:bg-zinc-700 rounded cursor-pointer"
                                  >
                                    Não
                                  </button>
                                </div>
                              ) : (
                                <button
                                  onClick={() => setConfirmPayId(d.id)}
                                  className="p-1 px-2.5 text-black bg-white hover:bg-slate-100 rounded-lg text-[10px] font-bold flex items-center gap-1 cursor-pointer transition duration-200"
                                  title="Marcar como Pago"
                                >
                                  <Check className="h-3 w-3" />
                                  Receber
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <div className="py-12 bg-[#111] border border-[#222] rounded-xl text-center text-xs text-[#606060] font-mono leading-relaxed">
            Nenhum cliente ou sócio localizado na busca atual.
          </div>
        )}
      </div>

      {/* 📥 DRAWER / MODAL CRIAR CLIENTE */}
      {isCriaOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-[#111] border border-[#222] rounded-2xl p-6 relative shadow-2xl fade-in">
            <h3 className="font-sans font-bold text-lg text-white mb-2 tracking-wide uppercase">
              {editingClient ? "Atualizar Sócio / Cliente" : "Adicionar Novo Perfil"}
            </h3>
            <p className="text-xs text-[#A0A0A0] mb-5">Configure dados para facilitação no momento de registrar o pagamento do vape.</p>

            {errorClient && (
              <div className="p-3 bg-red-950/20 border border-red-500/10 text-red-400 text-xs rounded-xl flex items-center gap-2 mb-4 animate-shake">
                <AlertCircle className="h-4 w-4 shrink-0 text-red-500" />
                <span>{errorClient}</span>
              </div>
            )}

            <form onSubmit={handleClientSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-[10px] uppercase font-mono text-[#A0A0A0]">Nome Completo</label>
                <input
                  type="text"
                  required
                  placeholder="Nome do comprador ou sócio..."
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-black border border-[#222] text-xs px-3 py-2 rounded-lg text-white focus:outline-none focus:border-[#C0C0C0]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-[10px] uppercase font-mono text-[#A0A0A0]">Celular WhatsApp (ex: 11988887777)</label>
                <input
                  type="text"
                  placeholder="DDD + Número sem tracinhos..."
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  className="w-full bg-black border border-[#222] text-xs px-3 py-2 rounded-lg text-white focus:outline-none focus:border-[#C0C0C0] font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-[10px] uppercase font-mono text-[#A0A0A0]">Notas / Observações</label>
                <textarea
                  rows={3}
                  placeholder="Ex: Paga sempre dia 10. Amigo do sócio."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full bg-black border border-[#222] text-xs px-3 py-2 rounded-lg text-white focus:outline-none focus:border-[#C0C0C0]"
                />
              </div>

              <div className="flex gap-2.5 pt-4">
                <button
                  type="button"
                  onClick={() => setIsCriaOpen(false)}
                  className="flex-1 px-4 py-2 bg-transparent text-white hover:bg-[#222] text-xs font-semibold rounded-lg border border-[#222] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 px-4 py-2 bg-white text-black hover:opacity-90 text-xs font-bold rounded-lg cursor-pointer"
                >
                  {saving ? "Registrando..." : editingClient ? "Salvar Alteraçoes" : "Cadastrar Cliente"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

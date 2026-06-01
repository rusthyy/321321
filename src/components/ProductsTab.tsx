import React, { useState, useMemo } from "react";
import { Product, StockEntry } from "../types";
import { Plus, Search, HelpCircle, Package, ArrowUpRight, SlidersHorizontal, AlertTriangle, RefreshCcw, LayoutGrid } from "lucide-react";

interface ProductsTabProps {
  products: Product[];
  stockEntries: StockEntry[];
  onAddProduct: (product: any) => Promise<any>;
  onUpdateProduct: (id: string, product: any) => Promise<any>;
  onDeleteProduct: (id: string) => Promise<boolean>;
  onAddStockEntry: (entry: any) => Promise<any>;
}

export default function ProductsTab({
  products,
  stockEntries,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  onAddStockEntry,
}: ProductsTabProps) {
  // Filter states
  const [search, setSearch] = useState("");
  const [selectedBrand, setSelectedBrand] = useState("TODAS");
  const [selectedStatus, setSelectedStatus] = useState("TODOS");
  const [sortBy, setSortBy] = useState("name_asc");

  // Drawer / Modals togglers
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isReporOpen, setIsReporOpen] = useState(false);

  // Error and local inline confirm states
  const [errorAdd, setErrorAdd] = useState<string | null>(null);
  const [errorRepor, setErrorRepor] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Form states - Add Product
  const [newName, setNewName] = useState("");
  const [newBrand, setNewBrand] = useState("Ignite");
  const [newFlavor, setNewFlavor] = useState("");
  const [newImageUrl, setNewImageUrl] = useState("");
  const [newCostPrice, setNewCostPrice] = useState("85.00");
  const [newSellPrice, setNewSellPrice] = useState("130.00");
  const [newStockQty, setNewStockQty] = useState("10");
  const [newMinStock, setNewMinStock] = useState("3");
  const [newSupplier, setNewSupplier] = useState("");

  // Sub-variety wholesale mode states
  const [addMode, setAddMode] = useState<"individual" | "lote">("individual");
  const [loteText, setLoteText] = useState("");

  const [savingProduct, setSavingProduct] = useState(false);

  // Parse bulk text in real-time
  const parsedLoteItems = useMemo(() => {
    if (addMode !== "lote") return [];
    const lines = loteText.split("\n");
    const items: { quantity: number; flavor: string }[] = [];
    lines.forEach((line) => {
      const trimmed = line.trim();
      if (!trimmed) return;

      // Matches formats: "3 grape ice", "3x grape ice", "3un grape ice", "3 un grape ice" etc.
      const startNumMatch = trimmed.match(/^(\d+)\s*(?:x|un|und|unidades)?\s*(.+)$/i);
      if (startNumMatch) {
        items.push({
          quantity: parseInt(startNumMatch[1], 10),
          flavor: startNumMatch[2].trim(),
        });
        return;
      }

      // Matches formats: "grape ice 5"
      const endNumMatch = trimmed.match(/^(.+?)\s+(\d+)$/i);
      if (endNumMatch) {
         items.push({
           quantity: parseInt(endNumMatch[2], 10),
           flavor: endNumMatch[1].trim(),
         });
         return;
      }

      // Matches plain text with no numbers, default to 1 unit
      items.push({
        quantity: 1,
        flavor: trimmed,
      });
    });
    return items;
  }, [loteText, addMode]);

  // Form states - Repor Estoque (Stock Entry)
  const [reporProductId, setReporProductId] = useState("");
  const [reporQuantity, setReporQuantity] = useState("5");
  const [reporCostPrice, setReporCostPrice] = useState("");
  const [reporSupplier, setReporSupplier] = useState("");
  const [savingRepor, setSavingRepor] = useState(false);

  // Form states - Edit Product
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editName, setEditName] = useState("");
  const [editBrand, setEditBrand] = useState("Ignite");
  const [editFlavor, setEditFlavor] = useState("");
  const [editImageUrl, setEditImageUrl] = useState("");
  const [editCostPrice, setEditCostPrice] = useState("");
  const [editSellPrice, setEditSellPrice] = useState("");
  const [editStockQty, setEditStockQty] = useState("");
  const [editSupplier, setEditSupplier] = useState("");
  const [errorEdit, setErrorEdit] = useState<string | null>(null);
  const [updatingProduct, setUpdatingProduct] = useState(false);

  const handleOpenEdit = (p: Product) => {
    setEditingProduct(p);
    setEditName(p.name);
    setEditBrand(p.brand || "Ignite");
    setEditFlavor(p.flavor);
    setEditImageUrl(p.image_url || "");
    setEditCostPrice(p.cost_price.toString());
    setEditSellPrice(p.sell_price.toString());
    setEditStockQty(p.stock_qty.toString());
    setEditSupplier(p.supplier || "");
    setErrorEdit(null);
    setIsEditOpen(true);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    setErrorEdit(null);

    if (!editName.trim() || !editFlavor.trim()) {
      setErrorEdit("Modelo e Sabor são obrigatórios.");
      return;
    }

    setUpdatingProduct(true);
    try {
      const payload = {
        name: editName.trim(),
        brand: editBrand,
        flavor: editFlavor.trim(),
        image_url: editImageUrl.trim(),
        cost_price: parseFloat(editCostPrice) || 0,
        sell_price: parseFloat(editSellPrice) || 0,
        stock_qty: parseInt(editStockQty) || 0,
        supplier: editSupplier.trim() || "Fornecedor Direto",
      };

      await onUpdateProduct(editingProduct.id, payload);
      setIsEditOpen(false);
      setEditingProduct(null);
    } catch (err: any) {
      setErrorEdit("Erro ao atualizar o pod: " + err.message);
    } finally {
      setUpdatingProduct(false);
    }
  };

  // Filter lists
  const availableBrands = useMemo(() => {
    const brandsSet = new Set<string>();
    products.forEach((p) => {
      if (p.brand) brandsSet.add(p.brand);
    });
    return ["TODAS", ...Array.from(brandsSet)];
  }, [products]);

  // Handle auto cost pre-fill for Repor Estoque
  const handleReporProductChange = (id: string) => {
    setReporProductId(id);
    const prod = products.find((p) => p.id === id);
    if (prod) {
      setReporCostPrice(prod.cost_price.toString());
      setReporSupplier(prod.supplier || "");
    }
  };

  // Submit Product form
  const handleProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorAdd(null);
    
    if (!newName.trim()) {
      setErrorAdd("Por favor, informe a Linha / Modelo do pod.");
      return;
    }

    if (addMode === "individual" && !newFlavor.trim()) {
      setErrorAdd("Por favor, informe a Essência / Sabor do pod.");
      return;
    }

    if (addMode === "lote" && parsedLoteItems.length === 0) {
      setErrorAdd("Por favor, informe ao menos uma essência/sabor e quantidade no campo de Lote.");
      return;
    }

    setSavingProduct(true);
    try {
      const fallbackImg = newImageUrl || `https://images.unsplash.com/photo-1555529669-e69e7aa0ba9a?auto=format&fit=crop&q=80&w=260`;
      const supplierName = newSupplier.trim() || "Fornecedor Direto";

      if (addMode === "individual") {
        const payload = {
          name: newName.trim(),
          brand: newBrand,
          flavor: newFlavor.trim(),
          image_url: fallbackImg,
          cost_price: parseFloat(newCostPrice) || 0,
          sell_price: parseFloat(newSellPrice) || 0,
          stock_qty: parseInt(newStockQty) || 0,
          min_stock: 3,
          supplier: supplierName,
          status: "disponivel",
        };

        await onAddProduct(payload);
      } else {
        // Bulk / Lote Mode: Add each parsed item
        for (const item of parsedLoteItems) {
          const payload = {
            name: newName.trim(),
            brand: newBrand,
            flavor: item.flavor,
            image_url: fallbackImg,
            cost_price: parseFloat(newCostPrice) || 0,
            sell_price: parseFloat(newSellPrice) || 0,
            stock_qty: item.quantity,
            min_stock: 3,
            supplier: supplierName,
            status: "disponivel",
          };
          await onAddProduct(payload);
        }
      }
      
      // Reset form fields
      setNewName("");
      setNewFlavor("");
      setLoteText("");
      setNewImageUrl("");
      setNewCostPrice("85.00");
      setNewSellPrice("130.00");
      setNewStockQty("10");
      setNewMinStock("3");
      setNewSupplier("");
      setAddMode("individual");
      setErrorAdd(null);
      setIsAddOpen(false);
    } catch (err: any) {
      setErrorAdd("Erro ao salvar produto: " + err.message);
    } finally {
      setSavingProduct(false);
    }
  };

  // Submit Restock form
  const handleRestockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorRepor(null);
    if (!reporProductId) {
      setErrorRepor("Por favor, selecione um produto para a reposição.");
      return;
    }

    const qty = parseInt(reporQuantity);
    if (isNaN(qty) || qty <= 0) {
      setErrorRepor("A quantidade de pods adquiridos deve ser maior que zero.");
      return;
    }

    setSavingRepor(true);
    try {
      const payload = {
        product_id: reporProductId,
        quantity: qty,
        cost_price: parseFloat(reporCostPrice) || 0,
        supplier: reporSupplier || "Distribuidor Oficial"
      };

      await onAddStockEntry(payload);
      setIsReporOpen(false);
      setReporProductId("");
      setReporQuantity("5");
      setReporCostPrice("");
      setReporSupplier("");
      setErrorRepor(null);
    } catch (err: any) {
      setErrorRepor("Erro ao salvar reposição de estoque: " + err.message);
    } finally {
      setSavingRepor(false);
    }
  };

  // Process filters
  const filteredProducts = useMemo(() => {
    let result = [...products];

    // Search query matched with Name, Brand, Flavor, or Supplier
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.flavor.toLowerCase().includes(q) ||
          p.supplier.toLowerCase().includes(q)
      );
    }

    // Brand filter
    if (selectedBrand !== "TODAS") {
      result = result.filter((p) => p.brand === selectedBrand);
    }

    // Status filter
    if (selectedStatus !== "TODOS") {
      result = result.filter((p) => p.status === selectedStatus);
    }

    // Ordering
    result.sort((a, b) => {
      if (sortBy === "name_asc") return a.name.localeCompare(b.name);
      if (sortBy === "name_desc") return b.name.localeCompare(a.name);
      if (sortBy === "price_asc") return a.sell_price - b.sell_price;
      if (sortBy === "price_desc") return b.sell_price - a.sell_price;
      if (sortBy === "stock_asc") return a.stock_qty - b.stock_qty;
      if (sortBy === "stock_desc") return b.stock_qty - a.stock_qty;
      return 0;
    });

    return result;
  }, [products, search, selectedBrand, selectedStatus, sortBy]);

  // Count metrics for filters
  const stats = useMemo(() => {
    let totalPods = 0;
    let criticos = 0;
    let esgotados = 0;

    products.forEach((p) => {
      totalPods += p.stock_qty;
      if (p.stock_qty === 0) esgotados++;
      else if (p.stock_qty <= p.min_stock) criticos++;
    });

    return { totalPods, criticos, esgotados };
  }, [products]);

  return (
    <div className="space-y-6 fade-in pb-16">
      {/* Cards de Métricas Rápidas */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-[#111] border border-[#222] px-4 py-3 rounded-xl flex flex-col justify-between">
          <span className="text-[10px] text-[#A0A0A0] uppercase tracking-wider font-medium">Modelos Totais</span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="font-sans font-bold text-lg md:text-xl text-white">{products.length}</span>
            <span className="text-[9px] text-[#A0A0A0] font-mono">{stats.totalPods} un</span>
          </div>
        </div>
        <div className="bg-[#111] border border-[#222] px-4 py-3 rounded-xl flex flex-col justify-between">
          <span className="text-[10px] text-[#A0A0A0] uppercase tracking-wider font-medium">Estoque Baixo</span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="font-sans font-bold text-lg md:text-xl text-amber-500">{stats.criticos}</span>
            {stats.criticos > 0 && <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse"></span>}
          </div>
        </div>
        <div className="bg-[#111] border border-[#222] px-4 py-3 rounded-xl flex flex-col justify-between">
          <span className="text-[10px] text-[#A0A0A0] uppercase tracking-wider font-medium">Vazio / Esgotado</span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="font-sans font-bold text-lg md:text-xl text-red-500">{stats.esgotados}</span>
            {stats.esgotados > 0 && <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse"></span>}
          </div>
        </div>
      </div>

      {/* Barra de Filtros e Botoes de Acao */}
      <div className="bg-[#111] border border-[#222] p-4 rounded-xl space-y-3.5">
        <div className="flex flex-col md:flex-row gap-3">
          {/* Caixa de Texto Busca */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 h-4 w-4 text-[#A0A0A0]" />
            <input
              type="text"
              placeholder="Pesquisar produto, marca, sabor..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-black border border-[#222] placeholder-[#606060] text-sm text-white pl-9 pr-4 py-2.5 rounded-lg focus:outline-none focus:border-[#C0C0C0] font-sans"
            />
          </div>

          {/* Botões de Ações Rápidas */}
          <div className="flex gap-2">
            <button
              onClick={() => setIsReporOpen(true)}
              className="flex-1 md:flex-initial flex items-center justify-center gap-1.5 px-4 py-2.5 bg-black border border-[#C0C0C0] text-white hover:bg-[#111] text-xs font-medium rounded-lg transition duration-200 cursor-pointer text-center"
            >
              <RefreshCcw className="h-3.5 w-3.5 text-[#C0C0C0]" />
              Repor Estoque
            </button>
            <button
              onClick={() => setIsAddOpen(true)}
              className="flex-1 md:flex-initial flex items-center justify-center gap-1.5 px-4 py-2.5 bg-white text-black hover:opacity-90 text-xs font-semibold rounded-lg transition duration-200 cursor-pointer text-center"
            >
              <Plus className="h-3.5 w-3.5" />
              Novo Pod
            </button>
          </div>
        </div>

        {/* Filtros Secundários */}
        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#222]/80">
          <div>
            <label className="block text-[9px] uppercase tracking-wider text-[#A0A0A0] mb-1 font-mono">Marca</label>
            <select
              value={selectedBrand}
              onChange={(e) => setSelectedBrand(e.target.value)}
              className="w-full bg-black border border-[#222] text-white text-xs px-2 py-1.5 rounded focus:outline-none focus:border-[#C0C0C0] font-sans"
            >
              {availableBrands.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[9px] uppercase tracking-wider text-[#A0A0A0] mb-1 font-mono">Status</label>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full bg-black border border-[#222] text-white text-xs px-2 py-1.5 rounded focus:outline-none focus:border-[#C0C0C0] font-sans"
            >
              <option value="TODOS">TODOS</option>
              <option value="disponivel">Disponível</option>
              <option value="em falta">Estoque Baixo</option>
              <option value="esgotado">Esgotado</option>
            </select>
          </div>

          <div>
            <label className="block text-[9px] uppercase tracking-wider text-[#A0A0A0] mb-1 font-mono">Ordem</label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full bg-black border border-[#222] text-white text-xs px-2 py-1.5 rounded focus:outline-none focus:border-[#C0C0C0] font-sans"
            >
              <option value="name_asc">Nome (A - Z)</option>
              <option value="name_desc">Nome (Z - A)</option>
              <option value="price_asc">Preço: Menor</option>
              <option value="price_desc">Preço: Maior</option>
              <option value="stock_asc">Estoque: Menor</option>
              <option value="stock_desc">Estoque: Maior</option>
            </select>
          </div>
        </div>
      </div>

      {/* Grid de Cards de Produtos */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredProducts.length > 0 ? (
          filteredProducts.map((p) => {
            const lucroVal = p.sell_price - p.cost_price;
            const sits = p.stock_qty;
            const crit = p.min_stock;

            return (
              <div
                key={p.id}
                className="bg-[#111111] border border-[#222222] hover:border-[#C0C0C0]/30 shadow-md hover:shadow-black hover:-translate-y-1 transition-all duration-300 rounded-2xl relative overflow-hidden flex flex-col justify-between"
              >
                {/* Imagem do Pod ou Cor Abstrata Minimalista de Fundo */}
                <div className="h-36 bg-gradient-to-br from-black to-[#222222] relative group flex items-center justify-center p-4">
                  {p.image_url ? (
                    <img
                      src={p.image_url}
                      alt={p.name}
                      referrerPolicy="no-referrer"
                      className="h-full max-w-full object-contain filter drop-shadow-[0_4px_10px_rgba(255,255,255,0.15)] group-hover:scale-105 transition duration-300"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-center space-y-1 text-[#606060]">
                      <Package className="h-10 w-10 text-[#444]" />
                      <span className="text-[10px] font-mono">PLATA ORIGINAL</span>
                    </div>
                  )}

                  {/* Badge de Status no card */}
                  <div className="absolute top-3 right-3 flex flex-col gap-1.5 items-end">
                    {sits === 0 ? (
                      <span className="px-2.5 py-1 text-[9px] uppercase font-bold text-white bg-black border border-red-800 rounded-full">
                        Esgotado
                      </span>
                    ) : sits <= crit ? (
                      <span className="px-2.5 py-1 text-[9px] uppercase font-bold text-amber-500 bg-black border border-amber-500/30 rounded-full">
                        Em Falta
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 text-[9px] uppercase font-medium text-black bg-[#C0C0C0] border border-[#FFFFFF] rounded-full">
                        Disponível
                      </span>
                    )}
                  </div>
                </div>

                {/* Info Text */}
                <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    {/* Brand and Model label */}
                    <div className="flex items-center gap-1.5 text-[10px] uppercase font-mono tracking-widest text-[#A0A0A0]">
                      <span>{p.brand}</span>
                    </div>
                    
                    {/* Flavor & Name */}
                    <h4 className="font-sans font-bold text-white text-base tracking-wide mt-1 truncate">
                      {p.name}
                    </h4>
                    <p className="text-xs text-[#A0A0A0] font-sans truncate mt-0.5">
                      Sabor: <strong className="text-white font-medium">{p.flavor}</strong>
                    </p>
                  </div>

                  {/* Detalhes Financeiros */}
                  <div className="bg-black/50 border border-[#222]/80 p-2.5 rounded-lg grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-[9px] uppercase text-[#606060] block font-mono">Preço Compra</span>
                      <span className="font-sans font-medium text-white block">R$ {p.cost_price.toFixed(2)}</span>
                    </div>
                    <div>
                      <span className="text-[9px] uppercase text-[#606060] block font-mono">Margem Venda</span>
                      <span className="font-sans font-semibold text-[#C0C0C0] block" title={`Lucro de R$${lucroVal.toFixed(2)}`}>
                        R$ {p.sell_price.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  {/* Informações Finais de Estoque */}
                  <div className="flex items-center justify-between pt-1.5 border-t border-[#222222]/80">
                    <div className="flex flex-col">
                      <span className="text-[9px] text-[#A0A0A0] uppercase font-mono">Estoque</span>
                      <span className={`font-mono text-xs font-semibold ${sits === 0 ? 'text-red-500 font-bold' : sits <= crit ? 'text-amber-500' : 'text-white'}`}>
                        {sits} {sits === 1 ? 'unidade' : 'unidades'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                       {confirmDeleteId === p.id ? (
                        <div className="flex items-center gap-1.5 animate-pulse bg-red-950/15 border border-red-900/30 p-1 rounded-lg">
                          <span className="text-[8px] text-red-400 uppercase font-mono font-bold pl-1">Confirma?</span>
                          <button
                            onClick={async () => {
                              await onDeleteProduct(p.id);
                              setConfirmDeleteId(null);
                            }}
                            className="text-[8px] uppercase font-bold text-white bg-red-600 hover:bg-red-700 px-2 py-1 rounded transition cursor-pointer"
                          >
                            Sim
                          </button>
                          <button
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-[8px] uppercase font-bold text-zinc-400 bg-zinc-800 hover:bg-zinc-700 px-2 py-1 rounded transition cursor-pointer"
                          >
                            Não
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => handleOpenEdit(p)}
                            className="text-[10px] text-zinc-300 hover:text-white px-2.5 py-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 rounded-lg cursor-pointer transition select-none font-semibold uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-white/10"
                            title="Editar pod e preço"
                          >
                            Editar
                          </button>
                          <button
                            onClick={() => setConfirmDeleteId(p.id)}
                            className="text-[10px] text-red-450 hover:text-red-300 px-2.5 py-1.5 bg-red-950/20 hover:bg-red-950/45 border border-red-950/15 hover:border-red-500/35 rounded-lg cursor-pointer transition select-none font-semibold uppercase tracking-wider focus:outline-none"
                            title="Apagar Produto"
                          >
                            Excluir
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="col-span-full py-12 text-center bg-[#111] border border-[#222] rounded-2xl flex flex-col items-center justify-center space-y-2">
            <LayoutGrid className="h-10 w-10 text-[#444] animate-pulse" />
            <p className="text-sm text-[#A0A0A0] font-sans">Nenhum pod descartável atende aos filtros atuais.</p>
            <p className="text-xs text-[#606060] font-mono">Experimente trocar as buscas por termos menores.</p>
          </div>
        )}
      </div>

      {/* 📥 MODAL CADASTRO PRODUTO */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md bg-[#111] border border-[#222] rounded-2xl p-6 relative shadow-2xl fade-in max-h-[90vh] overflow-y-auto">
            <h3 className="font-sans font-bold text-lg text-white mb-2 tracking-wide uppercase">Cadastrar Novo Vape</h3>
            <p className="text-xs text-[#A0A0A0] mb-4">Adicione opções completas de sabor, margem de venda e alertas.</p>

            {/* Seletor de Tipo / Modo de Entrada */}
            <div className="grid grid-cols-2 gap-2 bg-black border border-[#212121] p-1 rounded-xl mb-4 text-xs font-medium">
              <button
                type="button"
                onClick={() => setAddMode("individual")}
                className={`py-1.5 rounded-lg text-center cursor-pointer transition duration-300 ${addMode === "individual" ? "bg-white text-black font-semibold shadow-sm" : "text-[#A0A0A0] hover:text-white"}`}
              >
                Unidade Única
              </button>
              <button
                type="button"
                onClick={() => setAddMode("lote")}
                className={`py-1.5 rounded-lg text-center cursor-pointer transition duration-300 ${addMode === "lote" ? "bg-white text-black font-semibold shadow-sm" : "text-[#A0A0A0] hover:text-white"}`}
              >
                Vários (Lote Atacado)
              </button>
            </div>

            {errorAdd && (
              <div className="p-3 bg-red-950/20 border border-red-500/20 text-red-400 text-xs rounded-xl flex items-center gap-2 mb-4 animate-shake">
                <AlertTriangle className="h-4 w-4 shrink-0 text-red-500" />
                <span>{errorAdd}</span>
              </div>
            )}

            <form onSubmit={handleProductSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] uppercase font-mono text-[#A0A0A0] mb-1">Marca</label>
                  <select
                    value={newBrand}
                    onChange={(e) => setNewBrand(e.target.value)}
                    className="w-full bg-black border border-[#222] text-white text-xs px-3 py-2.5 rounded-lg focus:outline-none focus:border-[#C0C0C0]"
                  >
                    <option value="Ignite">Ignite</option>
                    <option value="Elf Bar">Elf Bar</option>
                    <option value="Lost Mary">Lost Mary</option>
                    <option value="Oxbar">Oxbar</option>
                    <option value="Nikbar">Nikbar</option>
                    <option value="Waka">Waka</option>
                    <option value="Outra">Outra Marca</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-mono text-[#A0A0A0] mb-1">Fornecedor Principal</label>
                  <input
                    type="text"
                    required
                    placeholder="Distribuidor..."
                    value={newSupplier}
                    onChange={(e) => setNewSupplier(e.target.value)}
                    className="w-full bg-black border border-[#222] text-white text-xs px-3 py-2.5 rounded-lg focus:outline-none focus:border-[#C0C0C0]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] uppercase font-mono text-[#A0A0A0] mb-1">Modelo / Linha (Ex: V250 ou BM5000)</label>
                <input
                  type="text"
                  required
                  placeholder="Modelo do pod (V15, V50, G8000...)"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full bg-black border border-[#222] text-white text-xs px-3 py-2.5 rounded-lg focus:outline-none focus:border-[#C0C0C0]"
                />
              </div>

              {addMode === "individual" ? (
                /* Individual Flavor input and stock qty combo */
                <>
                  <div>
                    <label className="block text-[10px] uppercase font-mono text-[#A0A0A0] mb-1">Essência / Sabor</label>
                    <input
                      type="text"
                      required={addMode === "individual"}
                      placeholder="Ex: Watermelon Ice, Blue Cotton Candy..."
                      value={newFlavor}
                      onChange={(e) => setNewFlavor(e.target.value)}
                      className="w-full bg-black border border-[#222] text-white text-xs px-3 py-2.5 rounded-lg focus:outline-none focus:border-[#C0C0C0]"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-mono text-[#A0A0A0] mb-1">Qtd Inicial</label>
                    <input
                      type="number"
                      required={addMode === "individual"}
                      value={newStockQty}
                      onChange={(e) => setNewStockQty(e.target.value)}
                      className="w-full bg-black border border-[#222] text-white text-xs px-3 py-2.5 rounded-lg focus:outline-none focus:border-[#C0C0C0] font-mono"
                    />
                  </div>
                </>
              ) : (
                /* Bulk Wholesale Sabor / Lote Multi Input */
                <>
                  <div>
                    <label className="block text-[10px] uppercase font-mono text-[#A0A0A0] mb-1.5 flex justify-between">
                      <span>Lista de Sabores e Quantidades</span>
                      <span className="text-[#606060] font-sans font-normal text-[9px] lowercase">Separado por quebra de linha</span>
                    </label>
                    <textarea
                      rows={5}
                      required={addMode === "lote"}
                      value={loteText}
                      onChange={(e) => setLoteText(e.target.value)}
                      placeholder="Exemplo para copiar e colar:&#10;3 Grape Ice&#10;4 Watermelon&#10;2 Strawberry Mango"
                      className="w-full bg-black border border-[#222] text-white text-xs px-3 py-2 rounded-lg focus:outline-none focus:border-[#C0C0C0] font-mono leading-relaxed"
                    />
                  </div>

                  {parsedLoteItems.length > 0 && (
                    <div className="p-3 bg-zinc-950 border border-[#222] rounded-xl space-y-1 w-full max-h-36 overflow-y-auto">
                      <span className="text-[9px] uppercase font-mono text-[#808080] block tracking-wider">
                        Produtos Detectados ({parsedLoteItems.reduce((acc, c) => acc + c.quantity, 0)} pods totais):
                      </span>
                      <div className="space-y-1 pt-1 border-t border-[#1a1a1a]">
                        {parsedLoteItems.map((item, idx) => (
                          <div key={idx} className="flex justify-between items-center text-[10px] font-mono">
                            <span className="text-white text-left truncate max-w-[200px]">
                              {newBrand} {newName || "Vape"} - <strong className="text-white font-medium">{item.flavor || "?"}</strong>
                            </span>
                            <span className="text-emerald-400 font-bold shrink-0">{item.quantity} un</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] uppercase font-mono text-[#A0A0A0] mb-1">Preço Custo Atacado unitário (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={newCostPrice}
                    onChange={(e) => setNewCostPrice(e.target.value)}
                    className="w-full bg-black border border-[#222] text-white text-xs px-3 py-2.5 rounded-lg focus:outline-none focus:border-[#C0C0C0] font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-mono text-[#A0A0A0] mb-1">Preço Venda unitário (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={newSellPrice}
                    onChange={(e) => setNewSellPrice(e.target.value)}
                    className="w-full bg-black border border-[#222] text-white text-xs px-3 py-2.5 rounded-lg focus:outline-none focus:border-[#C0C0C0] font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] uppercase font-mono text-[#A0A0A0] mb-1">Link da Imagem (Opcional)</label>
                <input
                  type="text"
                  placeholder="URL png/jpg para carregar a logo do pod..."
                  value={newImageUrl}
                  onChange={(e) => setNewImageUrl(e.target.value)}
                  className="w-full bg-black border border-[#222] text-white text-xs px-3 py-2 rounded-lg focus:outline-none focus:border-[#C0C0C0]"
                />
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="flex-1 px-4 py-2 bg-transparent text-white hover:bg-[#222] text-xs font-semibold rounded-lg border border-[#222] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingProduct || (addMode === "lote" && parsedLoteItems.length === 0)}
                  className="flex-1 px-4 py-2 bg-white text-black hover:opacity-90 text-xs font-semibold rounded-lg cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed transition duration-300"
                >
                  {savingProduct ? "Salvando..." : addMode === "lote" ? `Criar ${parsedLoteItems.length} Sabores` : "Criar Produto"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 📥 MODAL REPOSIÇÃO (RESTOCK) */}
      {isReporOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-[#111] border border-[#222] rounded-2xl p-6 relative shadow-2xl fade-in max-h-[90vh] overflow-y-auto">
            <h3 className="font-sans font-bold text-lg text-white mb-2 tracking-wide uppercase flex items-center gap-2">
              <RefreshCcw className="h-4 w-4 text-[#C0C0C0]" />
              Repor Estoque Atacado
            </h3>
            <p className="text-xs text-[#A0A0A0] mb-5">Adicione pods e registre novos lotes recebidos dos fornecedores.</p>

            {errorRepor && (
              <div className="p-3 bg-red-950/20 border border-red-500/20 text-red-400 text-xs rounded-xl flex items-center gap-2 mb-4 animate-shake">
                <AlertTriangle className="h-4 w-4 shrink-0 text-red-500" />
                <span>{errorRepor}</span>
              </div>
            )}

            <form onSubmit={handleRestockSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] uppercase font-mono text-[#A0A0A0] mb-1">Selecione o Pod</label>
                <select
                  required
                  value={reporProductId}
                  onChange={(e) => handleReporProductChange(e.target.value)}
                  className="w-full bg-black border border-[#222] text-white text-xs px-3 py-2.5 rounded-lg focus:outline-none focus:border-[#C0C0C0]"
                >
                  <option value="">Selecione o produto...</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.brand} {p.name} ({p.flavor}) — {p.stock_qty} un em estoque
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] uppercase font-mono text-[#A0A0A0] mb-1">Quantidade Adquirida</label>
                <input
                  type="number"
                  required
                  placeholder="Quantidade comprado em unidades"
                  value={reporQuantity}
                  onChange={(e) => setNewStockQty(e.target.value)} // Reuses new stock helper or handles inline
                  onInput={(e: any) => setReporQuantity(e.target.value)}
                  className="w-full bg-black border border-[#222] text-white text-xs px-3 py-2 rounded-lg focus:outline-none focus:border-[#C0C0C0] font-mono"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase font-mono text-[#A0A0A0] mb-1">Valor Unitário Compra Atacado (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="Preço de custo unitário..."
                  value={reporCostPrice}
                  onChange={(e) => setReporCostPrice(e.target.value)}
                  className="w-full bg-black border border-[#222] text-white text-xs px-3 py-2 rounded-lg focus:outline-none focus:border-[#C0C0C0] font-mono"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase font-mono text-[#A0A0A0] mb-1">Fornecedor deste Lote</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Paraguay Imports, Vape SP..."
                  value={reporSupplier}
                  onChange={(e) => setReporSupplier(e.target.value)}
                  className="w-full bg-black border border-[#222] text-white text-xs px-3 py-2 rounded-lg focus:outline-none focus:border-[#C0C0C0]"
                />
              </div>

              <div className="flex gap-2.5 pt-4">
                <button
                  type="button"
                  onClick={() => setIsReporOpen(false)}
                  className="flex-1 px-4 py-2 bg-transparent text-white hover:bg-[#222] text-xs font-semibold rounded-lg border border-[#222] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingRepor}
                  className="flex-1 px-4 py-2 bg-white text-black hover:opacity-90 text-xs font-semibold rounded-lg cursor-pointer disabled:opacity-50"
                >
                  {savingRepor ? "Registrando..." : "Registrar Compra"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 📥 MODAL EDITAR PRODUTO */}
      {isEditOpen && editingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
          <div className="w-full max-w-md bg-[#111] border border-[#222] rounded-2xl p-6 relative shadow-2xl fade-in max-h-[90vh] overflow-y-auto">
            <h3 className="font-sans font-bold text-lg text-white mb-2 tracking-wide uppercase">Editar Pod / Valores</h3>
            <p className="text-xs text-[#A0A0A0] mb-5">Atualize as informações, preços de custo/venda e estoque.</p>

            {errorEdit && (
              <div className="p-3 bg-red-950/20 border border-red-500/20 text-red-400 text-xs rounded-xl flex items-center gap-2 mb-4 animate-shake">
                <AlertTriangle className="h-4 w-4 shrink-0 text-red-500" />
                <span>{errorEdit}</span>
              </div>
            )}

            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] uppercase font-mono text-[#A0A0A0] mb-1">Marca</label>
                  <select
                    value={editBrand}
                    onChange={(e) => setEditBrand(e.target.value)}
                    className="w-full bg-black border border-[#222] text-white text-xs px-3 py-2.5 rounded-lg focus:outline-none focus:border-[#C0C0C0]"
                  >
                    <option value="Ignite">Ignite</option>
                    <option value="Elf Bar">Elf Bar</option>
                    <option value="Lost Mary">Lost Mary</option>
                    <option value="Oxbar">Oxbar</option>
                    <option value="Nikbar">Nikbar</option>
                    <option value="Waka">Waka</option>
                    <option value="Outra">Outra Marca</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-mono text-[#A0A0A0] mb-1">Fornecedor Principal</label>
                  <input
                    type="text"
                    required
                    value={editSupplier}
                    onChange={(e) => setEditSupplier(e.target.value)}
                    className="w-full bg-black border border-[#222] text-white text-xs px-3 py-2.5 rounded-lg focus:outline-none focus:border-[#C0C0C0]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] uppercase font-mono text-[#A0A0A0] mb-1">Modelo / Linha (Ex: V15 ou G8000)</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full bg-black border border-[#222] text-white text-xs px-3 py-2.5 rounded-lg focus:outline-none focus:border-[#C0C0C0]"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase font-mono text-[#A0A0A0] mb-1">Essência / Sabor</label>
                <input
                  type="text"
                  required
                  value={editFlavor}
                  onChange={(e) => setEditFlavor(e.target.value)}
                  className="w-full bg-black border border-[#222] text-white text-xs px-3 py-2.5 rounded-lg focus:outline-none focus:border-[#C0C0C0]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] uppercase font-mono text-[#A0A0A0] mb-1">Qtd Atual em Estoque</label>
                  <input
                    type="number"
                    required
                    value={editStockQty}
                    onChange={(e) => setEditStockQty(e.target.value)}
                    className="w-full bg-black border border-[#222] text-white text-xs px-3 py-2.5 rounded-lg focus:outline-none focus:border-[#C0C0C0] font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-mono text-[#A0A0A0] mb-1 text-zinc-500">Mínimo de Alerta (Opcional)</label>
                  <div className="w-full bg-[#161616] border border-[#222] text-zinc-500 text-xs px-3 py-2.5 rounded-lg font-mono">
                    Automático (3 un)
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] uppercase font-mono text-[#A0A0A0] mb-1">Preço Custo Atacado (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={editCostPrice}
                    onChange={(e) => setEditCostPrice(e.target.value)}
                    className="w-full bg-black border border-[#222] text-white text-xs px-3 py-2.5 rounded-lg focus:outline-none focus:border-[#C0C0C0] font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-mono text-[#A0A0A0] mb-1">Preço Venda (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={editSellPrice}
                    onChange={(e) => setEditSellPrice(e.target.value)}
                    className="w-full bg-black border border-[#222] text-white text-xs px-3 py-2.5 rounded-lg focus:outline-none focus:border-[#C0C0C0] font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] uppercase font-mono text-[#A0A0A0] mb-1">Link de Imagem (Opcional)</label>
                <input
                  type="text"
                  placeholder="Se houver imagem específica..."
                  value={editImageUrl}
                  onChange={(e) => setEditImageUrl(e.target.value)}
                  className="w-full bg-black border border-[#222] text-white text-xs px-3 py-2.5 rounded-lg focus:outline-none focus:border-[#C0C0C0]"
                />
              </div>

              <div className="flex gap-2.5 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setIsEditOpen(false);
                    setEditingProduct(null);
                  }}
                  className="flex-1 px-4 py-2.5 bg-transparent text-white hover:bg-[#222] text-xs font-semibold rounded-lg border border-[#222] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={updatingProduct}
                  className="flex-1 px-4 py-2.5 bg-white text-black hover:opacity-90 text-xs font-semibold rounded-lg cursor-pointer disabled:opacity-50 transition duration-300"
                >
                  {updatingProduct ? "Salvando..." : "Salvar Alterações"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

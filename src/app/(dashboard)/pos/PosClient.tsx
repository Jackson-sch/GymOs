"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Banknote,
  Loader2,
  Minus,
  Package,
  Plus,
  Receipt,
  Search,
  ShoppingBag,
  ShoppingCart,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EmptyState, NumberTicker, PageHeader, Section, StatCard } from "@/components/app";
import {
  adjustStockAction,
  createPosSaleAction,
  createProductAction,
} from "@/lib/actions/pos-actions";
import { computePosCartTotals } from "@/lib/pos-utils";
import { formatCurrency, formatDate } from "@/lib/formats";
import { cn } from "@/lib/utils";

interface CartLine {
  productId: string;
  name: string;
  unitPrice: number;
  maxStock: number;
  quantity: number;
}

interface PosClientProps {
  initialProducts: any[];
  initialSales: any[];
  members: any[];
  kpis: {
    productCount: number;
    lowStockCount: number;
    todaySalesCount: number;
    todayTotal: number;
  };
}

export function PosClient({
  initialProducts,
  initialSales,
  members,
  kpis,
}: PosClientProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [method, setMethod] = useState("CASH");
  const [memberId, setMemberId] = useState("none");
  const [reference, setReference] = useState("");
  const [checkingOut, setCheckingOut] = useState(false);

  // Create Product Modal
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);
  const [prodName, setProdName] = useState("");
  const [prodCategory, setProdCategory] = useState("SUPPLEMENTS");
  const [prodSku, setProdSku] = useState("");
  const [prodPrice, setProdPrice] = useState("");
  const [prodStock, setProdStock] = useState("10");
  const [prodMinStock, setProdMinStock] = useState("5");

  // Stock Adjust Modal
  const [adjustTarget, setAdjustTarget] = useState<any | null>(null);
  const [adjustType, setAdjustType] = useState<"IN" | "OUT" | "ADJUSTMENT">("IN");
  const [adjustQty, setAdjustQty] = useState("5");
  const [adjustReason, setAdjustReason] = useState("");
  const [adjusting, setAdjusting] = useState(false);

  const categories = useMemo(
    () =>
      Array.from(
        new Set(
          initialProducts
            .map((p) => String(p.category || "GENERAL").toUpperCase())
            .filter(Boolean)
        )
      ),
    [initialProducts]
  );

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialProducts.filter((p) => {
      const cat = String(p.category || "GENERAL").toUpperCase();
      if (selectedCategory !== "ALL" && cat !== selectedCategory) return false;
      if (!q) return true;
      return (
        (p.name || "").toLowerCase().includes(q) ||
        (p.category || "").toLowerCase().includes(q) ||
        (p.sku || "").toLowerCase().includes(q)
      );
    });
  }, [initialProducts, search, selectedCategory]);

  const cartSummary = useMemo(
    () =>
      computePosCartTotals(
        cart.map((c) => ({ unitPrice: c.unitPrice, quantity: c.quantity }))
      ),
    [cart]
  );

  const addToCart = (product: any) => {
    if (product.stock <= 0) {
      toast.warning("Producto sin stock disponible");
      return;
    }

    setCart((prev) => {
      const existing = prev.find((c) => c.productId === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) {
          toast.warning(`Stock máximo alcanzado (${product.stock})`);
          return prev;
        }
        return prev.map((c) =>
          c.productId === product.id ? { ...c, quantity: c.quantity + 1 } : c
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          unitPrice: Number(product.price),
          maxStock: product.stock,
          quantity: 1,
        },
      ];
    });
  };

  const updateCartQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => {
          if (c.productId !== productId) return c;
          const next = c.quantity + delta;
          if (next <= 0) return null;
          if (next > c.maxStock) {
            toast.warning(`Stock máximo: ${c.maxStock}`);
            return c;
          }
          return { ...c, quantity: next };
        })
        .filter((x): x is CartLine => x !== null)
    );
  };

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    setCheckingOut(true);
    try {
      const res = await createPosSaleAction({
        items: cart.map((c) => ({ productId: c.productId, quantity: c.quantity })),
        method,
        memberId: memberId !== "none" ? memberId : undefined,
        reference: reference.trim() || undefined,
      });

      if (res.success) {
        toast.success(`Venta registrada (${res.data?.receiptNumber || "POS"})`);
        setCart([]);
        setReference("");
        setMemberId("none");
        router.refresh();
      } else {
        toast.error(res.error || "No se pudo completar la venta");
      }
    } finally {
      setCheckingOut(false);
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProduct(true);
    try {
      const res = await createProductAction({
        name: prodName,
        category: prodCategory,
        sku: prodSku || undefined,
        price: prodPrice,
        stock: prodStock,
        minStock: prodMinStock,
      });
      if (res.success) {
        toast.success("Producto registrado en catálogo");
        setProductModalOpen(false);
        setProdName("");
        setProdSku("");
        setProdPrice("");
        router.refresh();
      } else {
        toast.error(res.error || "No se pudo crear el producto");
      }
    } finally {
      setSavingProduct(false);
    }
  };

  const handleAdjustStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustTarget) return;
    setAdjusting(true);
    try {
      const res = await adjustStockAction({
        productId: adjustTarget.id,
        type: adjustType,
        quantity: adjustQty,
        reason: adjustReason,
      });
      if (res.success) {
        toast.success("Inventario actualizado");
        setAdjustTarget(null);
        setAdjustReason("");
        router.refresh();
      } else {
        toast.error(res.error || "Error al actualizar stock");
      }
    } finally {
      setAdjusting(false);
    }
  };

  return (
    <div className="space-y-6 w-full">
      <PageHeader
        eyebrow="Punto de Venta"
        title="Punto de Venta (POS) & Stock"
        description="Venta de suplementos, bebidas y accesorios integrada al cierre de caja"
        actions={
          <Button onClick={() => setProductModalOpen(true)} size="sm" className="gap-1.5">
            <Plus className="size-4" />
            Nuevo producto
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 stagger">
        <StatCard
          label="Productos activos"
          value={<NumberTicker value={kpis.productCount} />}
          icon={Package}
        />
        <StatCard
          label="Stock bajo"
          value={<NumberTicker value={kpis.lowStockCount} />}
          icon={AlertTriangle}
          deltaTone={kpis.lowStockCount > 0 ? "warning" : "success"}
          hint="Por debajo del mínimo"
        />
        <StatCard
          label="Ventas hoy"
          value={<NumberTicker value={kpis.todaySalesCount} />}
          icon={Receipt}
          deltaTone="info"
        />
        <StatCard
          label="Recaudación POS hoy"
          value={
            <NumberTicker
              value={kpis.todayTotal}
              decimals={2}
              format={formatCurrency}
            />
          }
          icon={Banknote}
          deltaTone="success"
        />
      </div>

      <Tabs defaultValue="pos" className="space-y-5">
        <TabsList className="bg-surface-2 border border-border p-1 rounded-xl">
          <TabsTrigger value="pos" className="rounded-lg text-xs font-medium gap-1.5">
            <ShoppingCart className="size-3.5" />
            Punto de Venta
          </TabsTrigger>
          <TabsTrigger value="stock" className="rounded-lg text-xs font-medium gap-1.5">
            <Package className="size-3.5" />
            Stock & Ventas Recientes
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pos" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <Section
              title="Catálogo disponible"
              description="Haz clic en un producto para agregarlo al carrito"
              icon={ShoppingBag}
              className="lg:col-span-7"
              action={
                <div className="relative w-56">
                  <Search className="size-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Buscar producto..."
                    className="pl-8 h-8 text-xs"
                  />
                </div>
              }
            >
              {categories.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 mb-4">
                  <button
                    type="button"
                    onClick={() => setSelectedCategory("ALL")}
                    className={cn(
                      "px-3 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer",
                      selectedCategory === "ALL"
                        ? "bg-primary text-primary-foreground border-primary shadow-glow"
                        : "bg-surface-2 border-border text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Todos
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={cn(
                        "px-3 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer",
                        selectedCategory === cat
                          ? "bg-primary text-primary-foreground border-primary shadow-glow"
                          : "bg-surface-2 border-border text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              )}

              {filteredProducts.length === 0 ? (
                <EmptyState
                  icon={ShoppingBag}
                  title="Sin productos en catálogo"
                  description="Crea productos con 'Nuevo producto' para empezar a vender en recepción."
                />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 stagger">
                  {filteredProducts.map((product) => {
                    const low = product.stock <= product.minStock;
                    const out = product.stock <= 0;
                    const inCartQty =
                      cart.find((c) => c.productId === product.id)?.quantity || 0;
                    return (
                      <button
                        key={product.id}
                        type="button"
                        disabled={out}
                        onClick={() => addToCart(product)}
                        className={cn(
                          "relative text-left rounded-xl border p-4 transition-all duration-200 space-y-2.5",
                          out
                            ? "border-border bg-surface/40 opacity-60 cursor-not-allowed"
                            : inCartQty > 0
                              ? "border-primary/60 bg-primary/5 ring-highlight shadow-1 cursor-pointer"
                              : "border-border bg-surface-2/60 hover:border-primary/40 hover:bg-surface-2 ring-highlight cursor-pointer"
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs text-muted-foreground uppercase tracking-wider">
                              {product.category}
                            </p>
                            <p className="text-sm font-semibold text-foreground truncate mt-0.5">
                              {product.name}
                            </p>
                          </div>
                          <span className="font-display text-lg font-semibold text-primary tabular-nums shrink-0">
                            {formatCurrency(product.price)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-xs gap-2">
                          <Badge
                            variant={out ? "destructive" : low ? "warning" : "neutral"}
                            className="font-mono tabular-nums"
                          >
                            Stock: {product.stock}
                          </Badge>
                          <div className="flex items-center gap-2">
                            {inCartQty > 0 && (
                              <Badge variant="default" className="font-mono tabular-nums">
                                ×{inCartQty}
                              </Badge>
                            )}
                            {product.sku && (
                              <span className="font-mono text-muted-foreground">{product.sku}</span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </Section>

            <Section
              title="Ticket de venta"
              description="Resumen del carrito y método de cobro"
              icon={ShoppingCart}
              className="lg:col-span-5"
            >
              <div className="space-y-4">
                {cart.length === 0 ? (
                  <EmptyState
                    icon={ShoppingCart}
                    title="Carrito vacío"
                    description="Selecciona productos del catálogo para armar la venta."
                  />
                ) : (
                  <div className="space-y-2">
                    {cart.map((line) => (
                      <div
                        key={line.productId}
                        className="rounded-lg border border-border bg-surface p-2.5 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-foreground truncate">
                            {line.name}
                          </p>
                          <p className="text-xs font-mono text-muted-foreground tabular-nums">
                            {formatCurrency(line.unitPrice)} c/u
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <Button
                            type="button"
                            size="icon"
                            variant="outline"
                            className="size-7"
                            onClick={() => updateCartQty(line.productId, -1)}
                          >
                            <Minus className="size-3" />
                          </Button>
                          <span className="w-6 text-center text-xs font-mono font-semibold tabular-nums">
                            {line.quantity}
                          </span>
                          <Button
                            type="button"
                            size="icon"
                            variant="outline"
                            className="size-7"
                            onClick={() => updateCartQty(line.productId, 1)}
                          >
                            <Plus className="size-3" />
                          </Button>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="size-7 text-danger"
                            onClick={() => updateCartQty(line.productId, -line.quantity)}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="space-y-3 pt-2 border-t border-border">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs text-muted-foreground">Método</Label>
                      <Select value={method} onValueChange={setMethod}>
                        <SelectTrigger className="w-full h-9 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="CASH">Efectivo</SelectItem>
                          <SelectItem value="YAPE">Yape</SelectItem>
                          <SelectItem value="PLIN">Plin</SelectItem>
                          <SelectItem value="CARD">Tarjeta POS</SelectItem>
                          <SelectItem value="TRANSFER">Transferencia</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs text-muted-foreground">Socio (opcional)</Label>
                      <Select value={memberId} onValueChange={setMemberId}>
                        <SelectTrigger className="w-full h-9 text-xs">
                          <SelectValue placeholder="Cliente general" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Cliente general</SelectItem>
                          {members.map((m) => (
                            <SelectItem key={m.id} value={m.id}>
                              {m.fullName}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">Referencia (opcional)</Label>
                    <Input
                      value={reference}
                      onChange={(e) => setReference(e.target.value)}
                      placeholder="N° operación POS / Yape"
                      className="h-9 text-xs"
                    />
                  </div>

                  <div className="rounded-xl border border-border bg-surface-2 p-3 flex items-center justify-between">
                    <span className="text-xs font-medium text-muted-foreground">
                      Total ({cartSummary.itemCount} und.)
                    </span>
                    <span className="text-lg font-mono font-semibold text-primary tabular-nums">
                      {formatCurrency(cartSummary.total)}
                    </span>
                  </div>

                  <Button
                    type="button"
                    disabled={cart.length === 0 || checkingOut}
                    onClick={handleCheckout}
                    className="w-full h-10 gap-2 font-semibold"
                  >
                    {checkingOut ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Receipt className="size-4" />
                    )}
                    Cobrar venta
                  </Button>
                </div>
              </div>
            </Section>
          </div>
        </TabsContent>

        <TabsContent value="stock" className="space-y-6">
          <Section title="Control de inventario">
            {initialProducts.length === 0 ? (
              <EmptyState
                icon={Package}
                title="Sin productos registrados"
                description="Registra suplementos, bebidas o accesorios para controlar tu stock."
              />
            ) : (
              <div className="space-y-2">
                {initialProducts.map((product) => (
                  <div
                    key={product.id}
                    className="rounded-xl border border-border bg-surface p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-foreground">
                          {product.name}
                        </span>
                        <Badge variant="neutral">{product.category}</Badge>
                        <Badge
                          variant={
                            product.stock <= 0
                              ? "destructive"
                              : product.stock <= product.minStock
                                ? "warning"
                                : "success"
                          }
                          className="font-mono tabular-nums"
                        >
                          Stock: {product.stock} (min {product.minStock})
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground font-mono mt-0.5">
                        PVP: {formatCurrency(product.price)}
                      </p>
                    </div>

                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setAdjustTarget(product);
                        setAdjustType("IN");
                        setAdjustQty("5");
                      }}
                      className="h-8 text-xs shrink-0"
                    >
                      Ajustar stock
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </Section>

          <Section title="Últimas ventas POS">
            {initialSales.length === 0 ? (
              <EmptyState
                icon={Receipt}
                title="Sin ventas POS registradas"
                description="Las ventas realizadas en el mostrador aparecerán aquí y en el cierre de caja."
              />
            ) : (
              <div className="space-y-2">
                {initialSales.map((sale) => (
                  <div
                    key={sale.id}
                    className="rounded-xl border border-border bg-surface p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-semibold text-foreground">
                          {sale.receiptNumber || sale.id.slice(0, 8)}
                        </span>
                        <Badge variant="neutral">{sale.method}</Badge>
                        <span className="text-muted-foreground">
                          {sale.member?.fullName || "Cliente general"}
                        </span>
                      </div>
                      <p className="text-muted-foreground truncate">
                        {(sale.items || [])
                          .map((i: any) => `${i.quantity}x ${i.product?.name || "Item"}`)
                          .join(" · ")}
                      </p>
                    </div>
                    <div className="sm:text-right shrink-0">
                      <p className="text-sm font-mono font-semibold text-foreground tabular-nums">
                        {formatCurrency(sale.total)}
                      </p>
                      <p className="font-mono text-muted-foreground">
                        {formatDate(sale.soldAt, "d MMM, HH:mm")}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Section>
        </TabsContent>
      </Tabs>

      {/* New Product Modal */}
      <Dialog open={productModalOpen} onOpenChange={setProductModalOpen}>
        <DialogContent className="bg-card border border-border rounded-xl max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold text-foreground">
              Nuevo producto
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Agrega un artículo al catálogo de recepción y define su stock inicial.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateProduct} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="prod-name" className="text-xs font-medium text-muted-foreground">
                Nombre del producto
              </Label>
              <Input
                id="prod-name"
                value={prodName}
                onChange={(e) => setProdName(e.target.value)}
                placeholder="Ej. Proteína Whey Scoop / Agua 600ml"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-muted-foreground">Categoría</Label>
                <Select value={prodCategory} onValueChange={setProdCategory}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="SUPPLEMENTS">Suplementos</SelectItem>
                    <SelectItem value="BEVERAGES">Bebidas</SelectItem>
                    <SelectItem value="APPAREL">Indumentaria</SelectItem>
                    <SelectItem value="ACCESSORIES">Accesorios</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="prod-sku" className="text-xs font-medium text-muted-foreground">
                  SKU (opcional)
                </Label>
                <Input
                  id="prod-sku"
                  value={prodSku}
                  onChange={(e) => setProdSku(e.target.value)}
                  placeholder="BEB-001"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="prod-price" className="text-xs font-medium text-muted-foreground">
                  Precio (S/)
                </Label>
                <Input
                  id="prod-price"
                  type="number"
                  step="0.01"
                  min="0.1"
                  value={prodPrice}
                  onChange={(e) => setProdPrice(e.target.value)}
                  className="font-mono"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="prod-stock" className="text-xs font-medium text-muted-foreground">
                  Stock inicial
                </Label>
                <Input
                  id="prod-stock"
                  type="number"
                  min="0"
                  value={prodStock}
                  onChange={(e) => setProdStock(e.target.value)}
                  className="font-mono"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="prod-min" className="text-xs font-medium text-muted-foreground">
                  Stock mínimo
                </Label>
                <Input
                  id="prod-min"
                  type="number"
                  min="0"
                  value={prodMinStock}
                  onChange={(e) => setProdMinStock(e.target.value)}
                  className="font-mono"
                  required
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setProductModalOpen(false)}
                disabled={savingProduct}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={savingProduct} className="gap-2">
                {savingProduct && <Loader2 className="size-4 animate-spin" />}
                Crear producto
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Adjust Stock Modal */}
      <Dialog
        open={Boolean(adjustTarget)}
        onOpenChange={(open) => {
          if (!open) setAdjustTarget(null);
        }}
      >
        <DialogContent className="bg-card border border-border rounded-xl max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold text-foreground">
              Ajustar stock: {adjustTarget?.name}
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Stock actual: {adjustTarget?.stock ?? 0} unidades.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAdjustStock} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-muted-foreground">Movimiento</Label>
                <Select
                  value={adjustType}
                  onValueChange={(v) => setAdjustType(v as "IN" | "OUT" | "ADJUSTMENT")}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="IN">Ingreso (+)</SelectItem>
                    <SelectItem value="OUT">Salida (-)</SelectItem>
                    <SelectItem value="ADJUSTMENT">Conteo exacto (=)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="adj-qty" className="text-xs font-medium text-muted-foreground">
                  Cantidad
                </Label>
                <Input
                  id="adj-qty"
                  type="number"
                  min="0"
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(e.target.value)}
                  className="font-mono"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="adj-reason" className="text-xs font-medium text-muted-foreground">
                Motivo (opcional)
              </Label>
              <Input
                id="adj-reason"
                value={adjustReason}
                onChange={(e) => setAdjustReason(e.target.value)}
                placeholder="Ej. Reposición proveedor / merma"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAdjustTarget(null)}
                disabled={adjusting}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={adjusting} className="gap-2">
                {adjusting && <Loader2 className="size-4 animate-spin" />}
                Aplicar ajuste
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

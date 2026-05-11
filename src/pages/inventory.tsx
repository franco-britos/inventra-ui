import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Loader2, ArrowDownToLine, ArrowUpFromLine, SlidersHorizontal, ArrowRightLeft, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { FilterCard, SearchSelectInput, type FilterDef } from "@/components/filter-card";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useAuthStore } from "@/stores/auth-store";
import { clientsApi, inventoryApi, productsApi, sitesApi } from "@/lib/api";
import { getErrorMessage } from "@/hooks/use-auth";

type ModalType = "receive" | "sell" | "adjust" | "transfer" | null;

export default function InventoryPage() {
  const { t } = useTranslation();
  const companyId = useAuthStore((s) => s.companyId)!;
  const queryClient = useQueryClient();
  const [modal, setModal] = useState<ModalType>(null);
  const [filters, setFilters] = useState<Record<string, string | undefined>>({});
  const debouncedProductNameFilter = useDebouncedValue(filters.productName, 300);

  const inventory = useQuery({
    queryKey: ["inventory", companyId, filters.siteId],
    queryFn: () => inventoryApi.list(companyId, filters.siteId),
  });

  const products = useQuery({
    queryKey: ["products", companyId],
    queryFn: () => productsApi.list(companyId),
  });

  const sites = useQuery({
    queryKey: ["sites", companyId],
    queryFn: () => sitesApi.list(companyId),
  });

  const inventoryFilterDefs = useMemo<FilterDef[]>(
    () => [
      {
        key: "siteId",
        label: t("common.site"),
        allLabel: t("reports.allSites", { defaultValue: "All sites" }),
        width: "w-[200px]",
        options:
          sites.data?.data.map((site) => ({
            value: site.id,
            label: site.address,
          })) ?? [],
      },
      {
        type: "search-select",
        key: "productName",
        label: t("products.productNameFilter"),
        placeholder: t("products.productSearchPlaceholder"),
        width: "w-[220px]",
        options:
          products.data?.data.map((p) => ({
            value: p.id,
            label: p.productName,
          })) ?? [],
      },
    ],
    [sites.data, products.data]
  );

  // Form state
  const [form, setForm] = useState({
    productId: "",
    siteId: "",
    clientId: "",
    quantity: "",
    unitCost: "",
    reference: "",
    notes: "",
    reason: "",
    adjustType: "adjustment" as "adjustment" | "return",
    toSiteId: "",
  });

  // Discount state (sell only)
  const [showDiscount, setShowDiscount] = useState(false);
  const [discountMode, setDiscountMode] = useState<"percent" | "dollar">("percent");
  const [discountScope, setDiscountScope] = useState<"per_unit" | "whole_order">("per_unit");
  const [discountValue, setDiscountValue] = useState("");
  const [clientSearch, setClientSearch] = useState("");
  const debouncedClientSearch = useDebouncedValue(clientSearch, 300);

  const clients = useQuery({
    queryKey: ["clients-sell-search", companyId, debouncedClientSearch],
    queryFn: () =>
      clientsApi.listPaginated(companyId, {
        page: 1,
        limit: 20,
        businessStoreId: debouncedClientSearch?.trim() || undefined,
      }),
    enabled: modal === "sell",
  });

  const selectedProduct = useMemo(
    () => products.data?.data.find((p) => p.id === form.productId),
    [products.data, form.productId]
  );

  const effectiveUnitCost = useMemo(() => {
    if (modal !== "sell" || !selectedProduct) return null;
    const basePrice = Number(selectedProduct.price);
    const dv = parseFloat(discountValue) || 0;
    if (dv <= 0 || !showDiscount) return basePrice;

    if (discountMode === "percent") {
      const pct = Math.min(dv, 100);
      return Math.max(basePrice * (1 - pct / 100), 0);
    }
    if (discountScope === "per_unit") {
      return Math.max(basePrice - dv, 0);
    }
    const qty = parseInt(form.quantity) || 1;
    return Math.max(basePrice - dv / qty, 0);
  }, [modal, selectedProduct, discountMode, discountScope, discountValue, showDiscount, form.quantity]);

  function resetForm() {
    setForm({
      productId: "",
      siteId: "",
      clientId: "",
      quantity: "",
      unitCost: "",
      reference: "",
      notes: "",
      reason: "",
      adjustType: "adjustment",
      toSiteId: "",
    });
    setShowDiscount(false);
    setDiscountMode("percent");
    setDiscountScope("per_unit");
    setDiscountValue("");
    setClientSearch("");
  }

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["inventory"] });
    queryClient.invalidateQueries({ queryKey: ["low-stock"] });
    queryClient.invalidateQueries({ queryKey: ["recent-transactions"] });
  };

  const receive = useMutation({
    mutationFn: () =>
      inventoryApi.receive(companyId, {
        productId: form.productId,
        siteId: form.siteId,
        quantity: parseInt(form.quantity),
        unitCost: parseFloat(form.unitCost),
        reference: form.reference || undefined,
        notes: form.notes || undefined,
      }),
    onSuccess: () => {
      invalidate();
      resetForm();
      setModal(null);
    },
  });

  const sell = useMutation({
    mutationFn: () =>
      inventoryApi.sell(companyId, {
        productId: form.productId,
        siteId: form.siteId,
        clientId: form.clientId,
        quantity: parseInt(form.quantity),
        unitCost:
          effectiveUnitCost != null
            ? Math.round(effectiveUnitCost * 100) / 100
            : undefined,
        reference: form.reference || undefined,
        notes: form.notes || undefined,
      }),
    onSuccess: () => {
      invalidate();
      resetForm();
      setModal(null);
    },
  });

  const adjust = useMutation({
    mutationFn: () =>
      inventoryApi.adjust(companyId, {
        productId: form.productId,
        siteId: form.siteId,
        quantity: parseInt(form.quantity),
        transactionType: form.adjustType,
        reason: form.reason || undefined,
        notes: form.notes || undefined,
      }),
    onSuccess: () => {
      invalidate();
      resetForm();
      setModal(null);
    },
  });

  const transfer = useMutation({
    mutationFn: () =>
      inventoryApi.transfer(companyId, {
        productId: form.productId,
        fromSiteId: form.siteId,
        toSiteId: form.toSiteId,
        quantity: parseInt(form.quantity),
        notes: form.notes || undefined,
      }),
    onSuccess: () => {
      invalidate();
      resetForm();
      setModal(null);
    },
  });

  const activeMutation =
    modal === "receive"
      ? receive
      : modal === "sell"
        ? sell
        : modal === "transfer"
          ? transfer
          : adjust;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    activeMutation.mutate();
  }

  const modalConfig = {
    receive: {
      title: t("inventory.receiveTitle"),
      description: t("inventory.receiveDescription"),
    },
    sell: {
      title: t("inventory.sellTitle"),
      description: t("inventory.sellDescription"),
    },
    adjust: {
      title: t("inventory.adjustTitle"),
      description: t("inventory.adjustDescription"),
    },
    transfer: {
      title: t("inventory.transferTitle"),
      description: t("inventory.transferDescription"),
    },
  };

  const filteredInventory = useMemo(() => {
    const rows = inventory.data?.data ?? [];
    const q = debouncedProductNameFilter?.trim().toLowerCase();
    return rows.filter((item) => {
      const nameMatch = q
        ? item.product.productName.toLowerCase().includes(q)
        : true;
      return nameMatch;
    });
  }, [inventory.data, debouncedProductNameFilter]);
  const hasInventoryFilters =
    Boolean(filters.siteId) ||
    Boolean(debouncedProductNameFilter?.trim());

  const clientOptions = useMemo(
    () =>
      clients.data?.data.items.map((client) => ({
        value: client.id,
        label: `${client.businessStoreId} - ${client.businessName}`,
      })) ?? [],
    [clients.data]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t("inventory.title")}</h1>
          <p className="text-muted-foreground">{t("inventory.description")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setModal("receive")}>
            <ArrowDownToLine className="mr-2 h-4 w-4" />
            {t("inventory.receive")}
          </Button>
          <Button variant="secondary" onClick={() => setModal("sell")}>
            <ArrowUpFromLine className="mr-2 h-4 w-4" />
            {t("inventory.sell")}
          </Button>
          <Button variant="outline" onClick={() => setModal("transfer")}>
            <ArrowRightLeft className="mr-2 h-4 w-4" />
            {t("inventory.transfer")}
          </Button>
          <Button variant="outline" onClick={() => setModal("adjust")}>
            <SlidersHorizontal className="mr-2 h-4 w-4" />
            {t("inventory.adjust")}
          </Button>
        </div>
      </div>

      <FilterCard
        filters={inventoryFilterDefs}
        values={filters}
        onChange={(key, value) =>
          setFilters((prev) => ({ ...prev, [key]: value }))
        }
      />

      {/* Inventory table */}
      <Card>
        <CardHeader>
          <CardTitle>{t("inventory.currentStock")}</CardTitle>
          <CardDescription>
            {t("inventory.records", { count: filteredInventory.length })}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {inventory.isLoading ? (
            <div className="flex justify-center p-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : filteredInventory.length === 0 ? (
            <p className="py-8 text-center text-muted-foreground">
              {hasInventoryFilters
                ? t("inventory.noFiltered")
                : t("inventory.noneYet")}
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("common.product")}</TableHead>
                  <TableHead>SKU</TableHead>
                  <TableHead>{t("common.site")}</TableHead>
                  <TableHead className="text-right">{t("common.quantity")}</TableHead>
                  <TableHead className="text-right">{t("common.value")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredInventory.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">
                      {item.product.productName}
                    </TableCell>
                    <TableCell className="font-mono text-sm">
                      {item.product.sku}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{item.site.address}</Badge>
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {item.quantity}
                    </TableCell>
                    <TableCell className="text-right">
                      ${(item.quantity * Number(item.product.price)).toFixed(2)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Stock action modal */}
      <Dialog
        open={modal !== null}
        onOpenChange={(open) => {
          if (!open) {
            setModal(null);
            resetForm();
            receive.reset();
            sell.reset();
            adjust.reset();
            transfer.reset();
          }
        }}
      >
        <DialogContent>
          {modal && (
            <>
              <DialogHeader>
                <DialogTitle>{modalConfig[modal].title}</DialogTitle>
                <DialogDescription>
                  {modalConfig[modal].description}
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                {activeMutation.isError && (
                  <Alert variant="destructive">
                    <AlertDescription>
                      {getErrorMessage(activeMutation.error)}
                    </AlertDescription>
                  </Alert>
                )}

                {/* Transaction type for adjust */}
                {modal === "adjust" && (
                  <div className="space-y-2">
                    <Label>{t("inventory.transactionType")}</Label>
                    <Select
                      value={form.adjustType}
                      onValueChange={(v) =>
                        setForm({
                          ...form,
                          adjustType: v as "adjustment" | "return",
                        })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="adjustment">{t("inventory.adjustment")}</SelectItem>
                        <SelectItem value="return">{t("common.return")}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {/* Product (all modals) */}
                <div className="space-y-2">
                  <Label>{t("common.product")}</Label>
                  <Select
                    value={form.productId}
                    onValueChange={(v) => setForm({ ...form, productId: v })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={t("inventory.selectProduct")} />
                    </SelectTrigger>
                    <SelectContent>
                      {products.data?.data.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.productName} ({p.sku})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Site (receive/sell/adjust) or Source site (transfer) */}
                {modal !== "transfer" ? (
                  <div className="space-y-2">
                    <Label>{t("common.site")}</Label>
                    <Select
                      value={form.siteId}
                      onValueChange={(v) =>
                        setForm({ ...form, siteId: v })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder={t("inventory.selectSite")} />
                      </SelectTrigger>
                      <SelectContent>
                        {sites.data?.data.map((site) => (
                          <SelectItem key={site.id} value={site.id}>
                            {site.address}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ) : (
                  <>
                    <div className="space-y-2">
                      <Label>{t("inventory.fromSite")}</Label>
                      <Select
                        value={form.siteId}
                        onValueChange={(v) =>
                          setForm({ ...form, siteId: v })
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder={t("inventory.selectSource")} />
                        </SelectTrigger>
                        <SelectContent>
                          {sites.data?.data.map((site) => (
                            <SelectItem key={site.id} value={site.id}>
                              {site.address}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>{t("inventory.toSite")}</Label>
                      <Select
                        value={form.toSiteId}
                        onValueChange={(v) =>
                          setForm({ ...form, toSiteId: v })
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder={t("inventory.selectDestination")} />
                        </SelectTrigger>
                        <SelectContent>
                          {sites.data?.data
                            .filter((site) => site.id !== form.siteId)
                            .map((site) => (
                              <SelectItem key={site.id} value={site.id}>
                                {site.address}
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </>
                )}

                {modal === "sell" && (
                  <div className="space-y-2">
                    <Label>{t("inventory.clientStoreId")}</Label>
                    <SearchSelectInput
                      value={clientSearch}
                      onChange={(value) => {
                        setClientSearch(value ?? "");
                        const selected = clientOptions.find((opt) => opt.label === value);
                        setForm({
                          ...form,
                          clientId: selected?.value ?? "",
                        });
                      }}
                      placeholder={t("inventory.clientSearch")}
                      options={clientOptions}
                      storeValue="label"
                      width="w-full"
                    />
                    {clients.isFetching && (
                      <p className="text-xs text-muted-foreground">{t("inventory.searchingClients")}</p>
                    )}
                    <p className="text-xs text-muted-foreground">
                      {t("inventory.clientRequired")}
                    </p>
                  </div>
                )}

                {/* Quantity */}
                <div className="space-y-2">
                  <Label>
                    {t("common.quantity")}
                    {modal === "adjust" ? t("inventory.quantityDecrease") : ""}
                  </Label>
                  <Input
                    type="number"
                    min={modal === "adjust" ? undefined : "1"}
                    value={form.quantity}
                    onChange={(e) =>
                      setForm({ ...form, quantity: e.target.value })
                    }
                    required
                  />
                </div>

                {/* Unit cost (receive) */}
                {modal === "receive" && (
                  <div className="space-y-2">
                    <Label>{t("inventory.unitCost")}</Label>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      value={form.unitCost}
                      onChange={(e) =>
                        setForm({ ...form, unitCost: e.target.value })
                      }
                      required
                    />
                  </div>
                )}

                {/* Unit price + discount (sell) */}
                {modal === "sell" && (
                  <>
                    <div className="space-y-2">
                      <Label>{t("inventory.unitPrice")}</Label>
                      <div className="flex items-center gap-2">
                        <Input
                          type="text"
                          readOnly
                          value={
                            selectedProduct
                              ? `$${Number(selectedProduct.price).toFixed(2)}`
                              : ""
                          }
                          placeholder={t("inventory.selectProductPlaceholder")}
                          className="bg-muted"
                        />
                        {showDiscount &&
                          effectiveUnitCost != null &&
                          effectiveUnitCost !==
                            Number(selectedProduct?.price) && (
                            <span className="whitespace-nowrap text-sm font-medium text-green-600">
                              → ${effectiveUnitCost.toFixed(2)}
                            </span>
                          )}
                      </div>
                    </div>

                    <div className="space-y-3">
                      <button
                        type="button"
                        className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
                        onClick={() => setShowDiscount(!showDiscount)}
                      >
                        {showDiscount ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                        {showDiscount ? t("inventory.hideDiscount") : t("inventory.applyDiscount")}
                      </button>

                      {showDiscount && (
                        <div className="space-y-3 rounded-md border p-3">
                          <div className="flex gap-2">
                            <div className="flex-1 space-y-1">
                              <Label className="text-xs">{t("inventory.discountType")}</Label>
                              <Select
                                value={discountMode}
                                onValueChange={(v) =>
                                  setDiscountMode(v as "percent" | "dollar")
                                }
                              >
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="percent">
                                    {t("inventory.percentage")}
                                  </SelectItem>
                                  <SelectItem value="dollar">
                                    {t("inventory.fixed")}
                                  </SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="flex-1 space-y-1">
                              <Label className="text-xs">{t("inventory.appliedTo")}</Label>
                              <Select
                                value={discountScope}
                                onValueChange={(v) =>
                                  setDiscountScope(
                                    v as "per_unit" | "whole_order"
                                  )
                                }
                              >
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="per_unit">
                                    {t("inventory.perUnit")}
                                  </SelectItem>
                                  <SelectItem value="whole_order">
                                    {t("inventory.wholeOrder")}
                                  </SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs">
                              {t("inventory.discount")}{" "}
                              {discountMode === "percent" ? "(%)" : "($)"}
                            </Label>
                            <Input
                              type="number"
                              step={
                                discountMode === "percent" ? "1" : "0.01"
                              }
                              min="0"
                              max={
                                discountMode === "percent" ? "100" : undefined
                              }
                              placeholder="0"
                              value={discountValue}
                              onChange={(e) =>
                                setDiscountValue(e.target.value)
                              }
                            />
                          </div>
                          {effectiveUnitCost != null && selectedProduct && (
                            <p className="text-xs text-muted-foreground">
                              {t("inventory.effectiveUnitPrice")}{" "}
                              <span className="font-medium text-foreground">
                                ${effectiveUnitCost.toFixed(2)}
                              </span>
                              {effectiveUnitCost <
                                Number(selectedProduct.price) && (
                                <>
                                  {" "}
                                  ({t("inventory.savingPerUnit", {
                                    amount: (
                                      Number(selectedProduct.price) -
                                      effectiveUnitCost
                                    ).toFixed(2),
                                  })})
                                </>
                              )}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </>
                )}

                {/* Reason (adjust only) */}
                {modal === "adjust" && (
                  <div className="space-y-2">
                    <Label>{t("inventory.reasonOptional")}</Label>
                    <Input
                      placeholder={
                        form.adjustType === "return"
                          ? t("inventory.returnReasonPlaceholder")
                          : t("inventory.adjustReasonPlaceholder")
                      }
                      value={form.reason}
                      onChange={(e) =>
                        setForm({ ...form, reason: e.target.value })
                      }
                    />
                  </div>
                )}

                {/* Reference / Notes */}
                <div className="space-y-2">
                  <Label>
                    {modal === "adjust" || modal === "transfer"
                      ? t("common.notes")
                      : t("common.reference")}{" "}
                    ({t("common.optional")})
                  </Label>
                  <Input
                    placeholder={
                      modal === "receive"
                        ? "PO-001"
                        : modal === "sell"
                          ? "INV-001"
                          : t("inventory.additionalNotes")
                    }
                    value={
                      modal === "adjust" || modal === "transfer"
                        ? form.notes
                        : form.reference
                    }
                    onChange={(e) =>
                      setForm({
                        ...form,
                        [modal === "adjust" || modal === "transfer"
                          ? "notes"
                          : "reference"]: e.target.value,
                      })
                    }
                  />
                  {modal === "receive" && (
                    <p className="text-xs text-muted-foreground">
                      {t("inventory.receiveHelp")}
                    </p>
                  )}
                  {modal === "sell" && (
                    <p className="text-xs text-muted-foreground">
                      {t("inventory.sellHelp")}
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  className="w-full"
                  disabled={
                    activeMutation.isPending ||
                    (modal === "sell" && !form.clientId)
                  }
                >
                  {activeMutation.isPending && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  {modal === "receive"
                    ? t("inventory.receiveTitle")
                    : modal === "sell"
                      ? t("inventory.sellTitle")
                      : modal === "transfer"
                        ? t("inventory.transferTitle")
                        : t("inventory.adjustTitle")}
                </Button>
              </form>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

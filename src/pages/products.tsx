import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Plus,
  Loader2,
  MoreHorizontal,
  Pencil,
  Trash2,
  Archive,
  ArchiveRestore,
} from "lucide-react";
import { AxiosError } from "axios";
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
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { FilterCard, type FilterDef } from "@/components/filter-card";
import { useAuthStore } from "@/stores/auth-store";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { productsApi } from "@/lib/api";
import { getErrorMessage } from "@/hooks/use-auth";
import type { Product } from "@/types/api";

const EMPTY_FORM = { productName: "", sku: "", price: "", description: "", lowStockThreshold: "10" };

export default function ProductsPage() {
  const companyId = useAuthStore((s) => s.companyId)!;
  const queryClient = useQueryClient();

  const [showArchived, setShowArchived] = useState(false);
  const [productNameFilter, setProductNameFilter] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [archiveConfirm, setArchiveConfirm] = useState<Product | null>(null);

  const [form, setForm] = useState(EMPTY_FORM);
  const debouncedProductNameFilter = useDebouncedValue(productNameFilter, 300);

  const products = useQuery({
    queryKey: ["products", companyId],
    queryFn: () => productsApi.list(companyId, { archived: true }),
  });

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["products", companyId] });

  // ── Create ───────────────────────────────────────────────────

  const create = useMutation({
    mutationFn: () =>
      productsApi.create(companyId, {
        productName: form.productName,
        sku: form.sku,
        price: parseFloat(form.price),
        description: form.description || undefined,
        lowStockThreshold: form.lowStockThreshold !== "" ? parseInt(form.lowStockThreshold, 10) : 10,
      }),
    onSuccess: () => {
      invalidate();
      setForm(EMPTY_FORM);
      setCreateOpen(false);
    },
  });

  // ── Update ───────────────────────────────────────────────────

  const update = useMutation({
    mutationFn: () => {
      if (!editProduct) throw new Error("No product selected");
      return productsApi.update(companyId, editProduct.id, {
        productName: form.productName,
        sku: form.sku,
        price: parseFloat(form.price),
        description: form.description || undefined,
        lowStockThreshold: form.lowStockThreshold !== "" ? parseInt(form.lowStockThreshold, 10) : 10,
      });
    },
    onSuccess: () => {
      invalidate();
      setEditProduct(null);
      setForm(EMPTY_FORM);
    },
  });

  // ── Delete ───────────────────────────────────────────────────

  const remove = useMutation({
    mutationFn: (productId: string) =>
      productsApi.remove(companyId, productId),
    onSuccess: () => {
      invalidate();
      setDeleteTarget(null);
    },
    onError: (err) => {
      if (
        err instanceof AxiosError &&
        err.response?.data?.code === "HAS_INVENTORY"
      ) {
        setArchiveConfirm(deleteTarget);
        setDeleteTarget(null);
      }
    },
  });

  // ── Archive / Unarchive ──────────────────────────────────────

  const archive = useMutation({
    mutationFn: (product: Product) =>
      productsApi.update(companyId, product.id, {
        archivedAt: product.archivedAt ? null : new Date().toISOString(),
      }),
    onSuccess: () => {
      invalidate();
      setArchiveConfirm(null);
    },
  });

  function openEdit(product: Product) {
    setForm({
      productName: product.productName,
      sku: product.sku,
      price: String(Number(product.price)),
      description: product.description ?? "",
      lowStockThreshold: String(product.lowStockThreshold),
    });
    create.reset();
    update.reset();
    setEditProduct(product);
  }

  function handleCreateSubmit(e: React.FormEvent) {
    e.preventDefault();
    create.mutate();
  }

  function handleEditSubmit(e: React.FormEvent) {
    e.preventDefault();
    update.mutate();
  }

  const activeProducts = products.data?.data.filter((p) => !p.archivedAt) ?? [];
  const archivedProducts = products.data?.data.filter((p) => p.archivedAt) ?? [];
  const baseProducts = showArchived ? products.data?.data ?? [] : activeProducts;
  const filterDefs = useMemo<FilterDef[]>(
    () => [
      {
        type: "search-select",
        key: "productName",
        label: "Product Name",
        placeholder: "Search or select product",
        width: "w-[220px]",
        options: baseProducts.map((p) => ({
          value: p.id,
          label: p.productName,
        })),
      },
    ],
    [baseProducts]
  );
  const hasNameFilter = debouncedProductNameFilter.trim().length > 0;
  const displayProducts = useMemo(() => {
    const q = debouncedProductNameFilter.trim().toLowerCase();
    if (!q) return baseProducts;
    return baseProducts.filter((p) => p.productName.toLowerCase().includes(q));
  }, [baseProducts, debouncedProductNameFilter]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Products</h1>
          <p className="text-muted-foreground">
            Manage your product catalog.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {archivedProducts.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowArchived(!showArchived)}
            >
              <Archive className="mr-2 h-4 w-4" />
              {showArchived ? "Hide archived" : `Show archived (${archivedProducts.length})`}
            </Button>
          )}
          <Dialog
            open={createOpen}
            onOpenChange={(open) => {
              setCreateOpen(open);
              if (open) {
                setForm(EMPTY_FORM);
                create.reset();
              }
            }}
          >
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add Product
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>New Product</DialogTitle>
                <DialogDescription>
                  Add a new product to your catalog.
                </DialogDescription>
              </DialogHeader>
              <ProductForm
                form={form}
                setForm={setForm}
                onSubmit={handleCreateSubmit}
                error={create.isError ? create.error : null}
                pending={create.isPending}
                submitLabel="Create Product"
              />
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <FilterCard
        filters={filterDefs}
        values={{ productName: productNameFilter || undefined }}
        onChange={(key, value) => {
          if (key === "productName") setProductNameFilter(value ?? "");
        }}
      />

      <Card>
        <CardHeader>
          <CardTitle>{showArchived ? "All Products" : "Active Products"}</CardTitle>
          <CardDescription>
            {displayProducts.length} product{displayProducts.length !== 1 && "s"}
            {showArchived ? " (including archived)" : " in your catalog"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {products.isLoading ? (
            <div className="flex justify-center p-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : displayProducts.length === 0 ? (
            <p className="py-8 text-center text-muted-foreground">
              {hasNameFilter
                ? "No products match the product search."
                : showArchived
                ? "No products found."
                : "No products yet. Add your first product to get started."}
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>SKU</TableHead>
                  <TableHead className="text-right">Price</TableHead>
                  <TableHead className="text-right hidden sm:table-cell">Alert Threshold</TableHead>
                  <TableHead className="hidden md:table-cell">
                    Description
                  </TableHead>
                  <TableHead className="w-[50px]" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {displayProducts.map((p) => (
                  <TableRow
                    key={p.id}
                    className={p.archivedAt ? "opacity-50" : ""}
                  >
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        {p.productName}
                        {p.archivedAt && (
                          <Badge variant="secondary" className="text-xs">
                            Archived
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-sm">
                      {p.sku}
                    </TableCell>
                    <TableCell className="text-right">
                      ${Number(p.price).toFixed(2)}
                    </TableCell>
                    <TableCell className="text-right hidden sm:table-cell">
                      {p.lowStockThreshold}
                    </TableCell>
                    <TableCell className="hidden max-w-[200px] truncate md:table-cell text-muted-foreground">
                      {p.description ?? "—"}
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => openEdit(p)}>
                            <Pencil className="mr-2 h-4 w-4" />
                            Edit
                          </DropdownMenuItem>
                          {p.archivedAt ? (
                            <DropdownMenuItem onClick={() => archive.mutate(p)}>
                              <ArchiveRestore className="mr-2 h-4 w-4" />
                              Unarchive
                            </DropdownMenuItem>
                          ) : (
                            <>
                              <DropdownMenuItem onClick={() => archive.mutate(p)}>
                                <Archive className="mr-2 h-4 w-4" />
                                Archive
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                className="text-destructive focus:text-destructive"
                                onClick={() => setDeleteTarget(p)}
                              >
                                <Trash2 className="mr-2 h-4 w-4" />
                                Delete
                              </DropdownMenuItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Edit dialog */}
      <Dialog
        open={!!editProduct}
        onOpenChange={(open) => {
          if (!open) {
            setEditProduct(null);
            setForm(EMPTY_FORM);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Product</DialogTitle>
            <DialogDescription>
              Update the product details.
            </DialogDescription>
          </DialogHeader>
          <ProductForm
            form={form}
            setForm={setForm}
            onSubmit={handleEditSubmit}
            error={update.isError ? update.error : null}
            pending={update.isPending}
            submitLabel="Save Changes"
          />
        </DialogContent>
      </Dialog>

      {/* Delete confirmation dialog */}
      <Dialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete product</DialogTitle>
            <DialogDescription>
              Are you sure you want to permanently delete{" "}
              <span className="font-semibold">{deleteTarget?.productName}</span>?
              This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          {remove.isError && !(
            remove.error instanceof AxiosError &&
            remove.error.response?.data?.code === "HAS_INVENTORY"
          ) && (
            <Alert variant="destructive">
              <AlertDescription>{getErrorMessage(remove.error)}</AlertDescription>
            </Alert>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={remove.isPending}
              onClick={() => deleteTarget && remove.mutate(deleteTarget.id)}
            >
              {remove.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Archive fallback dialog (shown when delete fails due to inventory) */}
      <Dialog
        open={!!archiveConfirm}
        onOpenChange={(open) => {
          if (!open) setArchiveConfirm(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cannot delete product</DialogTitle>
            <DialogDescription>
              <span className="font-semibold">{archiveConfirm?.productName}</span>{" "}
              has inventory records and cannot be deleted. Would you like to
              archive it instead? Archived products are hidden from your catalog
              but preserved for historical records.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setArchiveConfirm(null)}>
              Cancel
            </Button>
            <Button
              disabled={archive.isPending}
              onClick={() => archiveConfirm && archive.mutate(archiveConfirm)}
            >
              {archive.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Archive product
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ProductForm({
  form,
  setForm,
  onSubmit,
  error,
  pending,
  submitLabel,
}: {
  form: typeof EMPTY_FORM;
  setForm: (f: typeof EMPTY_FORM) => void;
  onSubmit: (e: React.FormEvent) => void;
  error: unknown;
  pending: boolean;
  submitLabel: string;
}) {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {Boolean(error) && (
        <Alert variant="destructive">
          <AlertDescription>{getErrorMessage(error)}</AlertDescription>
        </Alert>
      )}
      <div className="space-y-2">
        <Label>Product name</Label>
        <Input
          value={form.productName}
          onChange={(e) => setForm({ ...form, productName: e.target.value })}
          required
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label>SKU</Label>
          <Input
            value={form.sku}
            onChange={(e) => setForm({ ...form, sku: e.target.value })}
            required
          />
        </div>
        <div className="space-y-2">
          <Label>Price</Label>
          <Input
            type="number"
            step="0.01"
            min="0"
            value={form.price}
            onChange={(e) => setForm({ ...form, price: e.target.value })}
            required
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label>Low stock alert threshold</Label>
        <Input
          type="number"
          min="0"
          max="99999"
          value={form.lowStockThreshold}
          onChange={(e) => {
            let val = e.target.value.replace(/[^0-9]/g, "");
            if (val && parseInt(val) > 99999) val = "99999";
            setForm({ ...form, lowStockThreshold: val });
          }}
          onKeyDown={(e) => {
            if (["e", "E", "+", "-", "."].includes(e.key)) e.preventDefault();
          }}
        />
        <p className="text-xs text-muted-foreground">
          You will be alerted when stock falls to or below this number.
        </p>
      </div>
      <div className="space-y-2">
        <Label>Description (optional)</Label>
        <Input
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />
      </div>
      <Button type="submit" className="w-full" disabled={pending}>
        {pending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {submitLabel}
      </Button>
    </form>
  );
}

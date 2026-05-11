import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Plus, Loader2, Pencil, Archive, RotateCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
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
import {
  AddressAutocomplete,
  emptyAddress,
  type AddressFields,
} from "@/components/address-autocomplete";
import { clientsApi } from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";
import { getErrorMessage } from "@/hooks/use-auth";
import { formatSiteLine } from "@/lib/format";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import type { Client } from "@/types/api";

export default function ClientsPage() {
  const { t } = useTranslation();
  const companyId = useAuthStore((s) => s.companyId)!;
  const role = useAuthStore((s) => s.employeeRole);
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [editingClientId, setEditingClientId] = useState<string | null>(null);
  const debouncedSearch = useDebouncedValue(search, 250);
  const [createAddress, setCreateAddress] = useState<AddressFields>({
    ...emptyAddress,
  });
  const [editAddress, setEditAddress] = useState<AddressFields>({
    ...emptyAddress,
  });

  const emptyForm = {
    businessName: "",
    businessStoreId: "",
    address: "",
    pointOfContactName: "",
    phoneNumber: "",
    email: "",
    preferredPaymentMethod: "cash" as "cash" | "card" | "money_order",
    paymentPreference: "",
  };
  const [form, setForm] = useState(emptyForm);

  function resetForm() {
    setForm(emptyForm);
    setCreateAddress({ ...emptyAddress });
    setEditAddress({ ...emptyAddress });
  }

  const clients = useQuery({
    queryKey: ["clients", companyId, showArchived, page, limit, debouncedSearch],
    queryFn: () =>
      clientsApi.listPaginated(companyId, {
        archived: showArchived || undefined,
        page,
        limit,
        q: debouncedSearch?.trim() || undefined,
      }),
  });

  const create = useMutation({
    mutationFn: () =>
      clientsApi.create(companyId, {
        ...form,
        businessName: form.businessName.trim(),
        businessStoreId: form.businessStoreId.trim(),
        address: createAddress.address.trim(),
        pointOfContactName: form.pointOfContactName.trim(),
        phoneNumber: form.phoneNumber.trim(),
        email: form.email.trim(),
        paymentPreference: form.paymentPreference.trim(),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["clients", companyId] });
      setPage(1);
      resetForm();
      setDialogOpen(false);
    },
  });

  const update = useMutation({
    mutationFn: () => {
      if (!editingClientId) throw new Error("No client selected.");
      return clientsApi.update(companyId, editingClientId, {
        ...form,
        businessName: form.businessName.trim(),
        businessStoreId: form.businessStoreId.trim(),
        address: editAddress.address.trim(),
        pointOfContactName: form.pointOfContactName.trim(),
        phoneNumber: form.phoneNumber.trim(),
        email: form.email.trim(),
        paymentPreference: form.paymentPreference.trim(),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["clients", companyId] });
      resetForm();
      setEditingClientId(null);
      setEditOpen(false);
    },
  });

  const archiveOrUnarchive = useMutation({
    mutationFn: ({ clientId, archivedAt }: { clientId: string; archivedAt: string | null }) =>
      clientsApi.update(companyId, clientId, { archivedAt }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["clients", companyId] });
      setPage(1);
    },
  });

  const remove = useMutation({
    mutationFn: (clientId: string) => clientsApi.remove(companyId, clientId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["clients", companyId] });
      setPage(1);
    },
  });

  const canCreate = role === "owner" || role === "manager";
  const canManage = canCreate;

  function openEdit(client: Client) {
    setEditingClientId(client.id);
    setForm({
      businessName: client.businessName,
      businessStoreId: client.businessStoreId,
      address: client.address,
      pointOfContactName: client.pointOfContactName,
      phoneNumber: client.phoneNumber,
      email: client.email,
      preferredPaymentMethod: client.preferredPaymentMethod,
      paymentPreference: client.paymentPreference,
    });
    setEditAddress({
      ...emptyAddress,
      address: client.address,
    });
    setEditOpen(true);
  }

  function paymentMethodLabel(value: Client["preferredPaymentMethod"]) {
    if (value === "cash") return t("common.cash");
    if (value === "card") return t("common.card");
    return t("common.moneyOrder");
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t("clients.title")}</h1>
          <p className="text-muted-foreground">
            {t("clients.description")}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => {
              setShowArchived((v) => !v);
              setPage(1);
            }}
          >
            {showArchived ? t("clients.showActive") : t("clients.showArchived")}
          </Button>
        {canCreate && (
          <Dialog
            open={dialogOpen}
            onOpenChange={(open) => {
              setDialogOpen(open);
              if (!open) {
                resetForm();
                create.reset();
              }
            }}
          >
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                {t("clients.add")}
              </Button>
            </DialogTrigger>
            <DialogContent
              onInteractOutside={(e) => {
                const target = e.target as HTMLElement | null;
                if (target?.closest(".pac-container")) {
                  e.preventDefault();
                }
              }}
            >
              <DialogHeader>
                <DialogTitle>{t("clients.newTitle")}</DialogTitle>
                <DialogDescription>
                  {t("clients.newDescription")}
                </DialogDescription>
              </DialogHeader>
              <form
                className="space-y-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  create.mutate();
                }}
              >
                {create.isError && (
                  <Alert variant="destructive">
                    <AlertDescription>{getErrorMessage(create.error)}</AlertDescription>
                  </Alert>
                )}

                <div className="space-y-2">
                  <Label htmlFor="businessName">{t("clients.businessName")}</Label>
                  <Input
                    id="businessName"
                    value={form.businessName}
                    onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="businessStoreId">{t("clients.businessStoreId")}</Label>
                  <Input
                    id="businessStoreId"
                    value={form.businessStoreId}
                    onChange={(e) => setForm({ ...form, businessStoreId: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label>{t("common.address")}</Label>
                  <AddressAutocomplete
                    value={createAddress}
                    onChange={setCreateAddress}
                    placeholder={t("address.dialogPlaceholder")}
                  />
                  {(createAddress.city ||
                    createAddress.state ||
                    createAddress.zipCode ||
                    createAddress.country) && (
                    <p className="text-xs text-muted-foreground">
                      {formatSiteLine(createAddress)}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="pointOfContactName">{t("clients.pointOfContact")}</Label>
                  <Input
                    id="pointOfContactName"
                    value={form.pointOfContactName}
                    onChange={(e) =>
                      setForm({ ...form, pointOfContactName: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="phoneNumber">{t("common.phoneNumber")}</Label>
                    <Input
                      id="phoneNumber"
                      value={form.phoneNumber}
                      onChange={(e) =>
                        setForm({ ...form, phoneNumber: e.target.value })
                      }
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">{t("common.email")}</Label>
                    <Input
                      id="email"
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>{t("clients.preferredPaymentMethod")}</Label>
                    <Select
                      value={form.preferredPaymentMethod}
                      onValueChange={(value) =>
                        setForm({
                          ...form,
                          preferredPaymentMethod: value as "cash" | "card" | "money_order",
                        })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="cash">{t("common.cash")}</SelectItem>
                        <SelectItem value="card">{t("common.card")}</SelectItem>
                        <SelectItem value="money_order">{t("common.moneyOrder")}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="paymentPreference">{t("clients.paymentPreference")}</Label>
                    <Input
                      id="paymentPreference"
                      value={form.paymentPreference}
                      onChange={(e) =>
                        setForm({ ...form, paymentPreference: e.target.value })
                      }
                      placeholder={t("clients.paymentPlaceholder")}
                      required
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full"
                  disabled={create.isPending || !createAddress.address.trim()}
                >
                  {create.isPending && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  {t("clients.create")}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        )}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{showArchived ? t("clients.archivedTitle") : t("clients.allTitle")}</CardTitle>
          <CardDescription>
            {t("clients.total", { count: clients.data?.data.total ?? 0 })}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={t("clients.searchPlaceholder")}
              className="w-full sm:w-[360px]"
            />
            <div className="flex items-center gap-2">
              <Label className="text-xs text-muted-foreground">{t("common.rows")}</Label>
              <Select
                value={String(limit)}
                onValueChange={(v) => {
                  setLimit(Number(v));
                  setPage(1);
                }}
              >
                <SelectTrigger className="w-[90px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="10">10</SelectItem>
                  <SelectItem value="50">50</SelectItem>
                  <SelectItem value="100">100</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          {clients.isLoading ? (
            <div className="flex justify-center p-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : clients.isError ? (
            <Alert variant="destructive">
              <AlertDescription>{getErrorMessage(clients.error)}</AlertDescription>
            </Alert>
          ) : clients.data?.data.items.length === 0 ? (
            <p className="py-8 text-center text-muted-foreground">{t("clients.noneYet")}</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("clients.storeId")}</TableHead>
                  <TableHead>{t("clients.business")}</TableHead>
                  <TableHead className="hidden md:table-cell">{t("clients.contact")}</TableHead>
                  <TableHead className="hidden lg:table-cell">{t("common.payment")}</TableHead>
                  <TableHead className="hidden xl:table-cell">{t("common.address")}</TableHead>
                  <TableHead>{t("common.status")}</TableHead>
                  {canManage && <TableHead className="text-right">{t("clients.actions")}</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {clients.data?.data.items.map((client) => (
                  <TableRow key={client.id}>
                    <TableCell className="font-mono text-xs">
                      {client.businessStoreId}
                    </TableCell>
                    <TableCell className="font-medium">{client.businessName}</TableCell>
                    <TableCell className="hidden text-sm text-muted-foreground md:table-cell">
                      {client.pointOfContactName}
                      <br />
                      {client.phoneNumber}
                      <br />
                      {client.email}
                    </TableCell>
                    <TableCell className="hidden capitalize text-muted-foreground lg:table-cell">
                      {paymentMethodLabel(client.preferredPaymentMethod)} ·{" "}
                      {client.paymentPreference}
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground xl:table-cell">
                      {client.address}
                    </TableCell>
                    <TableCell>
                      {client.archivedAt ? t("common.archived") : t("common.active")}
                    </TableCell>
                    {canManage && (
                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openEdit(client)}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={archiveOrUnarchive.isPending}
                            onClick={() =>
                              archiveOrUnarchive.mutate({
                                clientId: client.id,
                                archivedAt: client.archivedAt ? null : new Date().toISOString(),
                              })
                            }
                          >
                            {client.archivedAt ? (
                              <RotateCcw className="h-3.5 w-3.5" />
                            ) : (
                              <Archive className="h-3.5 w-3.5" />
                            )}
                          </Button>
                          {!client.archivedAt && (
                            <Button
                              variant="destructive"
                              size="sm"
                              disabled={remove.isPending}
                              onClick={() => {
                                if (
                                  window.confirm(
                                    t("clients.deleteConfirm")
                                  )
                                ) {
                                  remove.mutate(client.id);
                                }
                              }}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          {clients.data && clients.data.data.totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                {t("clients.pageOf", { page: clients.data.data.page, totalPages: clients.data.data.totalPages })}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!clients.data.data.hasPrev}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  {t("common.previous")}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!clients.data.data.hasNext}
                  onClick={() => setPage((p) => p + 1)}
                >
                  {t("common.next")}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={editOpen}
        onOpenChange={(open) => {
          setEditOpen(open);
          if (!open) {
            update.reset();
            setEditingClientId(null);
            resetForm();
          }
        }}
      >
        <DialogContent
          onInteractOutside={(e) => {
            const target = e.target as HTMLElement | null;
            if (target?.closest(".pac-container")) {
              e.preventDefault();
            }
          }}
        >
          <DialogHeader>
            <DialogTitle>{t("clients.editTitle")}</DialogTitle>
            <DialogDescription>{t("clients.editDescription")}</DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              update.mutate();
            }}
          >
            {update.isError && (
              <Alert variant="destructive">
                <AlertDescription>{getErrorMessage(update.error)}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              <Label htmlFor="edit-businessName">{t("clients.businessName")}</Label>
              <Input
                id="edit-businessName"
                value={form.businessName}
                onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-businessStoreId">{t("clients.businessStoreId")}</Label>
              <Input
                id="edit-businessStoreId"
                value={form.businessStoreId}
                onChange={(e) => setForm({ ...form, businessStoreId: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label>{t("common.address")}</Label>
              <AddressAutocomplete
                value={editAddress}
                onChange={setEditAddress}
                placeholder={t("address.dialogPlaceholder")}
              />
              {(editAddress.city ||
                editAddress.state ||
                editAddress.zipCode ||
                editAddress.country) && (
                <p className="text-xs text-muted-foreground">
                  {formatSiteLine(editAddress)}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-pointOfContactName">{t("clients.pointOfContact")}</Label>
              <Input
                id="edit-pointOfContactName"
                value={form.pointOfContactName}
                onChange={(e) => setForm({ ...form, pointOfContactName: e.target.value })}
                required
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="edit-phoneNumber">{t("common.phoneNumber")}</Label>
                <Input
                  id="edit-phoneNumber"
                  value={form.phoneNumber}
                  onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-email">{t("common.email")}</Label>
                <Input
                  id="edit-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>{t("clients.preferredPaymentMethod")}</Label>
                <Select
                  value={form.preferredPaymentMethod}
                  onValueChange={(value) =>
                    setForm({
                      ...form,
                      preferredPaymentMethod: value as "cash" | "card" | "money_order",
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cash">{t("common.cash")}</SelectItem>
                    <SelectItem value="card">{t("common.card")}</SelectItem>
                    <SelectItem value="money_order">{t("common.moneyOrder")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-paymentPreference">{t("clients.paymentPreference")}</Label>
                <Input
                  id="edit-paymentPreference"
                  value={form.paymentPreference}
                  onChange={(e) => setForm({ ...form, paymentPreference: e.target.value })}
                  required
                />
              </div>
            </div>

            <Button
              type="submit"
              className="w-full"
              disabled={update.isPending || !editAddress.address.trim()}
            >
              {update.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {t("common.saveChanges")}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

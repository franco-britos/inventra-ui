import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Plus, Loader2, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AddressAutocomplete,
  emptyAddress,
  type AddressFields,
} from "@/components/address-autocomplete";
import { useAuthStore } from "@/stores/auth-store";
import { sitesApi } from "@/lib/api";
import { getErrorMessage } from "@/hooks/use-auth";
import { formatSiteLine } from "@/lib/format";

export default function SitesPage() {
  const { t } = useTranslation();
  const companyId = useAuthStore((s) => s.companyId)!;
  const role = useAuthStore((s) => s.employeeRole);
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);

  const sites = useQuery({
    queryKey: ["sites", companyId],
    queryFn: () => sitesApi.list(companyId),
  });

  const [addressFields, setAddressFields] = useState<AddressFields>({
    ...emptyAddress,
  });
  const [siteType, setSiteType] = useState<"warehouse" | "store" | "vehicle">(
    "warehouse"
  );
  const [vin, setVin] = useState("");
  const [licensePlate, setLicensePlate] = useState("");
  const [shortDescription, setShortDescription] = useState("");

  const create = useMutation({
    mutationFn: () =>
      sitesApi.create(companyId, {
        address:
          siteType === "vehicle"
            ? `Vehicle ${vin.trim()}`
            : addressFields.address,
        unit: siteType === "vehicle" ? undefined : addressFields.unit || undefined,
        city: siteType === "vehicle" ? undefined : addressFields.city || undefined,
        state: siteType === "vehicle" ? undefined : addressFields.state || undefined,
        zipCode:
          siteType === "vehicle" ? undefined : addressFields.zipCode || undefined,
        country:
          siteType === "vehicle" ? undefined : addressFields.country || undefined,
        placeId: siteType === "vehicle" ? undefined : addressFields.placeId || undefined,
        vin: vin || undefined,
        licensePlate: licensePlate || undefined,
        shortDescription: shortDescription || undefined,
        siteType,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sites", companyId] });
      setAddressFields({ ...emptyAddress });
      setSiteType("warehouse");
      setVin("");
      setLicensePlate("");
      setShortDescription("");
      setDialogOpen(false);
    },
  });

  const canCreate = role === "owner" || role === "manager";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t("sites.title")}</h1>
          <p className="text-muted-foreground">
            {t("sites.description")}
          </p>
        </div>
        {canCreate && (
          <Dialog
            open={dialogOpen}
            onOpenChange={(open) => {
              setDialogOpen(open);
              if (!open) {
                setAddressFields({ ...emptyAddress });
                setSiteType("warehouse");
                setVin("");
                setLicensePlate("");
                setShortDescription("");
                create.reset();
              }
            }}
          >
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                {t("sites.add")}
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
                <DialogTitle>{t("sites.newTitle")}</DialogTitle>
                <DialogDescription>
                  {t("sites.newDescription")}
                </DialogDescription>
              </DialogHeader>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  create.mutate();
                }}
                className="space-y-4"
              >
                {create.isError && (
                  <Alert variant="destructive">
                    <AlertDescription>
                      {getErrorMessage(create.error)}
                    </AlertDescription>
                  </Alert>
                )}
                <div className="space-y-2">
                  <Label>{t("common.type")}</Label>
                  <Select
                    value={siteType}
                    onValueChange={(v) =>
                      setSiteType(v as "warehouse" | "store" | "vehicle")
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="warehouse">{t("common.warehouse")}</SelectItem>
                      <SelectItem value="store">{t("common.store")}</SelectItem>
                      <SelectItem value="vehicle">{t("common.vehicle")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {siteType !== "vehicle" && (
                  <div className="space-y-2">
                    <Label>{t("common.address")}</Label>
                    <AddressAutocomplete
                      value={addressFields}
                      onChange={setAddressFields}
                      placeholder={t("address.dialogPlaceholder")}
                    />
                  </div>
                )}
                {siteType === "vehicle" && (
                  <div className="space-y-3 rounded-lg border p-3">
                    <div className="space-y-2">
                      <Label htmlFor="vin">{t("sites.vin")}</Label>
                      <Input
                        id="vin"
                        value={vin}
                        onChange={(e) => setVin(e.target.value)}
                        placeholder={t("onboarding.vinPlaceholder")}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="licensePlate">{t("onboarding.licensePlate")}</Label>
                      <Input
                        id="licensePlate"
                        value={licensePlate}
                        onChange={(e) => setLicensePlate(e.target.value)}
                        placeholder={t("onboarding.licensePlatePlaceholder")}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="shortDescription">{t("onboarding.shortDescription")}</Label>
                      <Input
                        id="shortDescription"
                        value={shortDescription}
                        onChange={(e) => setShortDescription(e.target.value)}
                        placeholder={t("onboarding.shortDescriptionPlaceholder")}
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {t("onboarding.driverLater")}
                    </p>
                  </div>
                )}
                <Button
                  type="submit"
                  className="w-full"
                  disabled={
                    create.isPending ||
                    (siteType === "vehicle" && !vin.trim()) ||
                    (siteType !== "vehicle" && !addressFields.address.trim())
                  }
                >
                  {create.isPending && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  {t("sites.create")}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t("sites.all")}</CardTitle>
          <CardDescription>
            {t("sites.count", { count: sites.data?.data.length ?? 0 })}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {sites.isLoading ? (
            <div className="flex justify-center p-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : sites.data?.data.length === 0 ? (
            <p className="py-8 text-center text-muted-foreground">
              {t("sites.noneYet")}
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {sites.data?.data.map((site) => (
                <div
                  key={site.id}
                  className="flex items-start gap-3 rounded-lg border p-4"
                >
                  <MapPin className="mt-0.5 h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="font-medium">
                      {site.address}
                      {site.unit ? `, ${site.unit}` : ""}
                    </p>
                    {(site.city || site.state || site.zipCode) && (
                      <p className="text-sm text-muted-foreground">
                        {formatSiteLine(site)}
                      </p>
                    )}
                    <Badge variant="secondary" className="mt-1 capitalize">
                      {t(`common.${site.siteType}`, { defaultValue: site.siteType })}
                    </Badge>
                    {site.siteType === "vehicle" && (
                      <p className="mt-1 text-sm text-muted-foreground">
                        {t("sites.vin")}: {site.vin ?? "—"}
                        {site.licensePlate ? ` · ${t("sites.plate")}: ${site.licensePlate}` : ""}
                        {site.shortDescription ? ` · ${site.shortDescription}` : ""}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

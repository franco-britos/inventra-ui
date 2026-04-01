import { useState } from "react";
import { useNavigate } from "react-router";
import { useMutation } from "@tanstack/react-query";
import { Warehouse, Loader2, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AddressAutocomplete,
  emptyAddress,
  type AddressFields,
} from "@/components/address-autocomplete";
import { companiesApi } from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";
import { getErrorMessage } from "@/hooks/use-auth";

interface SiteEntry {
  addressFields: AddressFields;
  siteType: "warehouse" | "store" | "vehicle";
  vin: string;
  licensePlate: string;
  shortDescription: string;
}

export default function OnboardingPage() {
  const navigate = useNavigate();
  const setCompany = useAuthStore((s) => s.setCompany);

  const [companyName, setCompanyName] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [sites, setSites] = useState<SiteEntry[]>([
    {
      addressFields: { ...emptyAddress },
      siteType: "warehouse",
      vin: "",
      licensePlate: "",
      shortDescription: "",
    },
  ]);

  const createCompany = useMutation({
    mutationFn: () =>
      companiesApi.create({
        companyName,
        firstName,
        lastName,
        sites: sites
          .filter((site) =>
            site.siteType === "vehicle"
              ? site.vin.trim() !== ""
              : site.addressFields.address.trim() !== ""
          )
          .map((site) => ({
            address:
              site.siteType === "vehicle"
                ? `Vehicle ${site.vin.trim()}`
                : site.addressFields.address || undefined,
            unit:
              site.siteType === "vehicle"
                ? undefined
                : site.addressFields.unit || undefined,
            city:
              site.siteType === "vehicle"
                ? undefined
                : site.addressFields.city || undefined,
            state:
              site.siteType === "vehicle"
                ? undefined
                : site.addressFields.state || undefined,
            zipCode:
              site.siteType === "vehicle"
                ? undefined
                : site.addressFields.zipCode || undefined,
            country:
              site.siteType === "vehicle"
                ? undefined
                : site.addressFields.country || undefined,
            placeId:
              site.siteType === "vehicle"
                ? undefined
                : site.addressFields.placeId || undefined,
            vin: site.vin || undefined,
            licensePlate: site.licensePlate || undefined,
            shortDescription: site.shortDescription || undefined,
            siteType: site.siteType,
          })),
      }),
    onSuccess: (res) => {
      setCompany(res.data.company.id, res.data.employee.role);
      navigate("/dashboard");
    },
  });

  function addSite(siteType: "warehouse" | "vehicle" = "warehouse") {
    setSites([
      ...sites,
      {
        addressFields: { ...emptyAddress },
        siteType,
        vin: "",
        licensePlate: "",
        shortDescription: "",
      },
    ]);
  }

  function removeSite(index: number) {
    setSites(sites.filter((_, i) => i !== index));
  }

  function updateAddressFields(index: number, fields: AddressFields) {
    setSites(
      sites.map((site, i) =>
        i === index ? { ...site, addressFields: fields } : site
      )
    );
  }

  function updateSiteType(index: number, value: string) {
    setSites(
      sites.map((site, i) =>
        i === index
          ? { ...site, siteType: value as "warehouse" | "store" | "vehicle" }
          : site
      )
    );
  }

  function updateVehicleFields(
    index: number,
    patch: Partial<Pick<SiteEntry, "vin" | "licensePlate" | "shortDescription">>
  ) {
    setSites(
      sites.map((site, i) => (i === index ? { ...site, ...patch } : site))
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    createCompany.mutate();
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 px-4 py-8">
      <Card className="w-full max-w-lg">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-primary">
            <Warehouse className="h-6 w-6 text-primary-foreground" />
          </div>
          <CardTitle className="text-2xl">Set up your business</CardTitle>
          <CardDescription>
            Create your company, then add any physical sites (warehouses or
            stores) and any mobile sites (vehicles).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {createCompany.isError && (
              <Alert variant="destructive">
                <AlertDescription>
                  {getErrorMessage(createCompany.error)}
                </AlertDescription>
              </Alert>
            )}

            {/* Company info */}
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                Company
              </h3>
              <div className="space-y-2">
                <Label htmlFor="companyName">Company name</Label>
                <Input
                  id="companyName"
                  placeholder="Acme Inc."
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  required
                  autoFocus
                />
              </div>
            </div>

            {/* Owner info */}
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                Your details
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="firstName">First name</Label>
                  <Input
                    id="firstName"
                    placeholder="Jane"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lastName">Last name</Label>
                  <Input
                    id="lastName"
                    placeholder="Doe"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    required
                  />
                </div>
              </div>
            </div>

            {/* Sites */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                  Sites
                </h3>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => addSite("warehouse")}
                  >
                    <Plus className="mr-1 h-4 w-4" />
                    Add Physical
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => addSite("vehicle")}
                  >
                    <Plus className="mr-1 h-4 w-4" />
                    Add Mobile
                  </Button>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                Add physical sites as <span className="font-medium">Warehouse</span> or{" "}
                <span className="font-medium">Store</span>, and mobile sites as{" "}
                <span className="font-medium">Vehicle</span>. Vehicles do not need an
                address during onboarding.
              </p>

              {sites.map((site, i) => (
                <div
                  key={i}
                  className="space-y-3 rounded-lg border p-4"
                >
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-medium">
                      Site {i + 1}
                    </Label>
                    <div className="flex items-center gap-2">
                      <Select
                        value={site.siteType}
                        onValueChange={(v) => updateSiteType(i, v)}
                      >
                        <SelectTrigger className="w-32">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="warehouse">Warehouse</SelectItem>
                          <SelectItem value="store">Store</SelectItem>
                          <SelectItem value="vehicle">Vehicle</SelectItem>
                        </SelectContent>
                      </Select>
                      {sites.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => removeSite(i)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                  {site.siteType !== "vehicle" && (
                    <AddressAutocomplete
                      value={site.addressFields}
                      onChange={(fields) => updateAddressFields(i, fields)}
                    />
                  )}
                  {site.siteType === "vehicle" && (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="space-y-2 sm:col-span-2">
                        <Label>VIN</Label>
                        <Input
                          value={site.vin}
                          onChange={(e) =>
                            updateVehicleFields(i, { vin: e.target.value })
                          }
                          placeholder="Vehicle identification number"
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>License plate (optional)</Label>
                        <Input
                          value={site.licensePlate}
                          onChange={(e) =>
                            updateVehicleFields(i, { licensePlate: e.target.value })
                          }
                          placeholder="Plate number"
                        />
                      </div>
                      <div className="space-y-2 sm:col-span-2">
                        <Label>Short description (optional)</Label>
                        <Input
                          value={site.shortDescription}
                          onChange={(e) =>
                            updateVehicleFields(i, {
                              shortDescription: e.target.value,
                            })
                          }
                          placeholder="e.g. Downtown route vehicle"
                        />
                      </div>
                      <p className="text-xs text-muted-foreground sm:col-span-2">
                        You can assign a driver later from inside the app.
                      </p>
                    </div>
                  )}
                </div>
              ))}
              <p className="text-xs text-muted-foreground">
                You can always add more sites later.
              </p>
            </div>

            <Button
              type="submit"
              className="w-full"
              disabled={createCompany.isPending}
            >
              {createCompany.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Create company
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

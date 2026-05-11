import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import {
  Package,
  Warehouse,
  AlertTriangle,
  ArrowRightLeft,
  ShieldCheck,
  X,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/stores/auth-store";
import { reportsApi, inventoryApi, productsApi, mfaApi } from "@/lib/api";

export default function DashboardPage() {
  const { t } = useTranslation();
  const companyId = useAuthStore((s) => s.companyId)!;

  const products = useQuery({
    queryKey: ["products", companyId],
    queryFn: () => productsApi.list(companyId),
  });

  const inventory = useQuery({
    queryKey: ["inventory", companyId],
    queryFn: () => inventoryApi.list(companyId),
  });

  const lowStock = useQuery({
    queryKey: ["low-stock", companyId],
    queryFn: () => reportsApi.lowStock(companyId),
  });

  const recentTx = useQuery({
    queryKey: ["recent-transactions", companyId],
    queryFn: () => reportsApi.transactions(companyId, { limit: 5 }),
  });

  const totalProducts = products.data?.data.length ?? 0;
  const totalStock = inventory.data?.data.reduce((sum, i) => sum + i.quantity, 0) ?? 0;
  const lowStockCount = lowStock.data?.data.count ?? 0;
  const recentCount = recentTx.data?.data.summary.count ?? 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t("dashboard.title")}</h1>
        <p className="text-muted-foreground">
          {t("dashboard.description")}
        </p>
      </div>

      <MfaNudgeBanner />

      {/* Stats cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title={t("dashboard.products")}
          value={totalProducts}
          icon={Package}
          loading={products.isLoading}
          to="/products"
        />
        <StatCard
          title={t("dashboard.totalStock")}
          value={totalStock.toLocaleString()}
          icon={Warehouse}
          loading={inventory.isLoading}
          to="/inventory"
        />
        <StatCard
          title={t("dashboard.lowStockAlerts")}
          value={lowStockCount}
          icon={AlertTriangle}
          loading={lowStock.isLoading}
          variant={lowStockCount > 0 ? "destructive" : "default"}
          to="/reports?tab=lowstock"
        />
        <StatCard
          title={t("dashboard.recentTransactions")}
          value={recentCount}
          icon={ArrowRightLeft}
          loading={recentTx.isLoading}
          to="/transactions"
        />
      </div>

      {/* Low stock alerts */}
      {lowStock.data && lowStock.data.data.items.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              {t("dashboard.lowStockItems")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {lowStock.data.data.items.slice(0, 5).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-lg border p-3"
                >
                  <div>
                    <p className="font-medium">{item.product.productName}</p>
                    <p className="text-sm text-muted-foreground">
                      {item.product.sku} &middot; {item.site.address}
                    </p>
                  </div>
                  <Badge variant={item.quantity === 0 ? "destructive" : "secondary"}>
                    {t("dashboard.left", { count: item.quantity })}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent transactions */}
      {recentTx.data && recentTx.data.data.transactions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{t("dashboard.recentActivity")}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentTx.data.data.transactions.map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between rounded-lg border p-3"
                >
                  <div>
                    <p className="font-medium">
                      {tx.inventory.product.productName}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {tx.inventory.site.address}
                    </p>
                  </div>
                  <div className="text-right">
                    <Badge
                      variant={
                        tx.quantityChange > 0 ? "default" : "secondary"
                      }
                    >
                      {tx.quantityChange > 0 ? "+" : ""}
                      {tx.quantityChange}
                    </Badge>
                    <p className="mt-1 text-xs text-muted-foreground capitalize">
                      {t(`reports.${tx.transactionType}`, { defaultValue: tx.transactionType })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

const MFA_BANNER_DISMISSED_KEY = "inventra-mfa-banner-dismissed";

function MfaNudgeBanner() {
  const { t } = useTranslation();
  const [dismissed, setDismissed] = useState(
    () => localStorage.getItem(MFA_BANNER_DISMISSED_KEY) === "true"
  );

  const { data: mfaStatus, isLoading } = useQuery({
    queryKey: ["mfa-status"],
    queryFn: () => mfaApi.status().then((r) => r.data),
    enabled: !dismissed,
  });

  if (dismissed || isLoading) return null;
  if (mfaStatus?.totpEnabled || mfaStatus?.emailEnabled) return null;

  function handleDismiss() {
    localStorage.setItem(MFA_BANNER_DISMISSED_KEY, "true");
    setDismissed(true);
  }

  return (
    <div className="relative flex items-center gap-4 rounded-lg border border-primary/20 bg-primary/5 p-4 pr-10">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
        <ShieldCheck className="h-5 w-5 text-primary" />
      </div>
      <div className="flex-1">
        <p className="text-sm font-medium">
          {t("dashboard.mfaTitle")}
        </p>
        <p className="text-xs text-muted-foreground">
          {t("dashboard.mfaDescription")}
        </p>
      </div>
      <Link to="/settings">
        <Button size="sm" variant="outline">
          {t("dashboard.setUp")}
        </Button>
      </Link>
      <button
        onClick={handleDismiss}
        className="absolute top-1.5 right-1.5 rounded-sm p-1 text-muted-foreground opacity-70 hover:opacity-100 transition-opacity"
        aria-label={t("dashboard.dismiss")}
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

function StatCard({
  title,
  value,
  icon: Icon,
  loading,
  variant = "default",
  to,
}: {
  title: string;
  value: string | number;
  icon: React.ComponentType<{ className?: string }>;
  loading: boolean;
  variant?: "default" | "destructive";
  to: string;
}) {
  return (
    <Link to={to} className="group">
      <Card className="transition-colors group-hover:border-primary/40">
        <CardContent className="flex items-center gap-4 p-6">
          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-lg ${
              variant === "destructive"
                ? "bg-destructive/10 text-destructive"
                : "bg-primary/10 text-primary"
            }`}
          >
            <Icon className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <p className="text-2xl font-bold">
              {loading ? "..." : value}
            </p>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

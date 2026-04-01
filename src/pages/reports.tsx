import { useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { Loader2, AlertTriangle, BarChart3, ArrowRightLeft, FileDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { FilterCard, type FilterDef } from "@/components/filter-card";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useAuthStore } from "@/stores/auth-store";
import { reportsApi, sitesApi } from "@/lib/api";
import { formatSiteLine } from "@/lib/format";

type ReportTab = "stock" | "lowstock" | "transactions";
const VALID_TABS: ReportTab[] = ["stock", "lowstock", "transactions"];

export default function ReportsPage() {
  const companyId = useAuthStore((s) => s.companyId)!;
  const [searchParams, setSearchParams] = useSearchParams();
  const paramTab = searchParams.get("tab") as ReportTab | null;
  const [tab, setTabState] = useState<ReportTab>(
    paramTab && VALID_TABS.includes(paramTab) ? paramTab : "stock"
  );

  function setTab(t: ReportTab) {
    setTabState(t);
    setSearchParams(t === "stock" ? {} : { tab: t }, { replace: true });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Reports</h1>
        <p className="text-muted-foreground">
          Insights into your inventory data.
        </p>
      </div>

      {/* Tab switcher */}
      <div className="flex gap-2">
        <TabButton
          active={tab === "stock"}
          onClick={() => setTab("stock")}
          icon={BarChart3}
          label="Stock by Site"
        />
        <TabButton
          active={tab === "lowstock"}
          onClick={() => setTab("lowstock")}
          icon={AlertTriangle}
          label="Low Stock"
        />
        <TabButton
          active={tab === "transactions"}
          onClick={() => setTab("transactions")}
          icon={ArrowRightLeft}
          label="Transaction History"
        />
      </div>

      {tab === "stock" && <StockBySite companyId={companyId} />}
      {tab === "lowstock" && <LowStockReport companyId={companyId} />}
      {tab === "transactions" && <TransactionHistory companyId={companyId} />}
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon: Icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
        active
          ? "bg-primary text-primary-foreground"
          : "bg-muted text-muted-foreground hover:text-foreground"
      }`}
    >
      <Icon className="h-4 w-4" />
      {label}
    </button>
  );
}

// ── Stock by Site ─────────────────────────────────────────────────

function StockBySite({ companyId }: { companyId: string }) {
  const report = useQuery({
    queryKey: ["report-stock-by-site", companyId],
    queryFn: () => reportsApi.stockBySite(companyId),
  });

  if (report.isLoading) return <LoadingSpinner />;

  return (
    <div className="space-y-4">
      {report.data?.data.map((group) => (
        <Card key={group.site.id}>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg">
                  {group.site.address}
                </CardTitle>
                <CardDescription>
                  {formatSiteLine(group.site) && (
                    <span>{formatSiteLine(group.site)} &middot; </span>
                  )}
                  <span className="capitalize">{group.site.siteType}</span>
                </CardDescription>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold">
                  {group.totalItems.toLocaleString()} units
                </p>
                <p className="text-sm text-muted-foreground">
                  ${group.totalValue.toLocaleString()}
                </p>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>SKU</TableHead>
                  <TableHead className="text-right">Qty</TableHead>
                  <TableHead className="text-right">Value</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {group.items.map((item) => (
                  <TableRow key={item.product.id}>
                    <TableCell className="font-medium">
                      {item.product.productName}
                    </TableCell>
                    <TableCell className="font-mono text-sm">
                      {item.product.sku}
                    </TableCell>
                    <TableCell className="text-right">{item.quantity}</TableCell>
                    <TableCell className="text-right">
                      ${item.value.toFixed(2)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ))}
      {report.data?.data.length === 0 && (
        <p className="py-8 text-center text-muted-foreground">
          No inventory data yet.
        </p>
      )}
    </div>
  );
}

// ── Low Stock ─────────────────────────────────────────────────────

function LowStockReport({ companyId }: { companyId: string }) {
  const [filters, setFilters] = useState<Record<string, string | undefined>>(
    {}
  );

  const sites = useQuery({
    queryKey: ["sites", companyId],
    queryFn: () => sitesApi.list(companyId),
  });

  const filterDefs = useMemo<FilterDef[]>(
    () => [
      {
        key: "siteId",
        label: "Site",
        allLabel: "All sites",
        width: "w-[200px]",
        options:
          sites.data?.data.map((site) => ({
            value: site.id,
            label: site.address,
          })) ?? [],
      },
      {
        type: "input",
        key: "threshold",
        label: "Threshold override",
        inputType: "number",
        placeholder: "Per product",
        min: "0",
        max: "99999",
        step: "1",
        width: "w-[130px]",
      },
    ],
    [sites.data]
  );

  const threshold = filters.threshold ? parseInt(filters.threshold) : undefined;

  const report = useQuery({
    queryKey: ["report-low-stock", companyId, threshold, filters.siteId],
    queryFn: () =>
      reportsApi.lowStock(companyId, threshold, filters.siteId),
  });

  return (
    <div className="space-y-4">
      <FilterCard
        filters={filterDefs}
        values={filters}
        onChange={(key, value) =>
          setFilters((prev) => ({ ...prev, [key]: value }))
        }
      />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-destructive" />
            Low Stock Items
          </CardTitle>
          <CardDescription>
            {report.data?.data.count ?? 0} item
            {(report.data?.data.count ?? 0) !== 1 && "s"} at or below{" "}
            {threshold != null
              ? `${threshold} units (global override)`
              : "each product\u2019s alert threshold"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {report.isLoading ? (
            <LoadingSpinner />
          ) : report.data?.data.items.length === 0 ? (
            <p className="py-8 text-center text-muted-foreground">
              No low stock items. Everything looks good!
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>SKU</TableHead>
                  <TableHead>Site</TableHead>
                  <TableHead className="text-right">Threshold</TableHead>
                  <TableHead className="text-right">Quantity</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {report.data?.data.items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">
                      {item.product.productName}
                    </TableCell>
                    <TableCell className="font-mono text-sm">
                      {item.product.sku}
                    </TableCell>
                    <TableCell>{item.site.address}</TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {threshold ?? item.product.lowStockThreshold}
                    </TableCell>
                    <TableCell className="text-right">
                      <Badge
                        variant={
                          item.quantity === 0 ? "destructive" : "secondary"
                        }
                      >
                        {item.quantity}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// ── Transaction History ───────────────────────────────────────────

const TRANSACTION_TYPE_OPTIONS = [
  { value: "purchase", label: "Purchase" },
  { value: "sale", label: "Sale" },
  { value: "adjustment", label: "Adjustment" },
  { value: "return", label: "Return" },
  { value: "transfer", label: "Transfer" },
];

function TransactionHistory({ companyId }: { companyId: string }) {
  const [filters, setFilters] = useState<Record<string, string | undefined>>(
    {}
  );
  const debouncedProductName = useDebouncedValue(filters.productName, 300);
  const debouncedTransactionId = useDebouncedValue(filters.transactionId, 300);

  const sites = useQuery({
    queryKey: ["sites", companyId],
    queryFn: () => sitesApi.list(companyId),
  });

  const filterDefs = useMemo<FilterDef[]>(
    () => [
      {
        key: "siteId",
        label: "Site",
        allLabel: "All sites",
        width: "w-[200px]",
        options:
          sites.data?.data.map((site) => ({
            value: site.id,
            label: site.address,
          })) ?? [],
      },
      {
        key: "type",
        label: "Type",
        allLabel: "All types",
        width: "w-[160px]",
        options: TRANSACTION_TYPE_OPTIONS,
      },
      {
        type: "input",
        key: "productName",
        label: "Product Name",
        placeholder: "Search product",
        width: "w-[220px]",
      },
      {
        type: "input",
        key: "from",
        label: "From",
        inputType: "text",
        placeholder: "YYYY-MM-DD",
        width: "w-[150px]",
      },
      {
        type: "input",
        key: "to",
        label: "To",
        inputType: "text",
        placeholder: "YYYY-MM-DD",
        width: "w-[150px]",
      },
      {
        type: "input",
        key: "transactionId",
        label: "Transaction ID",
        placeholder: "Single transaction UUID",
        width: "w-[260px]",
      },
    ],
    [sites.data]
  );

  const fromParam =
    filters.from && /^\d{4}-\d{2}-\d{2}$/.test(filters.from)
      ? `${filters.from}T00:00:00.000Z`
      : undefined;
  const toParam =
    filters.to && /^\d{4}-\d{2}-\d{2}$/.test(filters.to)
      ? `${filters.to}T23:59:59.999Z`
      : undefined;

  const report = useQuery({
    queryKey: [
      "report-transactions",
      companyId,
      filters.siteId,
      filters.type,
      debouncedProductName,
      fromParam,
      toParam,
      debouncedTransactionId,
    ],
    queryFn: () =>
      reportsApi.transactions(companyId, {
        transactionId: debouncedTransactionId,
        type: filters.type,
        siteId: filters.siteId,
        productName: debouncedProductName,
        from: fromParam,
        to: toParam,
        limit: 50,
      }),
  });

  const hasActiveFilters = Object.values(filters).some(Boolean);
  const summary = useMemo(() => {
    const apiSummary = report.data?.data.summary;
    const txs = report.data?.data.transactions ?? [];

    // Backward-compatible fallback: derive metrics from rows if API doesn't send them yet.
    const fallbackCount = txs.length;
    const fallbackTotalIn = txs
      .filter((tx) => tx.quantityChange > 0)
      .reduce((sum, tx) => sum + tx.quantityChange, 0);
    const fallbackTotalOut = txs
      .filter((tx) => tx.quantityChange < 0)
      .reduce((sum, tx) => sum + Math.abs(tx.quantityChange), 0);
    const fallbackRevenue = txs
      .filter((tx) => tx.transactionType === "sale" && tx.unitCost != null)
      .reduce((sum, tx) => sum + Math.abs(tx.quantityChange) * Number(tx.unitCost), 0);
    const fallbackPurchaseCost = txs
      .filter((tx) => tx.transactionType === "sale")
      .reduce((sum, tx) => {
        if (tx.cogsAmount != null) return sum + Number(tx.cogsAmount);
        if (tx.costBasisUnitCost != null) {
          return sum + Math.abs(tx.quantityChange) * Number(tx.costBasisUnitCost);
        }
        return sum;
      }, 0);

    const count = apiSummary?.count ?? fallbackCount;
    const totalIn = apiSummary?.totalIn ?? fallbackTotalIn;
    const totalOut = apiSummary?.totalOut ?? fallbackTotalOut;
    const netStockChange = apiSummary?.netStockChange ?? totalIn - totalOut;
    const revenue = apiSummary?.revenue ?? fallbackRevenue;
    const purchaseCost = apiSummary?.purchaseCost ?? fallbackPurchaseCost;
    const grossProfit = apiSummary?.grossProfit ?? revenue - purchaseCost;

    return {
      count,
      totalIn,
      totalOut,
      netStockChange,
      revenue: Math.round(revenue * 100) / 100,
      purchaseCost: Math.round(purchaseCost * 100) / 100,
      grossProfit: Math.round(grossProfit * 100) / 100,
    };
  }, [report.data]);

  function toCurrency(value: number) {
    return `$${value.toFixed(2)}`;
  }

  function csvEscape(value: string | number | null | undefined) {
    const raw = value == null ? "" : String(value);
    if (raw.includes(",") || raw.includes("\"") || raw.includes("\n")) {
      return `"${raw.replace(/"/g, "\"\"")}"`;
    }
    return raw;
  }

  function exportCsv() {
    if (!report.data) return;
    const { transactions } = report.data.data;

    const lines: string[] = [];
    lines.push("Transaction Report");
    lines.push(`Generated At,${new Date().toISOString()}`);
    lines.push(`Count,${summary.count}`);
    lines.push(`Total In,${summary.totalIn}`);
    lines.push(`Total Out,${summary.totalOut}`);
    lines.push(`Net Stock Change,${summary.netStockChange}`);
    lines.push(`Revenue,${summary.revenue.toFixed(2)}`);
    lines.push(`COGS,${summary.purchaseCost.toFixed(2)}`);
    lines.push(`Gross Profit,${summary.grossProfit.toFixed(2)}`);
    lines.push("");
    lines.push(
      [
        "Transaction ID",
        "Date",
        "Type",
        "Product",
        "SKU",
        "Client",
        "Site",
        "Quantity Change",
        "Unit Price",
        "Reference",
      ].join(",")
    );

    for (const tx of transactions) {
      lines.push(
        [
          csvEscape(tx.id),
          csvEscape(new Date(tx.createdAt).toISOString()),
          csvEscape(tx.transactionType),
          csvEscape(tx.inventory.product.productName),
          csvEscape(tx.inventory.product.sku),
          csvEscape(
            tx.client
              ? `${tx.client.businessStoreId} - ${tx.client.businessName}`
              : ""
          ),
          csvEscape(tx.inventory.site.address),
          csvEscape(tx.quantityChange),
          csvEscape(tx.unitCost != null ? Number(tx.unitCost).toFixed(2) : ""),
          csvEscape(tx.reference),
        ].join(",")
      );
    }

    const blob = new Blob([lines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `transaction-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function exportPdf() {
    if (!report.data) return;

    const [{ jsPDF }, { default: autoTable }] = await Promise.all([
      import("jspdf"),
      import("jspdf-autotable"),
    ]);

    const { transactions } = report.data.data;
    const doc = new jsPDF({ orientation: "landscape" });

    doc.setFontSize(14);
    doc.text("Transaction Report", 14, 16);
    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 22);
    doc.text(
      `Count: ${summary.count} | Net Stock: ${summary.netStockChange} | Revenue: ${toCurrency(
        summary.revenue
      )} | COGS: ${toCurrency(summary.purchaseCost)} | Gross Profit: ${toCurrency(
        summary.grossProfit
      )}`,
      14,
      28
    );

    autoTable(doc, {
      startY: 34,
      head: [[
        "Transaction ID",
        "Date",
        "Type",
        "Product",
        "SKU",
        "Client",
        "Site",
        "Qty",
        "Unit Price",
        "Reference",
      ]],
      body: transactions.map((tx) => [
        tx.id,
        new Date(tx.createdAt).toLocaleDateString(),
        tx.transactionType,
        tx.inventory.product.productName,
        tx.inventory.product.sku,
        tx.client
          ? `${tx.client.businessStoreId} - ${tx.client.businessName}`
          : "-",
        tx.inventory.site.address,
        String(tx.quantityChange),
        tx.unitCost != null ? toCurrency(Number(tx.unitCost)) : "-",
        tx.reference ?? "-",
      ]),
      styles: { fontSize: 8 },
      headStyles: { fillColor: [30, 41, 59] },
    });

    doc.save(`transaction-report-${new Date().toISOString().slice(0, 10)}.pdf`);
  }

  return (
    <div className="space-y-4">
      <FilterCard
        filters={filterDefs}
        values={filters}
        onChange={(key, value) =>
          setFilters((prev) => ({ ...prev, [key]: value }))
        }
      />

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <CardTitle>Transaction History</CardTitle>
              {report.data && (
                <CardDescription>
                  {summary.count} transactions in range
                </CardDescription>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={exportCsv}
                disabled={!report.data || report.data.data.transactions.length === 0}
              >
                <FileDown className="mr-2 h-4 w-4" />
                Export CSV
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={exportPdf}
                disabled={!report.data || report.data.data.transactions.length === 0}
              >
                <FileDown className="mr-2 h-4 w-4" />
                Export PDF
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {report.data && (
            <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription title="Sum of sale transaction amounts (quantity sold × sale unit price) for the current filters/date range.">
                    Revenue
                  </CardDescription>
                  <CardTitle className="text-lg">
                    ${summary.revenue.toFixed(2)}
                  </CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription title="Cost of goods sold for sold units in the current filters/date range, using weighted-average cost captured at sale time.">
                    COGS
                  </CardDescription>
                  <CardTitle className="text-lg">
                    ${summary.purchaseCost.toFixed(2)}
                  </CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription title="Revenue minus COGS for the currently displayed report scope.">
                    Gross Profit
                  </CardDescription>
                  <CardTitle
                    className={`text-lg ${
                      summary.grossProfit >= 0
                        ? "text-green-600"
                        : "text-red-600"
                    }`}
                  >
                    ${summary.grossProfit.toFixed(2)}
                  </CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription title="Total quantity in minus total quantity out for the current filters/date range.">
                    Net Stock Change
                  </CardDescription>
                  <CardTitle className="text-lg">
                    {summary.netStockChange > 0 ? "+" : ""}
                    {summary.netStockChange}
                  </CardTitle>
                </CardHeader>
              </Card>
            </div>
          )}
          {report.isLoading ? (
            <LoadingSpinner />
          ) : report.data?.data.transactions.length === 0 ? (
            <p className="py-8 text-center text-muted-foreground">
              {hasActiveFilters
                ? "No transactions match the selected filters."
                : "No transactions found."}
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Site</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Change in Inventory</TableHead>
                  <TableHead className="text-right">Unit Price</TableHead>
                  <TableHead className="hidden sm:table-cell">
                    Date
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {report.data?.data.transactions.map((tx) => (
                  <TableRow key={tx.id}>
                    <TableCell className="font-medium">
                      {tx.inventory.product.productName}
                    </TableCell>
                    <TableCell>
                      {tx.client
                        ? `${tx.client.businessStoreId} - ${tx.client.businessName}`
                        : "—"}
                    </TableCell>
                    <TableCell>{tx.inventory.site.address}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">
                        {tx.transactionType}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <span
                        className={
                          tx.quantityChange > 0
                            ? "text-green-600"
                            : "text-red-600"
                        }
                      >
                        {tx.quantityChange > 0 ? "+" : ""}
                        {tx.quantityChange}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      {tx.unitCost != null
                        ? `$${Number(tx.unitCost).toFixed(2)}`
                        : "—"}
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground sm:table-cell">
                      {new Date(tx.createdAt).toLocaleDateString()}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function LoadingSpinner() {
  return (
    <div className="flex justify-center p-8">
      <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
    </div>
  );
}

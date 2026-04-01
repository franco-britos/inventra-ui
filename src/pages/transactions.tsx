import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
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

const TRANSACTION_TYPE_OPTIONS = [
  { value: "purchase", label: "Purchase" },
  { value: "sale", label: "Sale" },
  { value: "adjustment", label: "Adjustment" },
  { value: "return", label: "Return" },
  { value: "transfer", label: "Transfer" },
];

export default function TransactionsPage() {
  const companyId = useAuthStore((s) => s.companyId)!;
  const [filters, setFilters] = useState<Record<string, string | undefined>>({});
  const debouncedProductName = useDebouncedValue(filters.productName, 300);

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
    ],
    [sites.data]
  );

  const report = useQuery({
    queryKey: ["transactions-page", companyId, filters.siteId, filters.type, debouncedProductName],
    queryFn: () =>
      reportsApi.transactions(companyId, {
        limit: 100,
        siteId: filters.siteId,
        type: filters.type,
        productName: debouncedProductName,
      }),
  });

  const hasActiveFilters = Object.values(filters).some(Boolean);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Transactions</h1>
        <p className="text-muted-foreground">
          Full history of inventory movements.
        </p>
      </div>

      <FilterCard
        filters={filterDefs}
        values={filters}
        onChange={(key, value) =>
          setFilters((prev) => ({ ...prev, [key]: value }))
        }
      />

      {report.data && (
        <div className="grid gap-4 sm:grid-cols-3">
          <StatBlock
            label="Total Transactions"
            value={report.data.data.summary.count}
          />
          <StatBlock
            label="Units In"
            value={`+${report.data.data.summary.totalIn}`}
            className="text-green-600"
          />
          <StatBlock
            label="Units Out"
            value={`-${report.data.data.summary.totalOut}`}
            className="text-red-600"
          />
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>All Transactions</CardTitle>
          <CardDescription>
            Most recent 100 transactions
          </CardDescription>
        </CardHeader>
        <CardContent>
          {report.isLoading ? (
            <div className="flex justify-center p-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : report.data?.data.transactions.length === 0 ? (
            <p className="py-8 text-center text-muted-foreground">
              {hasActiveFilters
                ? "No transactions match the selected filters."
                : "No transactions yet."}
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Site</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Change</TableHead>
                  <TableHead className="text-right">Unit Price</TableHead>
                  <TableHead className="hidden sm:table-cell">By</TableHead>
                  <TableHead className="hidden md:table-cell">
                    Reference
                  </TableHead>
                  <TableHead>Date</TableHead>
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
                            ? "text-green-600 font-medium"
                            : "text-red-600 font-medium"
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
                    <TableCell className="hidden sm:table-cell">
                      {tx.employee
                        ? `${tx.employee.firstName} ${tx.employee.lastName}`
                        : "—"}
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground md:table-cell">
                      {tx.reference ?? "—"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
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

function StatBlock({
  label,
  value,
  className,
}: {
  label: string;
  value: string | number;
  className?: string;
}) {
  return (
    <Card>
      <CardContent className="p-6">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className={`text-2xl font-bold ${className ?? ""}`}>{value}</p>
      </CardContent>
    </Card>
  );
}

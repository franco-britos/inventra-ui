// ── Auth ──────────────────────────────────────────────────────────

export interface User {
  id: string;
  email: string;
  createdAt?: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
  employee: { companyId: string; role: string } | null;
}

export interface MfaChallengeResponse {
  mfaRequired: true;
  mfaToken: string;
  methods: ("totp" | "email")[];
}

export type LoginResponse = AuthResponse | MfaChallengeResponse;

export interface MfaStatus {
  totpEnabled: boolean;
  emailEnabled: boolean;
}

export interface TotpSetupResponse {
  uri: string;
}

export interface RefreshResponse {
  accessToken: string;
}

// ── Company ───────────────────────────────────────────────────────

export interface Company {
  id: string;
  companyName: string;
  createdAt: string;
  updatedAt: string;
  _count?: {
    sites: number;
    employees: number;
    products: number;
  };
}

export interface Employee {
  id: string;
  firstName: string;
  lastName: string;
  role: "owner" | "manager" | "staff";
}

export interface CreateCompanyResponse {
  company: Company;
  employee: Employee;
  sites: Site[];
}

// ── Site ──────────────────────────────────────────────────────────

export interface Site {
  id: string;
  address: string;
  unit: string | null;
  city: string | null;
  state: string | null;
  zipCode: string | null;
  country: string | null;
  placeId: string | null;
  vin: string | null;
  driverName: string | null;
  licensePlate: string | null;
  shortDescription: string | null;
  siteType: "warehouse" | "store" | "vehicle";
  createdAt: string;
  updatedAt: string;
}

// ── Client ────────────────────────────────────────────────────────

export interface Client {
  id: string;
  businessName: string;
  businessStoreId: string;
  address: string;
  pointOfContactName: string;
  phoneNumber: string;
  email: string;
  preferredPaymentMethod: "cash" | "card" | "money_order";
  paymentPreference: string;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedClientsResponse {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasPrev: boolean;
  hasNext: boolean;
  items: Client[];
}

// ── Product ───────────────────────────────────────────────────────

export interface Product {
  id: string;
  productName: string;
  sku: string;
  price: string;
  description?: string | null;
  lowStockThreshold: number;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

// ── Inventory ─────────────────────────────────────────────────────

export interface InventoryItem {
  id: string;
  quantity: number;
  createdAt: string;
  updatedAt: string;
  product: Pick<Product, "id" | "productName" | "sku" | "price">;
  site: Pick<Site, "id" | "address" | "siteType">;
}

export interface InventoryTransaction {
  id: string;
  transactionType: string;
  quantityChange: number;
  unitCost: string | null;
  costBasisUnitCost?: string | null;
  cogsAmount?: string | null;
  reference: string | null;
  notes: string | null;
  createdAt: string;
  client?: Pick<Client, "id" | "businessName" | "businessStoreId"> | null;
}

export interface InventoryMutationResponse {
  inventory: InventoryItem;
  transaction: InventoryTransaction;
}

// ── Reports ───────────────────────────────────────────────────────

export interface StockBySiteGroup {
  site: Pick<
    Site,
    "id" | "address" | "city" | "state" | "zipCode" | "country" | "siteType"
  >;
  items: {
    product: Pick<Product, "id" | "productName" | "sku" | "price">;
    quantity: number;
    value: number;
  }[];
  totalItems: number;
  totalValue: number;
}

export interface TransactionHistoryResponse {
  summary: {
    count: number;
    totalIn: number;
    totalOut: number;
    netStockChange: number;
    revenue: number;
    purchaseCost: number;
    grossProfit: number;
  };
  transactions: (InventoryTransaction & {
    inventory: {
      product: Pick<Product, "id" | "productName" | "sku">;
      site: Pick<Site, "id" | "address">;
    };
    employee: { id: string; firstName: string; lastName: string } | null;
    client?: Pick<Client, "id" | "businessName" | "businessStoreId"> | null;
  })[];
}

export interface LowStockItem {
  id: string;
  quantity: number;
  updatedAt: string;
  product: Pick<Product, "id" | "productName" | "sku" | "price" | "lowStockThreshold">;
  site: Pick<
    Site,
    "id" | "address" | "unit" | "city" | "state" | "zipCode" | "country" | "siteType"
  >;
}

export interface LowStockResponse {
  threshold: number | null;
  count: number;
  items: LowStockItem[];
}

// ── Invites ───────────────────────────────────────────────────────

export interface Invite {
  id: string;
  email: string;
  role: "manager" | "staff";
  firstName: string;
  lastName: string;
  token: string;
  expiresAt: string;
}

// ── API Error ─────────────────────────────────────────────────────

export interface ApiError {
  error?: string;
  errors?: Record<string, string>;
}

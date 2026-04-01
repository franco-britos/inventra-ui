import api from "./api-client";
import type {
  AuthResponse,
  LoginResponse,
  MfaStatus,
  TotpSetupResponse,
  Company,
  CreateCompanyResponse,
  Site,
  Client,
  PaginatedClientsResponse,
  Product,
  InventoryItem,
  InventoryMutationResponse,
  StockBySiteGroup,
  TransactionHistoryResponse,
  LowStockResponse,
  Invite,
} from "@/types/api";

// ── Auth ──────────────────────────────────────────────────────────

export const authApi = {
  register: (email: string, password: string) =>
    api.post<AuthResponse>("/auth/register", { email, password }),

  login: (email: string, password: string) =>
    api.post<LoginResponse>("/auth/login", { email, password }),

  mfaVerify: (mfaToken: string, code: string, method: "totp" | "email") =>
    api.post<AuthResponse>("/auth/mfa/verify", { mfaToken, code, method }),

  mfaSendEmailCode: (mfaToken: string) =>
    api.post<{ message: string }>("/auth/mfa/send-email-code", { mfaToken }),

  forgotPassword: (email: string) =>
    api.post<{ message: string }>("/auth/forgot-password", { email }),

  resetPassword: (token: string, password: string) =>
    api.post<{ message: string }>("/auth/reset-password", { token, password }),

  reauth: (password: string) =>
    api.post<{ reauthToken: string }>("/auth/reauth", { password }),
};

// ── MFA Management ───────────────────────────────────────────────

export const mfaApi = {
  status: () => api.get<MfaStatus>("/mfa/status"),

  totpSetup: (reauthToken: string) =>
    api.post<TotpSetupResponse>("/mfa/totp/setup", undefined, {
      headers: { "X-Reauth-Token": reauthToken },
    }),

  totpConfirm: (code: string, reauthToken: string) =>
    api.post<{ message: string }>(
      "/mfa/totp/confirm",
      { code },
      { headers: { "X-Reauth-Token": reauthToken } }
    ),

  totpDisable: (reauthToken: string) =>
    api.delete<{ message: string }>("/mfa/totp", {
      headers: { "X-Reauth-Token": reauthToken },
    }),

  emailEnable: (reauthToken: string) =>
    api.post<{ message: string }>("/mfa/email/enable", undefined, {
      headers: { "X-Reauth-Token": reauthToken },
    }),

  emailConfirm: (code: string, reauthToken: string) =>
    api.post<{ message: string }>(
      "/mfa/email/confirm",
      { code },
      { headers: { "X-Reauth-Token": reauthToken } }
    ),

  emailDisable: (reauthToken: string) =>
    api.delete<{ message: string }>("/mfa/email", {
      headers: { "X-Reauth-Token": reauthToken },
    }),
};

// ── Companies ─────────────────────────────────────────────────────

export const companiesApi = {
  list: () => api.get<Company[]>("/companies"),

  get: (id: string) => api.get<Company>(`/companies/${id}`),

  create: (data: {
    companyName: string;
    firstName: string;
    lastName: string;
    sites?: SiteInput[];
  }) => api.post<CreateCompanyResponse>("/companies", data),
};

// ── Sites ─────────────────────────────────────────────────────────

const co = (companyId: string) => `/companies/${companyId}`;

export interface SiteInput {
  address?: string;
  unit?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  country?: string;
  placeId?: string;
  vin?: string;
  driverName?: string;
  licensePlate?: string;
  shortDescription?: string;
  siteType: "warehouse" | "store" | "vehicle";
}

export const sitesApi = {
  list: (companyId: string) =>
    api.get<Site[]>(`${co(companyId)}/sites`),

  create: (companyId: string, data: SiteInput) =>
    api.post<Site>(`${co(companyId)}/sites`, data),
};

// ── Clients ───────────────────────────────────────────────────────

export interface ClientInput {
  businessName: string;
  businessStoreId: string;
  address: string;
  pointOfContactName: string;
  phoneNumber: string;
  email: string;
  preferredPaymentMethod: "cash" | "card" | "money_order";
  paymentPreference: string;
}

export const clientsApi = {
  list: (
    companyId: string,
    opts?: { businessStoreId?: string; archived?: boolean }
  ) =>
    api.get<Client[]>(`${co(companyId)}/clients`, {
      params: {
        ...(opts?.businessStoreId ? { businessStoreId: opts.businessStoreId } : {}),
        ...(opts?.archived != null ? { archived: opts.archived } : {}),
      },
    }),

  create: (companyId: string, data: ClientInput) =>
    api.post<Client>(`${co(companyId)}/clients`, data),

  update: (
    companyId: string,
    clientId: string,
    data: Partial<ClientInput> & { archivedAt?: string | null }
  ) => api.patch<Client>(`${co(companyId)}/clients/${clientId}`, data),

  remove: (companyId: string, clientId: string) =>
    api.delete(`${co(companyId)}/clients/${clientId}`),

  listPaginated: (
    companyId: string,
    params?: {
      page?: number;
      limit?: number;
      q?: string;
      businessStoreId?: string;
      archived?: boolean;
    }
  ) =>
    api.get<PaginatedClientsResponse>(`${co(companyId)}/clients/paginated`, {
      params,
    }),
};

// ── Products ──────────────────────────────────────────────────────

export const productsApi = {
  list: (companyId: string, opts?: { archived?: boolean }) =>
    api.get<Product[]>(`${co(companyId)}/products`, {
      params: opts?.archived ? { archived: "true" } : {},
    }),

  create: (
    companyId: string,
    data: {
      productName: string;
      sku: string;
      price: number;
      description?: string;
      lowStockThreshold?: number;
    }
  ) => api.post<Product>(`${co(companyId)}/products`, data),

  update: (
    companyId: string,
    productId: string,
    data: {
      productName?: string;
      sku?: string;
      price?: number;
      description?: string;
      lowStockThreshold?: number;
      archivedAt?: string | null;
    }
  ) => api.patch<Product>(`${co(companyId)}/products/${productId}`, data),

  remove: (companyId: string, productId: string) =>
    api.delete(`${co(companyId)}/products/${productId}`),
};

// ── Inventory ─────────────────────────────────────────────────────

export const inventoryApi = {
  list: (companyId: string, siteId?: string) =>
    api.get<InventoryItem[]>(`${co(companyId)}/inventory`, {
      params: siteId ? { siteId } : {},
    }),

  receive: (
    companyId: string,
    data: {
      productId: string;
      siteId: string;
      quantity: number;
      unitCost?: number;
      reference?: string;
      notes?: string;
    }
  ) =>
    api.post<InventoryMutationResponse>(
      `${co(companyId)}/inventory/receive`,
      data
    ),

  sell: (
    companyId: string,
    data: {
      productId: string;
      siteId: string;
      clientId: string;
      quantity: number;
      unitCost?: number;
      reference?: string;
      notes?: string;
    }
  ) =>
    api.post<InventoryMutationResponse>(
      `${co(companyId)}/inventory/sale`,
      data
    ),

  adjust: (
    companyId: string,
    data: {
      productId: string;
      siteId: string;
      quantity: number;
      transactionType: "adjustment" | "return";
      reason?: string;
      notes?: string;
    }
  ) =>
    api.post<InventoryMutationResponse>(
      `${co(companyId)}/inventory/adjust`,
      data
    ),

  transfer: (
    companyId: string,
    data: {
      productId: string;
      fromSiteId: string;
      toSiteId: string;
      quantity: number;
      notes?: string;
    }
  ) =>
    api.post(`${co(companyId)}/inventory/transfer`, data),
};

// ── Reports ───────────────────────────────────────────────────────

export const reportsApi = {
  stockBySite: (companyId: string, siteId?: string) =>
    api.get<StockBySiteGroup[]>(
      `${co(companyId)}/reports/stock-by-site`,
      { params: siteId ? { siteId: siteId } : {} }
    ),

  transactions: (
    companyId: string,
    params?: {
      transactionId?: string;
      type?: string;
      from?: string;
      to?: string;
      productId?: string;
      productName?: string;
      siteId?: string;
      limit?: number;
    }
  ) =>
    api.get<TransactionHistoryResponse>(
      `${co(companyId)}/reports/transactions`,
      { params }
    ),

  lowStock: (companyId: string, threshold?: number, siteId?: string) =>
    api.get<LowStockResponse>(`${co(companyId)}/reports/low-stock`, {
      params: { ...(threshold != null && { threshold }), ...(siteId && { siteId }) },
    }),
};

// ── Invites ───────────────────────────────────────────────────────

export const invitesApi = {
  create: (
    companyId: string,
    data: {
      email: string;
      role: "manager" | "staff";
      firstName: string;
      lastName: string;
    }
  ) => api.post<Invite>(`${co(companyId)}/invites`, data),

  accept: (token: string) =>
    api.post(`/invites/${token}/accept`),
};

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ??
  (process.env.NODE_ENV === "production" ? "" : "http://localhost:4000")
).replace(/\/+$/, "");

type RequestOptions = Omit<RequestInit, "body"> & { body?: unknown };

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      ...(options.body === undefined ? {} : { "Content-Type": "application/json" }),
      ...options.headers
    },
    body: options.body === undefined ? undefined : JSON.stringify(options.body)
  });

  const text = await response.text();
  let payload: unknown;
  try {
    payload = text ? JSON.parse(text) : undefined;
  } catch {
    payload = text;
  }

  if (!response.ok) {
    const message =
      typeof payload === "object" &&
      payload !== null &&
      "message" in payload &&
      typeof payload.message === "string"
        ? payload.message
        : `Request failed (${response.status})`;
    throw new Error(message);
  }
  return payload as T;
}

export interface ModelPrice {
  inputPerMillion: string;
  outputPerMillion: string;
  cachePerMillion: string | null;
  currency: string;
  effectiveAt: string;
}

export interface Model {
  id: string;
  modelId: string;
  name: string;
  description: string | null;
  category: string | null;
  capabilities: string[];
  contextWindow: number | null;
  provider: { name: string; slug: string };
  prices: ModelPrice[];
}

export interface AuthUser {
  id: string;
  username: string;
  email: string;
  status?: string;
  emailVerifiedAt?: string | null;
  roleNames?: string[];
  permissions?: string[];
}

export interface UserUsage {
  period: { from: string; to: string };
  summary: {
    requestCount: number;
    inputTokens: number;
    outputTokens: number;
    costIdr: string;
  };
  byModel: Array<{
    modelId: string;
    modelName: string;
    providerName: string;
    requestCount: number;
    inputTokens: number;
    outputTokens: number;
    costIdr: string;
  }>;
  recent: Array<{
    id: string;
    modelName: string;
    modelId: string;
    providerName: string;
    apiKeyName: string | null;
    apiKeyPrefix: string | null;
    inputTokens: number;
    outputTokens: number;
    costIdr: string;
    requestCount: number;
    latencyMs: number | null;
    createdAt: string;
  }>;
}

export interface AdminPrice {
  id: string;
  pricingMode: "PERCENTAGE" | "FIXED_MARKUP" | "CUSTOM";
  inputPerMillion: string;
  outputPerMillion: string;
  providerInputPerMillion: string | null;
  providerOutputPerMillion: string | null;
  markupPercent: string;
  fixedMarkupInputPerMillion: string | null;
  fixedMarkupOutputPerMillion: string | null;
  minimumMarginPercent: string;
  currency: string;
  effectiveAt: string;
  createdBy?: { id: string; username: string } | null;
}

export interface AdminModel {
  id: string;
  modelId: string;
  providerModelId: string | null;
  gatewayModelId: string | null;
  name: string;
  description: string | null;
  category: string | null;
  capabilities: string[];
  contextWindow: number | null;
  isAvailable: boolean;
  verifiedAt: string | null;
  price: AdminPrice | null;
  pricingHistory: AdminPrice[];
}

export interface AdminProvider {
  id: string | null;
  name: string;
  slug: string;
  credentialRef: string;
  credentialConfigured: boolean;
  isActive: boolean;
  status: "NOT_CONFIGURED" | "CONNECTED" | "DISABLED" | "UNVERIFIED";
  websiteUrl: string;
  docsUrl: string;
  logoUrl: string;
  lastVerifiedAt: string | null;
  commercialTermsReviewedAt: string | null;
  models: AdminModel[];
}

export interface AdminOverview {
  period: { from: string; to: string };
  summary: {
    totalUsers: number;
    activeUsers: number;
    requestCount: number;
    inputTokens: number;
    outputTokens: number;
    providerCostIdr: string;
    averageLatencyMs: number | null;
    usageRecordCount: number;
    activeProviders: number;
    activeModels: number;
    customerWalletLiabilityIdr: string;
    paidCustomerDepositsIdr: string;
    platformRevenueIdr: null;
    grossProfitIdr: null;
    billingStatus: "NOT_IMPLEMENTED";
  };
  trends: Array<{
    date: string;
    requests: number;
    inputTokens: number;
    outputTokens: number;
    providerCostIdr: string;
  }>;
  topModels: Array<{
    modelId: string;
    name: string;
    provider: string;
    providerSlug: string;
    requests: number;
    tokens: number;
    providerCostIdr: string;
  }>;
  providerUsage: Array<{ slug: string; name: string; requests: number; tokens: number }>;
}

export interface AdminUser {
  id: string;
  username: string;
  email: string;
  status: "ACTIVE" | "SUSPENDED" | "PENDING" | "DELETED";
  emailVerifiedAt: string | null;
  createdAt: string;
  roles: Array<{ role: { name: string } }>;
  walletBalanceIdr: string;
  activeApiKeyCount: number;
  recordedRequests: number;
  inputTokens: number;
  outputTokens: number;
  providerCostIdr: string;
}

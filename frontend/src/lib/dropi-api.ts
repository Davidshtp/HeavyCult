import { apiRequest } from "./api";

export interface RemoteVariant {
  [key: string]: unknown;
  id: number;
  sku?: string | null;
  attributes?: { name: string; value: string | number }[];
  stock?: number | null;
  sale_price?: number | null;
  suggested_price?: number | null;
}
export interface RemoteProduct {
  [key: string]: unknown;
  id: number;
  name: string;
  stock?: number | null;
  sale_price?: number | null;
  suggested_price?: number | null;
  variations: RemoteVariant[];
  sku?: string | null;
  supplier_id?: number | null;
  categories?: string[];
  simple_price?: number | string | null;
  combo_min_sale_price?: number | string | null;
  combo_min_suggested_price?: number | string | null;
  visible_start_sale_price?: number | string | null;
  visible_end_sale_price?: number | string | null;
  gallery: { urlS3: string }[];
}
export interface RemotePage {
  items: RemoteProduct[];
  currency: string;
  selection_id: string;
  next_offset: number | null;
}
export interface DropiCity {
  id: number;
  name: string;
  department_id: number;
  cod_dane?: string | null;
}
export type DropiBuyerProfile =
  | { status: "NOT_FOUND"; message: string }
  | {
      status: "FOUND";
      buyer_type: string;
      risk_label: string;
      delivery_probability: number;
      return_probability: number;
    };

export const getDropiBuyerProfile = (phone: string) =>
  apiRequest<DropiBuyerProfile>("/dropi/buyer-profile", {
    method: "POST",
    body: JSON.stringify({ phone }),
  });
export interface DropiDepartment {
  id: number;
  country_id: number;
  name: string;
  department_code?: string | null;
}
export interface QuoteInput {
  conversation_id?: number;
  customer: { name: string; surname: string; phone: string; email?: string };
  address: string;
  city_name: string;
  city_id: number;
  department_id: number;
  cash_on_delivery: boolean;
  prices_confirmed: true;
  items: {
    product_id: string;
    variant_id: string;
    quantity: number;
    price: number;
  }[];
}
export interface ShippingQuote {
  id: string;
  expires_at: string;
  subtotal: number;
  currency: string;
  product_cost: number | null;
  dropi_commission: number | null;
  options: { id: number; name: string; shipping_cost: number }[];
  details: {
    carrier: string;
    shipping_cost: number | null;
    error?: string | null;
  }[];
}
export interface Submission {
  id: string;
  status: "SUBMITTING" | "CREATED" | "UNKNOWN" | "REJECTED";
  external_id: string | null;
  result: unknown;
  can_reconcile?: boolean;
}
const json = (body: unknown): RequestInit => ({
  method: "POST",
  body: JSON.stringify(body),
});
export const dropiStatus = () =>
  apiRequest<{ connected: boolean; pending: boolean }>("/dropi/connection");
export const connectDropi = () =>
  apiRequest<{ connected: boolean; authorizationUrl: string | null }>(
    "/dropi/oauth/start",
    { method: "POST" },
  );
export const disconnectDropi = () =>
  apiRequest("/dropi/connection", { method: "DELETE" });
export const exploreDropi = (search: string, offset: number) =>
  apiRequest<RemotePage>(
    `/catalog/explore?search=${encodeURIComponent(search)}&start_data=${offset}&page_size=20`,
  );
export const importDropi = (selectionId: string, ids: number[]) =>
  apiRequest("/catalog/imports", json({ selection_id: selectionId, ids }));
export const listDropiCities = (departmentId: string) =>
  apiRequest<DropiCity[]>(
    `/shipping/cities?department_id=${encodeURIComponent(departmentId)}`,
  );
export const listDropiDepartments = () =>
  apiRequest<DropiDepartment[]>("/shipping/departments");
export const quoteDropi = (input: QuoteInput) =>
  apiRequest<ShippingQuote>("/shipping/quotes", json(input));
export const submitDropi = (
  quote: ShippingQuote,
  carrierId: number,
  total: number,
) =>
  apiRequest<Submission>(
    "/orders",
    json({ quote_id: quote.id, carrier_id: carrierId, total, confirmed: true }),
  );
export const getSubmission = (id: string) =>
  apiRequest<Submission>(`/orders/submissions/${id}`);

export interface RemoteOrder {
  order_id: string | number;
  status?: string;
  total?: number;
  currency?: string;
  customer_name?: string;
  customer_phone?: string;
  city?: string;
  shipping_company?: string;
  payment_method?: string;
  rate_type?: string;
  created_at?: string;
  updated_at?: string;
  tracking_code?: string | null;
  [key: string]: unknown;
}
export interface OrdersPage {
  items: RemoteOrder[];
  applied_range?: { from: string; until: string; defaulted: boolean };
}
export const listDropiOrders = (
  from: string,
  until: string,
  start: number,
  search: string,
) =>
  apiRequest<OrdersPage>(
    `/orders?from=${from}&until=${until}&start=${start}&result_number=20&text_to_search=${encodeURIComponent(search)}`,
  );
export const getDropiOrder = (id: string) =>
  apiRequest<RemoteOrder>(`/orders/${encodeURIComponent(id)}`);

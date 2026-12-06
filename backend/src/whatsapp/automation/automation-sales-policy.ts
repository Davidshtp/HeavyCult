/** Contract for the future n8n flow; amounts and order creation remain ERP responsibilities. */
export const AUTOMATION_SALES_POLICY = {
  version: 1,
  catalog_source: 'LOCAL_ACTIVE_PRODUCTS',
  payment_method: 'CASH_ON_DELIVERY',
  shipping_payer: 'SELLER',
  customer_shipping_cost: 0,
  customer_total: 'SUM_ITEM_SALE_PRICE_TIMES_QUANTITY',
  estimated_profit: 'SALES_MINUS_PRODUCT_COST_MINUS_SHIPPING_COST',
  customer_shipping_label: 'Envío gratis',
  customer_payment_label: 'Pago contraentrega',
  customer_summary_fields: ['product', 'variant', 'quantity', 'sale_total'],
  internal_only_fields: ['product_cost', 'shipping_cost', 'estimated_profit'],
  require_customer_confirmation: true,
  reconfirm_after_order_changes: true,
  review_when_profit_unknown_or_non_positive: true,
  automatic_order_creation_enabled: true,
} as const;

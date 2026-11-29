import { PRODUCT } from '@/data/product';

export interface PriceBreakdown {
  qty: number;
  unitPrice: number;
  subtotal: number;
  shipping: number;
  total: number;
  savings: number;
}

export const clampQty = (q: number) =>
  Math.min(PRODUCT.maxQty, Math.max(PRODUCT.minQty, Math.round(Number.isFinite(q) ? q : 1)));

export function priceFor(qtyInput: number): PriceBreakdown {
  const qty = clampQty(qtyInput);
  const subtotal = qty * PRODUCT.unitPrice;
  const shipping = PRODUCT.shippingPerOrder;
  return {
    qty,
    unitPrice: PRODUCT.unitPrice,
    subtotal,
    shipping,
    total: subtotal + shipping,
    savings: qty * (PRODUCT.mrp - PRODUCT.unitPrice),
  };
}

export const formatINR = (n: number) => `${PRODUCT.currency}${n.toLocaleString('en-IN')}`;

/**
 * SINGLE SOURCE OF TRUTH for product + checkout values.
 * Verified against https://cumid.store/ and https://cumid.store/shipping on
 * 29 Nov 2026 (shipping policy version 2026-10-22-v2). Re-verify before launch.
 */
export const PRODUCT = {
  brand: 'CUMID',
  name: 'CUMID Pocket Diary',
  currency: '₹',
  /** Selling price per diary (INR) */
  unitPrice: 149,
  /** MRP shown on the store (INR) */
  mrp: 200,
  /** Flat shipping per order (INR) */
  shippingPerOrder: 50,
  minQty: 1,
  maxQty: 10,
  /** Only confirmed facts. Dimensions, GSM and page count are NOT published yet. */
  confirmedSpecs: ['Square pocket diary', 'Spiral binding along the top edge', 'Top-flip notebook format'],
  unconfirmedSpecsNote:
    'Exact paper GSM, page count and dimensions are confirmed by CUMID before batch production and shared on WhatsApp.',
  deliveryNote:
    'Delivery within 14 calendar days of payment confirmation (manufacturing + shipping), to serviceable Indian PIN codes, as per CUMID’s current shipping policy.',
  storeUrl: 'https://cumid.store/',
  shippingPolicyUrl: 'https://cumid.store/shipping',
  supportEmail: 'support@cumid.store',
} as const;

export const CHECKOUT = {
  /** WhatsApp number in international format, digits only */
  whatsappNumber: '919201871597',
  whatsappDisplay: '+91 92018 71597',
} as const;

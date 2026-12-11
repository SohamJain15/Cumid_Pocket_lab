import { CHECKOUT } from '@/data/product';
import { getCover } from '@/data/covers';
import { getInk, getStamp } from '@/data/stamps';
import { formatINR, priceFor } from '@/lib/pricing';
import type { StampImpression } from '@/types';

export interface OrderDetails {
  coverId: string;
  qty: number;
  customerName: string;
  pinCode: string;
  dedicationName: string;
  stamp: StampImpression | null;
  /** True when the visitor drew on the first page (they can attach the PNG) */
  doodle?: boolean;
}

export const isValidPin = (pin: string) => /^[1-9][0-9]{5}$/.test(pin.trim());
export const isValidName = (name: string) => {
  const n = name.trim();
  return n.length >= 2 && n.length <= 40;
};

export function buildOrderMessage(o: OrderDetails): string {
  const cover = getCover(o.coverId);
  const p = priceFor(o.qty);
  const lines = [
    `Hi CUMID! I'd like to preorder:`,
    ``,
    `• Cover: ${cover.name}`,
    `• Quantity: ${p.qty}`,
    `• Price: ${p.qty} × ${formatINR(p.unitPrice)} = ${formatINR(p.subtotal)}`,
    `• Shipping: ${formatINR(p.shipping)}`,
    `• Total: ${formatINR(p.total)}`,
    ``,
    `Name: ${o.customerName.trim()}`,
    `Delivery PIN code: ${o.pinCode.trim()}`,
  ];
  const ded = o.dedicationName.trim();
  if (ded || o.stamp || o.doodle) {
    lines.push('', 'From my Pocket Lab digital preview (reference only):');
    if (ded) lines.push(`• Belongs to: ${ded}`);
    if (o.stamp) lines.push(`• Stamp idea: ${getStamp(o.stamp.stampId).label} (${getInk(o.stamp.inkId).label})`);
    if (o.doodle) lines.push(`• Doodle: yes, I'll attach my first-page image`);
  }
  lines.push('', 'Please confirm availability and payment details. Thanks!');
  return lines.join('\n');
}

export function whatsappUrl(message: string, number: string = CHECKOUT.whatsappNumber) {
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

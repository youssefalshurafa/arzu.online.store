import { formatEGP } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";

export type WhatsAppOrder = {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  governorate: string;
  city: string;
  streetAddress: string;
  notes: string | null;
  subtotal: number;
  shippingFee: number;
  total: number;
  items: { modelCode: string; title: string; size: string; color: string | null; quantity: number; unitPrice: number }[];
};

export function storeWhatsAppNumber(): string {
  return (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "").replace(/\D/g, "");
}

export function buildOrderWhatsAppMessage(order: WhatsAppOrder, locale: Locale): string {
  const ar = locale === "ar";
  const lines = order.items.map((item) => {
    const color = item.color ? ` / ${item.color}` : "";
    return `• #${item.modelCode} ${item.title} — ${item.size}${color} × ${item.quantity} = ${formatEGP(item.unitPrice * item.quantity, locale)}`;
  });

  return [
    ar ? `طلب جديد من أرزو 🛍️` : `New ARZU order 🛍️`,
    `${ar ? "رقم الطلب" : "Order"}: ${order.orderNumber}`,
    "",
    ...lines,
    "",
    `${ar ? "المجموع الفرعي" : "Subtotal"}: ${formatEGP(order.subtotal, locale)}`,
    `${ar ? "الشحن" : "Shipping"}: ${formatEGP(order.shippingFee, locale)}`,
    `${ar ? "الإجمالي (دفع عند الاستلام)" : "Total (cash on delivery)"}: ${formatEGP(order.total, locale)}`,
    "",
    `${ar ? "الاسم" : "Name"}: ${order.customerName}`,
    `${ar ? "الموبايل" : "Mobile"}: ${order.customerPhone}`,
    `${ar ? "العنوان" : "Address"}: ${order.streetAddress}, ${order.city}, ${order.governorate}`,
    ...(order.notes ? [`${ar ? "ملاحظات" : "Notes"}: ${order.notes}`] : []),
  ].join("\n");
}

export function whatsAppLink(message: string, phone = storeWhatsAppNumber()): string {
  const base = phone ? `https://wa.me/${phone}` : "https://wa.me/";
  return `${base}?text=${encodeURIComponent(message)}`;
}

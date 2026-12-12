import { formatEGP } from "@/lib/format";
import { localePath, locales, type Locale } from "@/lib/i18n/config";
import type { OrderStatus, PaymentMethod, PaymentStatus } from "@/generated/prisma/enums";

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

/** wa.me link that opens a chat with `phone` (digits only, international), with `message` typed in. */
export function whatsAppLink(message: string, phone = storeWhatsAppNumber()): string {
  const base = phone ? `https://wa.me/${phone}` : "https://wa.me/";
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

// ---------------------------------------------------------------------------
// Messages the store sends to a customer about their order (admin → customer).
// The admin picks one, can edit it, and sends it from their own WhatsApp.
// ---------------------------------------------------------------------------

export const CUSTOMER_MESSAGE_KINDS = ["hello", "confirm", "noAnswer", "confirmed", "shipped", "delivered", "cancelled"] as const;
export type CustomerMessageKind = (typeof CUSTOMER_MESSAGE_KINDS)[number];

export const CUSTOMER_MESSAGE_LABELS: Record<CustomerMessageKind, string> = {
  hello: "Hello",
  confirm: "Confirm order",
  noAnswer: "Couldn't reach",
  confirmed: "Confirmed",
  shipped: "Shipped",
  delivered: "Thank you",
  cancelled: "Cancelled",
};

const SUGGESTED_BY_STATUS: Record<OrderStatus, CustomerMessageKind> = {
  PENDING: "confirm",
  CONFIRMED: "confirmed",
  SHIPPED: "shipped",
  DELIVERED: "delivered",
  CANCELLED: "cancelled",
};

/** The message that fits an order's current status. */
export function suggestedCustomerMessage(status: OrderStatus): CustomerMessageKind {
  return SUGGESTED_BY_STATUS[status];
}

export type CustomerMessageOrder = {
  orderNumber: string;
  customerName: string;
  streetAddress: string;
  city: string;
  /** As saved at checkout, in the language the customer ordered in. */
  governorate: string;
  shippingZone: { governorateEn: string; governorateAr: string; estimatedDays: string } | null;
  shippingFee: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  items: { modelCode: string; titleEn: string; titleAr: string; size: string; color: string | null; quantity: number; unitPrice: number }[];
};

export type CustomerMessages = Record<Locale, Record<CustomerMessageKind, string>>;

/**
 * One message for a customer about their order, in English or Egyptian Arabic.
 * `trackUrl` is the customer's own order page (it shows the status and items).
 */
export function buildCustomerMessage(kind: CustomerMessageKind, order: CustomerMessageOrder, locale: Locale, trackUrl: string): string {
  const ar = locale === "ar";
  const name = order.customerName.trim().split(/\s+/)[0] ?? "";
  const number = order.orderNumber;
  const total = formatEGP(order.total, locale);
  const cashDue = order.paymentMethod === "COD" && order.paymentStatus !== "PAID";
  const days = order.shippingZone?.estimatedDays ?? "";
  const governorate = (ar ? order.shippingZone?.governorateAr : order.shippingZone?.governorateEn) ?? order.governorate;
  const address = [order.streetAddress, order.city, governorate].filter(Boolean).join(ar ? "، " : ", ");

  const items = order.items.map((item) => {
    const title = ar ? item.titleAr : item.titleEn;
    const color = item.color ? ` / ${item.color}` : "";
    const size = `${ar ? "مقاس" : "size"} ${item.size}${color}`;
    return `• ${title} #${item.modelCode} — ${size} × ${item.quantity} — ${formatEGP(item.unitPrice * item.quantity, locale)}`;
  });
  const shipping = order.shippingFee === 0 ? (ar ? "مجاني" : "Free") : formatEGP(order.shippingFee, locale);

  const lines = (ar ? arabic : english)[kind]({ name, number, total, cashDue, days, address, items, shipping, trackUrl });
  return lines
    .filter((line) => line !== null)
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** The customer's own order page, in each language. */
export function orderPageUrls(origin: string, accessToken: string): Record<Locale, string> {
  return Object.fromEntries(locales.map((locale) => [locale, `${origin}${localePath(locale, `/order/${accessToken}`)}`])) as Record<
    Locale,
    string
  >;
}

/** Every message, in both languages, ready for the admin to pick from. */
export function buildCustomerMessages(order: CustomerMessageOrder, trackUrls: Record<Locale, string>): CustomerMessages {
  return Object.fromEntries(
    locales.map((locale) => [
      locale,
      Object.fromEntries(CUSTOMER_MESSAGE_KINDS.map((kind) => [kind, buildCustomerMessage(kind, order, locale, trackUrls[locale])])),
    ]),
  ) as CustomerMessages;
}

type MessageParts = {
  name: string;
  number: string;
  total: string;
  cashDue: boolean;
  days: string;
  address: string;
  items: string[];
  shipping: string;
  trackUrl: string;
};

type Template = (parts: MessageParts) => (string | null)[];

const english: Record<CustomerMessageKind, Template> = {
  hello: ({ name, number }) => [`Hello ${name} 🌸`, `This is ARZU, about your order ${number}.`],
  confirm: ({ name, number, items, shipping, total, cashDue, address }) => [
    `Hello ${name} 🌸`,
    `This is ARZU — thank you for your order!`,
    "",
    `Order ${number}`,
    ...items,
    `Shipping: ${shipping}`,
    `Total: ${total}${cashDue ? " (cash on delivery)" : ""}`,
    "",
    `Delivery to: ${address}`,
    "",
    `Please reply "Yes" to confirm, or let us know if you'd like to change anything.`,
  ],
  noAnswer: ({ name, number, total }) => [
    `Hello ${name} 🌸`,
    `This is ARZU. We tried to call you about your order ${number} (total ${total}) but couldn't reach you.`,
    "",
    `Please reply here to confirm your order so we can ship it to you 🙏`,
  ],
  confirmed: ({ name, number, days, trackUrl }) => [
    `Hello ${name} 🌸`,
    `Your ARZU order ${number} is confirmed ✅`,
    days ? `We're preparing it now, and it should reach you within ${days} days.` : `We're preparing it now.`,
    "",
    `Track your order: ${trackUrl}`,
  ],
  shipped: ({ name, number, total, cashDue, trackUrl }) => [
    `Good news, ${name}! 🚚`,
    `Your ARZU order ${number} is on its way, and the courier will contact you soon.`,
    cashDue ? `Please have ${total} ready in cash.` : null,
    "",
    `Track your order: ${trackUrl}`,
  ],
  delivered: ({ name, number }) => [
    `Hello ${name} 🌸`,
    `We hope you love your ARZU order ${number} 💕 Thank you for shopping with us!`,
    "",
    `If a size doesn't fit, just reply here and we'll help you exchange it. We'd love to hear what you think, too.`,
  ],
  cancelled: ({ name, number }) => [
    `Hello ${name},`,
    `Your ARZU order ${number} has been cancelled.`,
    "",
    `If this was a mistake or you'd like to order again, just reply here and we'll be happy to help.`,
  ],
};

// Egyptian Arabic worded to suit any customer (men order too, e.g. kids' clothes):
// "حضرتك" and verbal nouns instead of feminine or masculine verb forms.
const arabic: Record<CustomerMessageKind, Template> = {
  hello: ({ name, number }) => [`أهلاً يا ${name} 🌸`, `مع حضرتك أرزو بخصوص طلبك رقم ${number}.`],
  confirm: ({ name, number, items, shipping, total, cashDue, address }) => [
    `أهلاً يا ${name} 🌸`,
    `مع حضرتك أرزو، شكراً على طلبك!`,
    "",
    `طلب رقم ${number}`,
    ...items,
    `الشحن: ${shipping}`,
    `الإجمالي: ${total}${cashDue ? " (دفع عند الاستلام)" : ""}`,
    "",
    `العنوان: ${address}`,
    "",
    `ياريت الرد بكلمة "تمام" لتأكيد الطلب، ولو في أي تعديل مستنيين رسالتك.`,
  ],
  noAnswer: ({ name, number, total }) => [
    `أهلاً يا ${name} 🌸`,
    `مع حضرتك أرزو. حاولنا نكلمك بخصوص طلبك رقم ${number} (الإجمالي ${total}) ومعرفناش نوصلك.`,
    "",
    `ياريت الرد هنا عشان نأكد الطلب ونشحنهولك 🙏`,
  ],
  confirmed: ({ name, number, days, trackUrl }) => [
    `أهلاً يا ${name} 🌸`,
    `طلبك رقم ${number} من أرزو اتأكد ✅`,
    days ? `بنجهزه دلوقتي، وهيوصلك خلال ${days} أيام.` : `بنجهزه دلوقتي.`,
    "",
    `لمتابعة طلبك: ${trackUrl}`,
  ],
  shipped: ({ name, number, total, cashDue, trackUrl }) => [
    `خبر حلو يا ${name}! 🚚`,
    `طلبك رقم ${number} من أرزو خرج للتوصيل، والمندوب هيكلمك قريب.`,
    cashDue ? `المبلغ المطلوب عند الاستلام: ${total} كاش.` : null,
    "",
    `لمتابعة طلبك: ${trackUrl}`,
  ],
  delivered: ({ name, number }) => [
    `أهلاً يا ${name} 🌸`,
    `نتمنى طلبك رقم ${number} من أرزو يكون عجبك 💕 شكراً لثقتك فينا!`,
    "",
    `لو في مقاس مش مظبوط، إحنا موجودين هنا ونساعدك في التبديل. ويسعدنا نعرف رأيك.`,
  ],
  cancelled: ({ name, number }) => [
    `أهلاً يا ${name}،`,
    `طلبك رقم ${number} من أرزو اتلغى.`,
    "",
    `لو ده حصل بالغلط، أو للطلب من جديد، إحنا موجودين هنا وهنساعدك بكل سرور.`,
  ],
};

// ---------------------------------------------------------------------------
// "Back in stock" message to a customer who asked to be notified (admin → customer).
// ---------------------------------------------------------------------------

export function buildRestockMessage(item: { modelCode: string; title: string; size: string }, locale: Locale, productUrl: string): string {
  if (locale === "ar") {
    return [
      "أهلاً حضرتك! خبر حلو من ARZU 🎉",
      `موديل #${item.modelCode} (${item.title}) مقاس ${item.size} رجع متوفر تاني.`,
      `للطلب: ${productUrl}`,
      "الكمية محدودة.",
    ].join("\n");
  }
  return [
    "Hi! Good news from ARZU 🎉",
    `#${item.modelCode} ${item.title} in size ${item.size} is back in stock.`,
    `Order here: ${productUrl}`,
    "Pieces are limited.",
  ].join("\n");
}

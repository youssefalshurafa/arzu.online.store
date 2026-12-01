// Sample catalogue for ARZU. Shared by prisma/seed.ts and scripts/generate-placeholders.ts.

export type Silhouette = "set" | "robe" | "kids";

export type SeedCategory = {
  slug: string;
  nameEn: string;
  nameAr: string;
  sizeGuide: "WOMEN_PLUS" | "KIDS";
  sortOrder: number;
};

export type SeedProduct = {
  modelCode: string;
  category: string;
  titleEn: string;
  titleAr: string;
  descriptionEn: string;
  descriptionAr: string;
  price: number;
  compareAtPrice?: number;
  isFeatured?: boolean;
  /** Placeholder artwork colour and shape. */
  color: string;
  colorNameEn: string;
  silhouette: Silhouette;
  stock: Record<string, number>;
  /** Days ago the product was "created", so "newest" sorting looks natural. */
  ageDays: number;
};

export const categories: SeedCategory[] = [
  { slug: "winter-fleece-sets", nameEn: "Winter Fleece Sets", nameAr: "أطقم فليس شتوي", sizeGuide: "WOMEN_PLUS", sortOrder: 1 },
  { slug: "womens-plus-size-loungewear", nameEn: "Women's Plus-Size Loungewear", nameAr: "ملابس بيتي حريمي مقاسات كبيرة", sizeGuide: "WOMEN_PLUS", sortOrder: 2 },
  { slug: "pajama-sets", nameEn: "Pajama Sets", nameAr: "أطقم بيجامات", sizeGuide: "WOMEN_PLUS", sortOrder: 3 },
  { slug: "childrens-wear", nameEn: "Children's Wear", nameAr: "ملابس أطفال", sizeGuide: "KIDS", sortOrder: 4 },
];

export const products: SeedProduct[] = [
  {
    modelCode: "92841",
    category: "winter-fleece-sets",
    titleEn: "Cloud Fleece Hoodie Set",
    titleAr: "طقم هودي فليس كلاود",
    descriptionEn:
      "Our softest brushed-fleece hoodie with a matching relaxed jogger. Dropped shoulders, a roomy kangaroo pocket and ribbed cuffs keep it cosy without clinging. 80% cotton, 20% polyester; brushed inside for warmth.",
    descriptionAr:
      "أنعم هودي فليس مبطن مع بنطلون جوجر واسع. كتف نازل وجيب كانجارو واسع وأساور ريب علشان الدفا من غير ما يلزق. ٨٠٪ قطن و٢٠٪ بوليستر، مبطن من جوه للدفا.",
    price: 1250,
    compareAtPrice: 1450,
    isFeatured: true,
    color: "#C9A2A0",
    colorNameEn: "Dusty Rose",
    silhouette: "set",
    stock: { XL: 12, "2XL": 8, "3XL": 3 },
    ageDays: 2,
  },
  {
    modelCode: "92848",
    category: "winter-fleece-sets",
    titleEn: "Ribbed Fleece Lounge Set",
    titleAr: "طقم فليس ريب للبيت",
    descriptionEn:
      "A crew-neck sweatshirt and wide-leg pant in textured ribbed fleece. The elasticated waist sits comfortably and the side-split hem flatters every height. Machine washable at 30°C.",
    descriptionAr:
      "بلوزة رقبة دائرية وبنطلون واسع من فليس ريب. الوسط أستيك مريح وفتحة الجنب في الرجل مناسبة لكل الأطوال. يغسل في الغسالة على ٣٠ درجة.",
    price: 1190,
    isFeatured: true,
    color: "#D8C7AE",
    colorNameEn: "Oat",
    silhouette: "set",
    stock: { XL: 10, "2XL": 0, "3XL": 6 },
    ageDays: 5,
  },
  {
    modelCode: "92855",
    category: "winter-fleece-sets",
    titleEn: "Sherpa-Lined Zip Set",
    titleAr: "طقم سوستة مبطن شيربا",
    descriptionEn:
      "A full-zip jacket lined with plush sherpa, paired with straight-leg fleece trousers. Our warmest set for chilly Cairo nights, with deep zip pockets for your phone and keys.",
    descriptionAr:
      "جاكيت بسوستة كاملة مبطن شيربا ناعم مع بنطلون فليس مستقيم. أدفى طقم عندنا لليالي الشتا الباردة، وفيه جيوب بسوستة للموبايل والمفاتيح.",
    price: 1490,
    compareAtPrice: 1690,
    color: "#4A4746",
    colorNameEn: "Charcoal",
    silhouette: "set",
    stock: { XL: 4, "2XL": 7, "3XL": 9 },
    ageDays: 9,
  },
  {
    modelCode: "92862",
    category: "winter-fleece-sets",
    titleEn: "Velvet Fleece Wide-Leg Set",
    titleAr: "طقم فليس قطيفة بنطلون واسع",
    descriptionEn:
      "Velvet-touch fleece in a rich mocha tone. A longline top with side slits and a fluid wide-leg pant that looks polished enough for guests.",
    descriptionAr:
      "فليس ملمس قطيفة بلون موكا دافي. بلوزة طويلة بفتحات جانبية وبنطلون واسع منسدل شكله شيك حتى لو جالك ضيوف.",
    price: 1350,
    color: "#7B5E57",
    colorNameEn: "Mocha",
    silhouette: "set",
    stock: { XL: 6, "2XL": 5, "3XL": 2 },
    ageDays: 14,
  },
  {
    modelCode: "81524",
    category: "womens-plus-size-loungewear",
    titleEn: "Cotton Jersey Maxi Lounge Dress",
    titleAr: "فستان بيتي ماكسي قطن جيرسيه",
    descriptionEn:
      "A breathable cotton-jersey maxi dress with three-quarter sleeves and an easy A-line shape. Perfect for home, for Friday visits, or layered under a cardigan.",
    descriptionAr:
      "فستان ماكسي قطن جيرسيه بيتنفس بكم تلت ورقبة مريحة وقصة A واسعة. مناسب للبيت أو زيارات الجمعة أو تحت كارديجان.",
    price: 690,
    color: "#A9B8A2",
    colorNameEn: "Sage",
    silhouette: "robe",
    stock: { XL: 15, "2XL": 12, "3XL": 8 },
    ageDays: 20,
  },
  {
    modelCode: "81531",
    category: "womens-plus-size-loungewear",
    titleEn: "Button-Front Lounge Abaya",
    titleAr: "عباية بيتي بزراير",
    descriptionEn:
      "A modest full-length lounge abaya with a button front for easy nursing and dressing, wide sleeves and hidden side pockets. Soft viscose blend that drapes beautifully.",
    descriptionAr:
      "عباية بيتي طويلة محتشمة بزراير من قدام لسهولة اللبس والرضاعة، أكمام واسعة وجيوب جانبية مخفية. خامة فسكوز ناعمة ومنسدلة.",
    price: 850,
    compareAtPrice: 990,
    isFeatured: true,
    color: "#3D4A63",
    colorNameEn: "Navy",
    silhouette: "robe",
    stock: { XL: 9, "2XL": 11, "3XL": 7 },
    ageDays: 4,
  },
  {
    modelCode: "81547",
    category: "womens-plus-size-loungewear",
    titleEn: "Relaxed Tee & Jogger Set",
    titleAr: "طقم تيشيرت وجوجر مريح",
    descriptionEn:
      "Everyday comfort in soft heather cotton: a longline tee that covers the hips and a tapered jogger with an adjustable drawstring.",
    descriptionAr:
      "راحة كل يوم من قطن ناعم: تيشيرت طويل بيغطي الأرداف وبنطلون جوجر برباط قابل للضبط.",
    price: 790,
    color: "#9EA1A6",
    colorNameEn: "Heather Grey",
    silhouette: "set",
    stock: { XL: 18, "2XL": 14, "3XL": 10 },
    ageDays: 26,
  },
  {
    modelCode: "81553",
    category: "womens-plus-size-loungewear",
    titleEn: "Soft Modal Kaftan",
    titleAr: "قفطان مودال ناعم",
    descriptionEn:
      "A floaty modal kaftan with a V-neck and contrast piping. Cool, light and generously cut for warm days at home.",
    descriptionAr: "قفطان مودال خفيف برقبة V وتفاصيل بيبينج. خفيف وبارد وواسع لأيام الحر في البيت.",
    price: 720,
    color: "#E8DCC8",
    colorNameEn: "Cream",
    silhouette: "robe",
    stock: { XL: 5, "2XL": 4, "3XL": 1 },
    ageDays: 33,
  },
  {
    modelCode: "73418",
    category: "pajama-sets",
    titleEn: "Flannel Check Pajama Set",
    titleAr: "طقم بيجامة كاروه فلانيل",
    descriptionEn:
      "Classic brushed-cotton flannel in a warm check. Notch-collar shirt with a chest pocket and a full-length pant with an elastic waist.",
    descriptionAr: "فلانيل قطن مبطن بنقشة كاروه كلاسيك. قميص بياقة وجيب على الصدر وبنطلون طويل بوسط أستيك.",
    price: 890,
    isFeatured: true,
    color: "#8E3B46",
    colorNameEn: "Burgundy Check",
    silhouette: "set",
    stock: { XL: 7, "2XL": 9, "3XL": 4 },
    ageDays: 7,
  },
  {
    modelCode: "73425",
    category: "pajama-sets",
    titleEn: "Satin Piped Pajama Set",
    titleAr: "طقم بيجامة ساتان ببيبينج",
    descriptionEn:
      "Smooth satin pajamas with contrast piping, a relaxed button-up shirt and wide trousers. Silky on the skin and easy to care for.",
    descriptionAr: "بيجامة ساتان ناعمة ببيبينج بلون مختلف، قميص بزراير واسع وبنطلون واسع. ناعمة على الجلد وسهلة الغسيل.",
    price: 980,
    color: "#D6B98C",
    colorNameEn: "Champagne",
    silhouette: "set",
    stock: { XL: 3, "2XL": 2, "3XL": 0 },
    ageDays: 40,
  },
  {
    modelCode: "65102",
    category: "childrens-wear",
    titleEn: "Kids' Teddy Fleece Set",
    titleAr: "طقم فليس تيدي للأطفال",
    descriptionEn:
      "A cuddly teddy-fleece hoodie with little ears and matching joggers. Warm, soft and tough enough for the playground.",
    descriptionAr: "هودي فليس تيدي ناعم بودان صغيرة وبنطلون جوجر. دافي وناعم ويستحمل اللعب.",
    price: 590,
    compareAtPrice: 690,
    isFeatured: true,
    color: "#9DB8CF",
    colorNameEn: "Sky Blue",
    silhouette: "kids",
    stock: { "2Y": 6, "4Y": 8, "6Y": 10, "8Y": 5, "10Y": 3 },
    ageDays: 3,
  },
  {
    modelCode: "65119",
    category: "childrens-wear",
    titleEn: "Kids' Hooded Lounge Set",
    titleAr: "طقم بيتي بكابيشون للأطفال",
    descriptionEn: "A bright hooded sweatshirt and jogger in soft cotton-blend fleece, with reinforced knees for active days.",
    descriptionAr: "سويتشيرت بكابيشون وبنطلون جوجر بلون مبهج من فليس قطن ناعم، والركبة مقواة للعب.",
    price: 520,
    color: "#E0B657",
    colorNameEn: "Mustard",
    silhouette: "kids",
    stock: { "4Y": 7, "6Y": 9, "8Y": 6, "10Y": 4, "12Y": 2 },
    ageDays: 11,
  },
  {
    modelCode: "65126",
    category: "childrens-wear",
    titleEn: "Kids' Cotton Pajama Set",
    titleAr: "طقم بيجامة قطن للأطفال",
    descriptionEn: "Breathable 100% cotton pajamas with a long-sleeve top and cuffed pants, gentle on sensitive skin.",
    descriptionAr: "بيجامة قطن ١٠٠٪ بتتنفس، بلوزة بكم طويل وبنطلون بأستيك عند الرجل، لطيفة على البشرة الحساسة.",
    price: 450,
    color: "#A8D5C2",
    colorNameEn: "Mint",
    silhouette: "kids",
    stock: { "2Y": 5, "4Y": 6, "6Y": 6, "8Y": 4 },
    ageDays: 18,
  },
];

export type SeedZone = { en: string; ar: string; fee: number; days: string };

/** All 27 Egyptian governorates with delivery fees (EGP) and estimated days. */
export const shippingZones: SeedZone[] = [
  { en: "Cairo", ar: "القاهرة", fee: 60, days: "1-2" },
  { en: "Giza", ar: "الجيزة", fee: 60, days: "1-2" },
  { en: "Alexandria", ar: "الإسكندرية", fee: 70, days: "2-3" },
  { en: "Qalyubia", ar: "القليوبية", fee: 65, days: "2-3" },
  { en: "Dakahlia", ar: "الدقهلية", fee: 75, days: "2-4" },
  { en: "Sharqia", ar: "الشرقية", fee: 75, days: "2-4" },
  { en: "Gharbia", ar: "الغربية", fee: 75, days: "2-4" },
  { en: "Monufia", ar: "المنوفية", fee: 75, days: "2-4" },
  { en: "Beheira", ar: "البحيرة", fee: 75, days: "2-4" },
  { en: "Kafr El Sheikh", ar: "كفر الشيخ", fee: 80, days: "3-4" },
  { en: "Damietta", ar: "دمياط", fee: 80, days: "3-4" },
  { en: "Port Said", ar: "بورسعيد", fee: 80, days: "3-4" },
  { en: "Ismailia", ar: "الإسماعيلية", fee: 80, days: "3-4" },
  { en: "Suez", ar: "السويس", fee: 80, days: "3-4" },
  { en: "Faiyum", ar: "الفيوم", fee: 85, days: "3-5" },
  { en: "Beni Suef", ar: "بني سويف", fee: 85, days: "3-5" },
  { en: "Minya", ar: "المنيا", fee: 90, days: "3-5" },
  { en: "Asyut", ar: "أسيوط", fee: 95, days: "4-6" },
  { en: "Sohag", ar: "سوهاج", fee: 100, days: "4-6" },
  { en: "Qena", ar: "قنا", fee: 100, days: "4-6" },
  { en: "Luxor", ar: "الأقصر", fee: 110, days: "4-6" },
  { en: "Aswan", ar: "أسوان", fee: 110, days: "5-7" },
  { en: "Red Sea", ar: "البحر الأحمر", fee: 120, days: "5-7" },
  { en: "Matrouh", ar: "مطروح", fee: 120, days: "5-7" },
  { en: "New Valley", ar: "الوادي الجديد", fee: 130, days: "6-8" },
  { en: "North Sinai", ar: "شمال سيناء", fee: 130, days: "6-8" },
  { en: "South Sinai", ar: "جنوب سيناء", fee: 130, days: "5-7" },
];

export function productImagePaths(modelCode: string): string[] {
  return [1, 2, 3].map((n) => `/images/products/${modelCode}-${n}.svg`);
}

export type SeedPage = {
  slug: string;
  titleEn: string;
  titleAr: string;
  bodyEn: string;
  bodyAr: string;
  sortOrder: number;
};

/** Starter information pages — edit them any time under Admin → Pages. */
export const pages: SeedPage[] = [
  {
    slug: "shipping-delivery",
    titleEn: "Shipping & delivery",
    titleAr: "الشحن والتوصيل",
    sortOrder: 1,
    bodyEn: `We deliver to all 27 governorates in Egypt.

## Delivery times
- Cairo & Giza: 1–2 working days
- Alexandria and the Delta: 2–4 working days
- Upper Egypt, Red Sea, Sinai and Matrouh: 4–8 working days

## Delivery fees
The fee depends on your governorate and is shown at checkout before you place your order.

## Cash on delivery
Pay in cash when your order arrives. We call you to confirm your order before it ships, so please keep your phone close.`,
    bodyAr: `بنوصل لكل محافظات مصر الـ٢٧.

## مدة التوصيل
- القاهرة والجيزة: ١–٢ يوم عمل
- الإسكندرية والدلتا: ٢–٤ أيام عمل
- الصعيد والبحر الأحمر وسيناء ومطروح: ٤–٨ أيام عمل

## مصاريف الشحن
المصاريف بتختلف حسب المحافظة وبتظهر في صفحة إتمام الطلب قبل تأكيد الأوردر.

## الدفع عند الاستلام
ادفعي كاش لما الأوردر يوصلك. هنكلمك علشان نأكد الطلب قبل الشحن، فخلي موبايلك جنبك.`,
  },
  {
    slug: "exchange-policy",
    titleEn: "Exchange policy",
    titleAr: "سياسة الاستبدال",
    sortOrder: 2,
    bodyEn: `Size not right? You can exchange any item within 14 days of delivery.

## Conditions
- Items must be unworn, unwashed and with their original tags
- Exchanges are for a different size or model of equal value
- Underwear and sale items marked "final sale" cannot be exchanged

## How to exchange
Send us your order number on WhatsApp and tell us which size you need. Our courier collects the item and delivers the new one; the delivery fee for the exchange is paid by the customer.`,
    bodyAr: `المقاس مش مظبوط؟ تقدري تستبدلي أي قطعة خلال ١٤ يوم من الاستلام.

## الشروط
- القطعة تكون جديدة، متغسلتش ومتلبستش وبالتيكت الأصلي
- الاستبدال بمقاس أو موديل تاني بنفس القيمة
- الملابس الداخلية والقطع المكتوب عليها "بيع نهائي" مش بتتبدل

## إزاي تستبدلي
ابعتيلنا رقم الأوردر على واتساب وقوليلنا المقاس اللي محتاجاه. المندوب بياخد القطعة ويسلمك الجديدة، ومصاريف شحن الاستبدال على العميل.`,
  },
  {
    slug: "about",
    titleEn: "About ARZU",
    titleAr: "عن أرزو",
    sortOrder: 3,
    bodyEn: `ARZU is an Egyptian brand making comfortable loungewear for real bodies and real homes.

We design generous cuts in XL, 2XL and 3XL from soft fleece and breathable cotton, plus cosy pieces for children — so the whole family can feel at home.`,
    bodyAr: `أرزو براند مصري بيعمل ملابس بيتي مريحة لكل الأجسام ولكل البيوت.

بنصمم قصّات واسعة بمقاسات XL و2XL و3XL من فليس ناعم وقطن بيتنفس، وكمان قطع دافية للأطفال — علشان العيلة كلها تحس إنها في بيتها.`,
  },
];

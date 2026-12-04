// ARZU catalogue used by prisma/seed.ts. Product photos live in public/images/products.

export type SeedCategory = {
  slug: string;
  nameEn: string;
  nameAr: string;
  sizeGuide: "WOMEN_PLUS" | "KIDS";
  sortOrder: number;
  /** Slug of the section this category belongs to (one level only), listed earlier in `categories`. */
  parent?: string;
};

export type SeedVariant = { size: string; color?: string; stock: number };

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
  images: string[];
  variants: SeedVariant[];
  /** Days ago the product was "created", so "newest" sorting looks natural. */
  ageDays: number;
};

export const categories: SeedCategory[] = [
  { slug: "plus-size-fleece-sets", nameEn: "Plus-Size Fleece Sets", nameAr: "أطقم فليس مقاسات كبيرة", sizeGuide: "WOMEN_PLUS", sortOrder: 1 },
  { slug: "plus-size-tracksuits", nameEn: "Plus-Size Tracksuits", nameAr: "تريننجات مقاسات كبيرة", sizeGuide: "WOMEN_PLUS", sortOrder: 2 },
  { slug: "fleece-pyjama-sets", nameEn: "Fleece Pyjama Sets", nameAr: "بيجامات فليس", sizeGuide: "WOMEN_PLUS", sortOrder: 3 },
  { slug: "kids", nameEn: "Kids", nameAr: "أطفال", sizeGuide: "KIDS", sortOrder: 4 },
  { slug: "boys", nameEn: "Boys", nameAr: "ولادي", sizeGuide: "KIDS", sortOrder: 1, parent: "kids" },
  { slug: "girls", nameEn: "Girls", nameAr: "بناتي", sizeGuide: "KIDS", sortOrder: 2, parent: "kids" },
];

const STOCK_PER_SIZE = 10;
const REGULAR = ["S", "M", "L"];
const PLUS = ["XL", "2XL", "3XL"];

const sizes = (list: string[], color?: string): SeedVariant[] => list.map((size) => ({ size, color, stock: STOCK_PER_SIZE }));
const photo = (code: string, n = 1) => `/images/products/${code}-${n}.jpg`;

const REGULAR_NOTE_EN = "\n\nAvailable in S, M and L. See the size guide for the garment measurements.";
const REGULAR_NOTE_AR = "\n\nمتوفر بمقاسات S وM وL. شوفي دليل المقاسات لمقاسات القطعة.";
const PLUS_NOTE_EN = "\n\nAvailable in XL, 2XL and 3XL. See the size guide for the garment measurements.";
const PLUS_NOTE_AR = "\n\nمتوفر بمقاسات XL و2XL و3XL. شوفي دليل المقاسات لمقاسات القطعة.";

// Fleece pyjama sets, sizes S–L — on sale: EGP 750 (was 850)
const fleecePyjamas: SeedProduct[] = [
  {
    modelCode: "2701",
    titleEn: "Jester Appliqué Fleece Pyjama Set — Yellow & Navy",
    titleAr: "طقم بيجامة فليس بأبليك المهرج — أصفر وكحلي",
    descriptionEn:
      "A cheerful two-tone pyjama set in ultra-soft plush fleece. The sunny yellow top features an embroidered jester-girl appliqué and a delicate leaf motif, finished with a navy crew neck and cuffs. It comes with relaxed navy joggers with cuffed ankles that keep the warmth in.",
    descriptionAr:
      "طقم بيجامة بلونين من الفليس الناعم جداً. البلوزة الصفرا عليها أبليك مطرز لبنت المهرج وتطريز أوراق رقيق، برقبة دائرية وأساور كحلي. ومعاها بنطلون جوجر كحلي واسع بأستيك عند الرجل علشان يحافظ على الدفا.",
    images: [photo("2701")],
    variants: sizes(REGULAR),
    ageDays: 14,
  },
  {
    modelCode: "2702",
    titleEn: "Bunny Appliqué Fleece Pyjama Set — Orange & Navy",
    titleAr: "طقم بيجامة فليس بأبليك الأرنب — برتقالي وكحلي",
    descriptionEn:
      "Bright orange meets deep navy in this cosy plush-fleece pyjama set. The top has a playful bunny appliqué and embroidered leaves with a navy neckline and cuffs, and it pairs with comfortable navy joggers with cuffed hems.",
    descriptionAr:
      "البرتقالي مع الكحلي في طقم بيجامة فليس دافي. البلوزة عليها أبليك أرنب لطيف وتطريز أوراق، برقبة وأساور كحلي، ومعاها بنطلون جوجر كحلي مريح بأستيك عند الرجل.",
    images: [photo("2702")],
    variants: sizes(REGULAR),
    ageDays: 15,
  },
  {
    modelCode: "2703",
    titleEn: "Jester Appliqué Fleece Pyjama Set — Beige & Green",
    titleAr: "طقم بيجامة فليس بأبليك المهرج — بيج وأخضر",
    descriptionEn:
      "Our jester-girl appliqué set in a calm beige and forest-green combination. Soft plush fleece throughout, a green colour-blocked hem with embroidered leaves, green cuffs and matching green joggers with cuffed ankles.",
    descriptionAr:
      "طقم أبليك بنت المهرج بتنسيق هادي بين البيج والأخضر الغامق. فليس ناعم بالكامل، والجزء السفلي من البلوزة أخضر بتطريز أوراق، مع أساور خضرا وبنطلون جوجر أخضر بأستيك عند الرجل.",
    images: [photo("2703")],
    variants: sizes(REGULAR),
    ageDays: 16,
  },
  {
    modelCode: "2704",
    titleEn: "Fox Appliqué Fleece Pyjama Set — Navy & Camel",
    titleAr: "طقم بيجامة فليس بأبليك الثعلب — كحلي وجملي",
    descriptionEn:
      "A navy plush-fleece top with contrast camel sleeves and a smiling orange fox appliqué, paired with camel joggers finished with navy cuffs. Warm, soft and easy to wear all winter long.",
    descriptionAr:
      "بلوزة فليس كحلي بأكمام جملي وأبليك ثعلب برتقالي مبتسم، ومعاها بنطلون جوجر جملي بأساور كحلي. دافي وناعم وسهل في اللبس طول الشتا.",
    images: [photo("2704")],
    variants: sizes(REGULAR),
    ageDays: 17,
  },
  {
    modelCode: "2705",
    titleEn: "Colour-Block Zip-Up Fleece Set — Charcoal, Yellow & Burgundy",
    titleAr: "طقم فليس بسوستة ألوان متداخلة — رصاصي وأصفر ونبيتي",
    descriptionEn:
      "A full-zip plush-fleece jacket with a high stand collar, colour-blocked in mustard yellow, burgundy and charcoal, with two front pockets. Matching charcoal joggers with cuffed ankles complete the set — perfect for lounging at home or a quick trip out.",
    descriptionAr:
      "جاكيت فليس بسوستة كاملة وياقة عالية، بألوان متداخلة أصفر خردلي ونبيتي ورصاصي غامق، وفيه جيبين من قدام. ومعاه بنطلون جوجر رصاصي غامق بأستيك عند الرجل — مناسب للبيت أو لمشوار سريع.",
    images: [photo("2705")],
    variants: sizes(REGULAR),
    ageDays: 18,
  },
  {
    modelCode: "2706",
    titleEn: "Robot Appliqué Fleece Pyjama Set",
    titleAr: "طقم بيجامة فليس بأبليك الروبوت",
    descriptionEn:
      "A playful robot appliqué on a soft plush-fleece top with a contrast neckline and cuffs, paired with cosy cuffed joggers. Choose from two colourways: a camel top with navy joggers, or a burgundy top with charcoal-grey joggers.",
    descriptionAr:
      "أبليك روبوت لطيف على بلوزة فليس ناعمة برقبة وأساور بلون مختلف، ومعاها بنطلون جوجر دافي بأستيك عند الرجل. متوفر بلونين: بلوزة جملي مع بنطلون كحلي، أو بلوزة نبيتي مع بنطلون رصاصي.",
    images: [photo("2706", 1), photo("2706", 2)],
    variants: [...sizes(REGULAR, "Camel & Navy"), ...sizes(REGULAR, "Burgundy & Grey")],
    ageDays: 19,
  },
  {
    modelCode: "2707",
    titleEn: "Teddy Hooded Fleece Pyjama Set — Blue",
    titleAr: "طقم بيجامة فليس بكابيشون ودبدوب — أزرق",
    descriptionEn:
      "A hooded plush-fleece set in rich blue, featuring a cool teddy-in-sunglasses appliqué with “MUCHA” embroidery and contrast brown cuffs. Matching blue joggers with brown ankle cuffs make it one of the cosiest sets in the collection.",
    descriptionAr:
      "طقم فليس بكابيشون باللون الأزرق، عليه أبليك دبدوب لابس نضارة شمس وتطريز “MUCHA” وأساور بني. ومعاه بنطلون جوجر أزرق بأساور بني عند الرجل — من أدفى الأطقم في الكولكشن.",
    images: [photo("2707")],
    variants: sizes(REGULAR),
    isFeatured: true,
    ageDays: 20,
  },
  {
    modelCode: "2712",
    titleEn: "Hooded Zip-Up Fleece Set — Pink & Grey",
    titleAr: "طقم فليس بكابيشون وسوستة — بينك ورمادي",
    descriptionEn:
      "A soft hooded fleece jacket with a full zip, colour-blocked in candy pink and grey, with front pockets. It comes with straight grey joggers with cuffed ankles for an easy, matching look.",
    descriptionAr:
      "جاكيت فليس ناعم بكابيشون وسوستة كاملة، بلونين بينك ورمادي، وفيه جيوب من قدام. ومعاه بنطلون جوجر رمادي برجل مستقيمة وأستيك عند الرجل.",
    images: [photo("2712")],
    variants: sizes(REGULAR),
    ageDays: 21,
  },
].map((p) => ({
  ...p,
  category: "fleece-pyjama-sets",
  price: 750,
  compareAtPrice: 850,
  descriptionEn: p.descriptionEn + REGULAR_NOTE_EN,
  descriptionAr: p.descriptionAr + REGULAR_NOTE_AR,
}));

// Plus-size fleece sets, XL–3XL — same price as S–L: on sale EGP 750 (was 850)
const plusFleece: SeedProduct[] = [
  {
    modelCode: "92842",
    titleEn: "Plus-Size Hooded Zip-Up Fleece Set — Plum & Grey",
    titleAr: "طقم فليس بكابيشون وسوستة مقاسات كبيرة — بنفسجي ورمادي",
    descriptionEn:
      "Designed for curves: a generously cut hooded fleece jacket with a full zip, a deep plum yoke over a grey body, and side pockets. The relaxed grey joggers have an elastic waist for all-day comfort.",
    descriptionAr:
      "متصمم للمقاسات الكبيرة: جاكيت فليس بقصة واسعة بكابيشون وسوستة كاملة، الجزء العلوي بنفسجي غامق والباقي رمادي، وفيه جيوب جانبية. والبنطلون الجوجر الرمادي واسع ووسطه أستيك لراحة طول اليوم.",
    images: [photo("92842")],
    ageDays: 1,
  },
  {
    modelCode: "92843",
    titleEn: "Plus-Size Half-Zip Fleece Set — Navy & Sky Blue",
    titleAr: "طقم فليس نص سوستة مقاسات كبيرة — كحلي ولبني",
    descriptionEn:
      "A classic half-zip pullover in soft navy fleece with a sky-blue lined funnel collar, cut with dropped shoulders and extra room through the body. Matching navy joggers complete this easy, everyday set.",
    descriptionAr:
      "بلوزة نص سوستة كلاسيك من فليس كحلي ناعم بياقة عالية مبطنة لبني، بكتف نازل وقصة واسعة. ومعاها بنطلون جوجر كحلي لطقم سهل ومريح كل يوم.",
    images: [photo("92843")],
    ageDays: 2,
  },
  {
    modelCode: "92844",
    titleEn: "Plus-Size Half-Zip Fleece Set — Black & Coral",
    titleAr: "طقم فليس نص سوستة مقاسات كبيرة — أسود ومرجاني",
    descriptionEn:
      "Black plush fleece with a pop of coral inside the half-zip collar. A roomy pullover with dropped shoulders and matching black joggers — warm, flattering and easy to style.",
    descriptionAr:
      "فليس أسود ناعم مع لمسة مرجاني جوه ياقة النص سوستة. بلوزة واسعة بكتف نازل ومعاها بنطلون جوجر أسود — دافية وشكلها حلو وسهلة في التنسيق.",
    images: [photo("92844")],
    ageDays: 3,
  },
  {
    modelCode: "92845",
    titleEn: "Plus-Size Colour-Block Half-Zip Fleece Set — Sage, Beige & Burgundy",
    titleAr: "طقم فليس نص سوستة ألوان متداخلة مقاسات كبيرة — زيتي وبيج ونبيتي",
    descriptionEn:
      "A half-zip fleece pullover in three soft bands of burgundy, beige and sage green, with a roomy kangaroo pocket. Paired with sage-green joggers for a relaxed, generously cut fit.",
    descriptionAr:
      "بلوزة فليس نص سوستة بتلات درجات: نبيتي وبيج وأخضر زيتي فاتح، وفيها جيب كانجارو واسع. ومعاها بنطلون جوجر أخضر زيتي بقصة واسعة ومريحة.",
    images: [photo("92845")],
    ageDays: 4,
  },
  {
    modelCode: "92846",
    titleEn: "Plus-Size Geometric Hooded Fleece Set — Rust, Grey & Ice Blue",
    titleAr: "طقم فليس بكابيشون بتصميم هندسي مقاسات كبيرة — طوبي ورمادي ولبني",
    descriptionEn:
      "A statement hooded fleece jacket with a full zip and a geometric colour-block of rust, grey and ice blue, finished with light-blue cuffs and hem. Worn with soft grey joggers.",
    descriptionAr:
      "جاكيت فليس بكابيشون وسوستة كاملة بتصميم هندسي بألوان طوبي ورمادي ولبني فاتح، بأساور وأطراف لبني. ومعاه بنطلون جوجر رمادي ناعم.",
    images: [photo("92846")],
    isFeatured: true,
    ageDays: 5,
  },
  {
    modelCode: "92847",
    titleEn: "Plus-Size Hooded Zip-Up Fleece Set — Sky Blue & Plum",
    titleAr: "طقم فليس بكابيشون وسوستة مقاسات كبيرة — لبني وبنفسجي",
    descriptionEn:
      "A sky-blue hood and shoulders over a deep plum body: a cosy full-zip hooded fleece jacket with front pockets, matched with plum joggers with an elastic waist.",
    descriptionAr:
      "كابيشون وكتف لبني فوق جسم بنفسجي غامق: جاكيت فليس دافي بكابيشون وسوستة كاملة وجيوب، ومعاه بنطلون جوجر بنفسجي بوسط أستيك.",
    images: [photo("92847")],
    ageDays: 6,
  },
  {
    modelCode: "92848",
    titleEn: "Plus-Size Chevron Zip-Up Fleece Set — Lilac, Mint & Navy",
    titleAr: "طقم فليس بسوستة وتصميم شيفرون مقاسات كبيرة — ليلكي ومنت وكحلي",
    descriptionEn:
      "A stand-collar fleece jacket with a full zip and a flattering chevron colour-block of lilac, mint and navy, plus front pockets. Matching navy joggers with an elastic waist complete the set.",
    descriptionAr:
      "جاكيت فليس بياقة عالية وسوستة كاملة بتصميم شيفرون بألوان ليلكي ومنت وكحلي، وفيه جيوب من قدام. ومعاه بنطلون جوجر كحلي بوسط أستيك.",
    images: [photo("92848")],
    isFeatured: true,
    ageDays: 7,
  },
  {
    modelCode: "92849",
    titleEn: "Plus-Size Shawl-Collar Fleece Set — Aqua & Lilac",
    titleAr: "طقم فليس بياقة شال مقاسات كبيرة — تركواز وليلكي",
    descriptionEn:
      "A soft aqua fleece pullover with a wrap-style shawl collar lined in lilac, relaxed through the body with dropped shoulders. Paired with matching aqua joggers for head-to-toe comfort.",
    descriptionAr:
      "بلوزة فليس تركواز ناعمة بياقة شال مبطنة ليلكي، بقصة واسعة وكتف نازل. ومعاها بنطلون جوجر تركواز للراحة من فوق لتحت.",
    images: [photo("92849")],
    ageDays: 8,
  },
].map((p) => ({
  ...p,
  category: "plus-size-fleece-sets",
  price: 750,
  compareAtPrice: 850,
  variants: sizes(PLUS),
  descriptionEn: p.descriptionEn + PLUS_NOTE_EN,
  descriptionAr: p.descriptionAr + PLUS_NOTE_AR,
}));

// Plus-size tracksuits, XL–3XL — EGP 950
const plusTracksuits: SeedProduct[] = [
  {
    modelCode: "25108",
    titleEn: "Plus-Size Chevron Hooded Tracksuit — Black, Grey & Pink",
    titleAr: "تريننج بكابيشون وتصميم شيفرون مقاسات كبيرة — أسود ورمادي وبينك",
    descriptionEn:
      "A sporty two-piece in a smooth, lightweight knit: a hooded zip jacket with grey sleeves, a drawstring hood and a pink chevron across the chest, with ribbed cuffs and front pockets. The black joggers have grey and pink side stripes and cuffed ankles.",
    descriptionAr:
      "طقم رياضي من قماش ناعم وخفيف: جاكيت بسوستة وكابيشون برباط، أكمامه رمادي وعلى الصدر شيفرون بينك، بأساور ريب وجيوب. والبنطلون الجوجر أسود بخطوط جانبية رمادي وبينك وأستيك عند الرجل.",
    images: [photo("25108")],
    isFeatured: true,
    ageDays: 9,
  },
  {
    modelCode: "25106",
    titleEn: "Plus-Size Hooded Tracksuit — White & Camel",
    titleAr: "تريننج بكابيشون مقاسات كبيرة — أبيض وجملي",
    descriptionEn:
      "Fresh white with camel panels: a hooded zip jacket with a drawstring hood and front pockets, paired with white joggers with camel side panels and cuffed ankles. Light, soft and easy to wear out.",
    descriptionAr:
      "أبيض مع تفاصيل جملي: جاكيت بسوستة وكابيشون برباط وجيوب، ومعاه بنطلون جوجر أبيض بقطع جانبية جملي وأستيك عند الرجل. خفيف وناعم ومناسب للخروج.",
    images: [photo("25106")],
    ageDays: 10,
  },
  {
    modelCode: "2602",
    titleEn: "Plus-Size Colour-Block Hooded Tracksuit — Navy & Sky Blue",
    titleAr: "تريننج بكابيشون ألوان متداخلة مقاسات كبيرة — كحلي ولبني",
    descriptionEn:
      "A relaxed hooded tracksuit colour-blocked in navy and sky blue, with a full zip, a drawstring hood and a roomy kangaroo pocket. It comes with navy joggers with cuffed ankles.",
    descriptionAr:
      "تريننج واسع بكابيشون بلونين كحلي ولبني، بسوستة كاملة وكابيشون برباط وجيب كانجارو واسع. ومعاه بنطلون جوجر كحلي بأستيك عند الرجل.",
    images: [photo("2602")],
    ageDays: 11,
  },
  {
    modelCode: "99001",
    titleEn: "Plus-Size Stand-Collar Tracksuit — Black, Red & White",
    titleAr: "تريننج بياقة عالية مقاسات كبيرة — أسود وأحمر وأبيض",
    descriptionEn:
      "A bold sporty tracksuit: a black zip jacket with a high stand collar, a red yoke and a white chevron stripe. The black joggers have a white side stripe and cuffed ankles.",
    descriptionAr:
      "تريننج رياضي جريء: جاكيت أسود بسوستة وياقة عالية، الجزء العلوي أحمر وعليه شيفرون أبيض. والبنطلون الجوجر أسود بخط جانبي أبيض وأستيك عند الرجل.",
    images: [photo("99001")],
    ageDays: 12,
  },
  {
    modelCode: "99002",
    titleEn: "Plus-Size Stand-Collar Tracksuit — Navy & Pink",
    titleAr: "تريننج بياقة عالية مقاسات كبيرة — كحلي وبينك",
    descriptionEn:
      "A navy zip jacket with a stand collar, a soft pink yoke and three white stripes, paired with straight-leg navy trousers. Smart enough for errands, comfortable enough for home.",
    descriptionAr:
      "جاكيت كحلي بسوستة وياقة عالية، الجزء العلوي بينك فاتح وعليه تلات خطوط بيضا، ومعاه بنطلون كحلي برجل مستقيمة. شيك للمشاوير ومريح للبيت.",
    images: [photo("99002")],
    ageDays: 13,
  },
].map((p) => ({
  ...p,
  category: "plus-size-tracksuits",
  price: 950,
  variants: sizes(PLUS),
  descriptionEn: p.descriptionEn + PLUS_NOTE_EN,
  descriptionAr: p.descriptionAr + PLUS_NOTE_AR,
}));

// Kids fleece pyjama sets — EGP 550, size 10 years only for now.
// Photos: public/images/Real Products/kids. Model codes 31xx (boys) and 32xx (girls) are
// placeholders until the real ones are known. Four designs are photographed on both a boy
// and a girl, so they're listed in each subcategory, each with its own stock.
const KIDS_SIZES = ["10Y"];
const KIDS_NOTE_EN = "\n\nCurrently available in size 10 years (10Y).";
const KIDS_NOTE_AR = "\n\nمتوفر حالياً بمقاس 10 سنين (10Y).";

const bunny = {
  titleEn: "Bunny Hooded Fleece Pyjama Set — Sky Blue & Grey",
  titleAr: "طقم بيجامة فليس بكابيشون وأبليك الأرنب — لبني ورمادي",
  descriptionEn:
    "A super-soft plush-fleece hoodie in sky blue with a grey front panel and a sweet bunny appliqué dreaming of ice cream. It comes with matching sky-blue joggers with cuffed ankles — warm and cosy for winter nights.",
  descriptionAr:
    "هودي فليس ناعم جداً لونه لبني بصدر رمادي، وعليه أبليك أرنب لطيف بيحلم بآيس كريم. ومعاه بنطلون جوجر لبني بأستيك عند الرجل — دافي ومريح لليالي الشتا.",
};
const colourBlockZip = {
  titleEn: "Colour-Block Zip-Up Fleece Set — White, Yellow & Brown",
  titleAr: "طقم فليس بسوستة وكابيشون ألوان متداخلة — أبيض وأصفر وبني",
  descriptionEn:
    "A hooded full-zip plush-fleece jacket colour-blocked in white, sunny yellow and chocolate brown, with front pockets. Matching brown joggers with cuffed ankles complete the set.",
  descriptionAr:
    "جاكيت فليس بكابيشون وسوستة كاملة بألوان متداخلة أبيض وأصفر وبني شوكولاتة، وفيه جيوب من قدام. ومعاه بنطلون جوجر بني بأستيك عند الرجل.",
};
const googlyEyes = {
  titleEn: "Googly-Eyes Hooded Fleece Pyjama Set — Lime & Beige",
  titleAr: "طقم بيجامة فليس بكابيشون ووش ضاحك — ليموني وبيج",
  descriptionEn:
    "A fun lime-green plush-fleece hoodie with a big googly-eyed smiley face, a beige hood, beige shoulder panels and a kangaroo pocket. Paired with matching lime joggers for a playful, cosy look.",
  descriptionAr:
    "هودي فليس ليموني عليه وش ضاحك بعيون كبيرة، بكابيشون وكتف بيج وجيب كانجارو. ومعاه بنطلون جوجر ليموني — طقم مرح ودافي.",
};
const gamer = {
  titleEn: "Gamer Hooded Fleece Pyjama Set — Royal Blue",
  titleAr: "طقم بيجامة فليس بكابيشون وطبعة جيمر — أزرق ملكي",
  descriptionEn:
    "A royal-blue plush-fleece hoodie with a colourful embroidered game character and lettering on the chest, paired with matching royal-blue joggers with cuffed ankles.",
  descriptionAr:
    "هودي فليس أزرق ملكي عليه تطريز ملون لشخصية جيم وكتابة على الصدر، ومعاه بنطلون جوجر أزرق ملكي بأستيك عند الرجل.",
};

const boys: Omit<SeedProduct, "category" | "price" | "variants" | "ageDays">[] = [
  { modelCode: "3101", ...bunny, images: [photo("3101")] },
  {
    modelCode: "3102",
    titleEn: "Pixel Game Fleece Pyjama Set — Forest Green",
    titleAr: "طقم بيجامة فليس بطبعة جيم بكسل — أخضر غامق",
    descriptionEn:
      "For little gamers: a forest-green plush-fleece crew-neck top with an embroidered pixel-art game face and lettering, paired with matching green joggers with cuffed ankles. Soft, warm and easy to move in.",
    descriptionAr:
      "لعشاق الجيمز: بلوزة فليس خضرا غامق برقبة دايرة وعليها تطريز وش جيم بكسل وكتابة، ومعاها بنطلون جوجر أخضر بأستيك عند الرجل. ناعمة ودافية ومريحة في الحركة.",
    images: [photo("3102")],
  },
  { modelCode: "3103", ...colourBlockZip, images: [photo("3103")] },
  { modelCode: "3104", ...googlyEyes, images: [photo("3104")] },
  { modelCode: "3105", ...gamer, images: [photo("3105")] },
];

const girls: Omit<SeedProduct, "category" | "price" | "variants" | "ageDays">[] = [
  { modelCode: "3201", ...bunny, images: [photo("3201")] },
  { modelCode: "3202", ...colourBlockZip, images: [photo("3202")] },
  { modelCode: "3203", ...googlyEyes, images: [photo("3203")] },
  { modelCode: "3204", ...gamer, images: [photo("3204")] },
  {
    modelCode: "3205",
    titleEn: "Honey Bear Fleece Pyjama Set — White & Royal Blue",
    titleAr: "طقم بيجامة فليس بأبليك الدبدوب — أبيض وأزرق ملكي",
    descriptionEn:
      "A snow-white plush-fleece top with royal-blue shoulders and cuffs and a cuddly honey-bear appliqué, paired with matching royal-blue joggers with cuffed ankles. Soft, bright and super cosy.",
    descriptionAr:
      "بلوزة فليس بيضا بكتف وأساور أزرق ملكي وعليها أبليك دبدوب العسل، ومعاها بنطلون جوجر أزرق ملكي بأستيك عند الرجل. ناعمة ومبهجة ودافية جداً.",
    images: [photo("3205")],
  },
  {
    modelCode: "3206",
    titleEn: "Critter Patch Fleece Pyjama Set — Berry & White",
    titleAr: "طقم بيجامة فليس بأبليك صغير — توتي وأبيض",
    descriptionEn:
      "A berry-pink plush-fleece top with a white collar and yoke and one contrast white sleeve, finished with a cute little critter patch on the chest. Paired with matching berry joggers with cuffed ankles.",
    descriptionAr:
      "بلوزة فليس لون توتي بياقة وكتف أبيض وكم واحد أبيض، وعليها أبليك صغير لطيف على الصدر. ومعاها بنطلون جوجر توتي بأستيك عند الرجل.",
    images: [photo("3206")],
  },
];

const kidsProduct = (category: "boys" | "girls", prefixEn: string, prefixAr: string) =>
  (p: (typeof boys)[number]): SeedProduct => ({
    ...p,
    category,
    titleEn: `${prefixEn} ${p.titleEn}`,
    // "طقم بيجامة فليس …" → "طقم بيجامة فليس ولادي …"
    titleAr: p.titleAr.replace(/^(طقم (?:بيجامة )?فليس)/, `$1 ${prefixAr}`),
    descriptionEn: p.descriptionEn + KIDS_NOTE_EN,
    descriptionAr: p.descriptionAr + KIDS_NOTE_AR,
    price: 550,
    variants: sizes(KIDS_SIZES),
    ageDays: 0,
  });

// The newest arrivals: alternate boys and girls so "New arrivals" shows both.
const kidsBoys = boys.map(kidsProduct("boys", "Boys'", "ولادي"));
const kidsGirls = girls.map(kidsProduct("girls", "Girls'", "بناتي"));
const kids: SeedProduct[] = Array.from({ length: Math.max(kidsBoys.length, kidsGirls.length) }, (_, i) => [kidsGirls[i], kidsBoys[i]])
  .flat()
  .filter((p): p is SeedProduct => Boolean(p))
  // Minutes apart, newest first.
  .map((p, i) => ({ ...p, ageDays: i / (24 * 60) }));

export const products: SeedProduct[] = [...kids, ...plusFleece, ...plusTracksuits, ...fleecePyjamas];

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

We design soft fleece pyjama sets in S to L and generous plus-size fleece sets and tracksuits in XL, 2XL and 3XL — warm, easy pieces made for real life at home and out.`,
    bodyAr: `أرزو براند مصري بيعمل ملابس بيتي مريحة لكل الأجسام ولكل البيوت.

بنصمم بيجامات فليس ناعمة بمقاسات من S لـ L، وأطقم فليس وتريننجات بقصّات واسعة بمقاسات XL و2XL و3XL — قطع دافية وسهلة معمولة للحياة اليومية في البيت وبره.`,
  },
];

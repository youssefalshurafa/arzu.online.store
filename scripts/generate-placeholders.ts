/**
 * Generates on-brand SVG placeholder artwork for the sample catalogue:
 *   public/images/products/<modelCode>-{1,2,3}.svg
 *   public/images/hero.svg, public/images/placeholder.svg
 * Replace them with real product photography (or image URLs in the admin) any time.
 *
 * Run: npm run images:placeholders
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { products, type Silhouette } from "../prisma/seed-data";

const root = join(process.cwd(), "public", "images");
mkdirSync(join(root, "products"), { recursive: true });

const STONE = "#F4F0EA";
const INK = "#1F1D1B";

function hexToRgb(hex: string) {
  const value = parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function mix(a: string, b: string, weight: number) {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  const c = (x: number, y: number) => Math.round(x * (1 - weight) + y * weight).toString(16).padStart(2, "0");
  return `#${c(r1, r2)}${c(g1, g2)}${c(b1, b2)}`;
}

function garment(shape: Silhouette, color: string) {
  const shade = mix(color, "#000000", 0.18);
  const light = mix(color, "#FFFFFF", 0.18);

  if (shape === "robe") {
    return `
    <path d="M250 160 Q300 182 350 160 L382 176 L470 330 L430 352 L386 262 L424 700 Q300 728 176 700 L214 262 L170 352 L130 330 L218 176 Z" fill="${color}"/>
    <path d="M250 160 Q300 182 350 160 L340 172 Q300 196 260 172 Z" fill="${shade}"/>
    <path d="M300 186 L300 700" stroke="${shade}" stroke-width="3" opacity="0.6"/>
    ${[230, 290, 350, 410, 470].map((y) => `<circle cx="300" cy="${y}" r="5" fill="${light}" stroke="${shade}" stroke-width="1.5"/>`).join("")}
    <path d="M222 470 Q236 500 226 540" stroke="${shade}" stroke-width="3" fill="none" opacity="0.5"/>
    <path d="M378 470 Q364 500 374 540" stroke="${shade}" stroke-width="3" fill="none" opacity="0.5"/>
    <path d="M176 700 Q300 728 424 700 L426 712 Q300 742 174 712 Z" fill="${shade}"/>`;
  }

  const set = `
    <path d="M210 190 L390 190 L402 420 L198 420 Z" fill="${color}"/>
    <path d="M210 190 L150 216 L118 400 L160 412 L196 262 Z" fill="${color}"/>
    <path d="M390 190 L450 216 L482 400 L440 412 L404 262 Z" fill="${color}"/>
    <rect x="116" y="396" width="46" height="18" rx="6" fill="${shade}" transform="rotate(4 139 405)"/>
    <rect x="438" y="396" width="46" height="18" rx="6" fill="${shade}" transform="rotate(-4 461 405)"/>
    <ellipse cx="300" cy="188" rx="48" ry="22" fill="${shade}"/>
    <ellipse cx="300" cy="184" rx="34" ry="13" fill="${light}"/>
    <rect x="238" y="320" width="124" height="62" rx="12" fill="none" stroke="${shade}" stroke-width="4"/>
    <rect x="198" y="404" width="204" height="18" rx="4" fill="${shade}"/>
    <rect x="214" y="434" width="172" height="20" rx="5" fill="${shade}"/>
    <path d="M216 454 L298 454 L290 716 L222 716 Z" fill="${color}"/>
    <path d="M302 454 L384 454 L378 716 L310 716 Z" fill="${color}"/>
    <rect x="220" y="706" width="72" height="16" rx="5" fill="${shade}"/>
    <rect x="308" y="706" width="72" height="16" rx="5" fill="${shade}"/>
    <path d="M292 444 L288 470 M308 444 L312 470" stroke="${light}" stroke-width="3"/>`;

  if (shape === "kids") {
    return `<g transform="translate(75 120) scale(0.75)">
      <circle cx="258" cy="150" r="20" fill="${shade}"/>
      <circle cx="342" cy="150" r="20" fill="${shade}"/>
      ${set}
    </g>`;
  }
  return set;
}

function frame(content: string, bg: string) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800" width="600" height="800">
  <rect width="600" height="800" fill="${bg}"/>
  <circle cx="470" cy="150" r="190" fill="#FFFFFF" opacity="0.28"/>
  <circle cx="110" cy="690" r="150" fill="#FFFFFF" opacity="0.18"/>
  ${content}
</svg>
`;
}

function texture(color: string, code: string, sizes: string) {
  const base = mix(color, STONE, 0.15);
  const rib = mix(color, "#000000", 0.08);
  const ribs = Array.from({ length: 40 }, (_, i) => `<rect x="${i * 15}" y="0" width="7" height="800" fill="${rib}" opacity="0.35"/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800" width="600" height="800">
  <rect width="600" height="800" fill="${base}"/>
  ${ribs}
  <g transform="rotate(-6 300 400)">
    <rect x="170" y="300" width="260" height="170" rx="10" fill="${STONE}"/>
    <circle cx="300" cy="322" r="7" fill="${base}"/>
    <text x="300" y="380" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="30" letter-spacing="10" fill="${INK}">ARZU</text>
    <text x="300" y="418" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="16" letter-spacing="2" fill="${INK}" opacity="0.6">MODEL #${code}</text>
    <text x="300" y="446" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="14" letter-spacing="2" fill="${INK}" opacity="0.5">${sizes}</text>
  </g>
</svg>
`;
}

let written = 0;
for (const product of products) {
  const sizes = Object.keys(product.stock).join(" · ");
  const bg = mix(product.color, STONE, 0.82);
  const detailBg = mix(product.color, STONE, 0.7);
  const files: [string, string][] = [
    [`${product.modelCode}-1.svg`, frame(garment(product.silhouette, product.color), bg)],
    [
      `${product.modelCode}-2.svg`,
      frame(`<g transform="translate(-180 -120) scale(1.6)">${garment(product.silhouette, product.color)}</g>`, detailBg),
    ],
    [`${product.modelCode}-3.svg`, texture(product.color, product.modelCode, sizes)],
  ];
  for (const [name, svg] of files) {
    writeFileSync(join(root, "products", name), svg);
    written++;
  }
}

const heroPieces = [
  { shape: "set" as const, color: "#C9A2A0", x: -40, y: 70, s: 1 },
  { shape: "robe" as const, color: "#3D4A63", x: 330, y: 20, s: 1.08 },
  { shape: "kids" as const, color: "#9DB8CF", x: 700, y: 150, s: 0.95 },
];
const hero = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900" width="1200" height="900">
  <rect width="1200" height="900" fill="#EDE6DC"/>
  <circle cx="900" cy="220" r="320" fill="#FFFFFF" opacity="0.35"/>
  <circle cx="220" cy="760" r="260" fill="#E3D3CF" opacity="0.6"/>
  ${heroPieces.map((p) => `<g transform="translate(${p.x} ${p.y}) scale(${p.s})">${garment(p.shape, p.color)}</g>`).join("\n  ")}
</svg>
`;
writeFileSync(join(root, "hero.svg"), hero);

writeFileSync(
  join(root, "placeholder.svg"),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800" width="600" height="800">
  <rect width="600" height="800" fill="${STONE}"/>
  <text x="300" y="410" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="34" letter-spacing="14" fill="${INK}" opacity="0.35">ARZU</text>
</svg>
`,
);
written += 2;

console.log(`✓ wrote ${written} placeholder images to public/images`);

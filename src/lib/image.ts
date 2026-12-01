// Hosts listed in next.config.ts `images.remotePatterns` go through image optimization.
const OPTIMIZED_HOSTS = new Set(["res.cloudinary.com", "images.unsplash.com", "i.imgur.com"]);

/** Whether next/image may optimize this src; other hosts and SVGs are served as-is. */
export function canOptimize(src: string): boolean {
  if (src.toLowerCase().endsWith(".svg")) return false;
  if (src.startsWith("/")) return true;
  try {
    return OPTIMIZED_HOSTS.has(new URL(src).hostname);
  } catch {
    return false;
  }
}

export const PLACEHOLDER_IMAGE = "/images/placeholder.svg";

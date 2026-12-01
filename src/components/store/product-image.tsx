import Image, { type ImageProps } from "next/image";
import { canOptimize, PLACEHOLDER_IMAGE } from "@/lib/image";

type ProductImageProps = Omit<ImageProps, "src" | "alt"> & { src?: string | null; alt: string };

/** next/image wrapper: optimizes allow-listed hosts, serves other URLs and SVGs as-is. */
export function ProductImage({ src, alt, ...props }: ProductImageProps) {
  const resolved = src || PLACEHOLDER_IMAGE;
  return <Image src={resolved} alt={alt} unoptimized={!canOptimize(resolved)} {...props} />;
}

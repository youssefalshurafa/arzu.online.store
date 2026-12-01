import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";

export default function AdminNotFound() {
  return (
    <div className="py-20 text-center">
      <h1 className="text-2xl font-semibold">Not found</h1>
      <p className="mt-2 text-sm text-muted">This record does not exist or was deleted.</p>
      <Link href="/admin" className={buttonClasses("outline", "md", "mt-6")}>
        Back to overview
      </Link>
    </div>
  );
}

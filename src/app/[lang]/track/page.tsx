import type { Metadata } from "next";
import { getDictionary } from "@/lib/i18n/server";
import { TrackOrderForm } from "@/components/store/auth-forms";

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary();
  return { title: dict.track.title };
}

export default async function TrackPage() {
  const dict = await getDictionary();
  return (
    <div className="container-page max-w-md py-14">
      <h1 className="font-display text-4xl font-medium">{dict.track.title}</h1>
      <p className="mt-2 text-sm text-muted">{dict.track.intro}</p>
      <div className="mt-8 rounded-2xl border border-line bg-surface p-6">
        <TrackOrderForm />
      </div>
    </div>
  );
}

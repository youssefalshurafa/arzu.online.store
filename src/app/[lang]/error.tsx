"use client";

import { useEffect } from "react";
import { useDictionary } from "@/components/providers/dictionary-provider";
import { Button } from "@/components/ui/button";

export default function StoreError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { dict } = useDictionary();

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="container-page flex min-h-[50vh] flex-col items-center justify-center py-20 text-center">
      <h1 className="font-display text-3xl font-medium">{dict.error.title}</h1>
      <p className="mt-2 text-muted">{dict.error.text}</p>
      <Button type="button" className="mt-8" onClick={reset}>
        {dict.error.retry}
      </Button>
    </div>
  );
}

"use client";

import { createContext, use, type ReactNode } from "react";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";

type DictionaryContextValue = { locale: Locale; dict: Dictionary };

const DictionaryContext = createContext<DictionaryContextValue | null>(null);

export function DictionaryProvider({ locale, dict, children }: DictionaryContextValue & { children: ReactNode }) {
  return <DictionaryContext value={{ locale, dict }}>{children}</DictionaryContext>;
}

export function useDictionary(): DictionaryContextValue {
  const value = use(DictionaryContext);
  if (!value) throw new Error("useDictionary must be used inside <DictionaryProvider>");
  return value;
}

"use client";

import { Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { parseExploreQuery } from "@/lib/explore-query";

type ExploreSearchBarProps = {
  initialQuery?: string;
  query?: string;
  action?: string;
  /** landing = cream public chrome; app = dark app shell */
  variant?: "landing" | "app";
  placeholder?: string;
};

export function ExploreSearchBar({
  initialQuery,
  query,
  action = "/search",
  variant = "landing",
  placeholder = "Find people — e.g. AI founders in Tirana",
}: ExploreSearchBarProps) {
  const router = useRouter();
  const seed = initialQuery ?? query ?? "";
  const [value, setValue] = useState(seed);
  const [pending, startTransition] = useTransition();
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSent = useRef(seed);

  useEffect(() => {
    if (seed !== lastSent.current) {
      setValue(seed);
      lastSent.current = seed;
    }
  }, [seed]);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  function navigate(next: string) {
    const trimmed = parseExploreQuery(next);
    if (trimmed === lastSent.current) return;
    lastSent.current = trimmed;
    const href = trimmed
      ? `${action}?q=${encodeURIComponent(trimmed)}`
      : action;
    startTransition(() => {
      router.replace(href, { scroll: false });
    });
  }

  function onChange(next: string) {
    setValue(next);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => navigate(next), 350);
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (debounceRef.current) clearTimeout(debounceRef.current);
    navigate(value);
  }

  function onClear() {
    setValue("");
    if (debounceRef.current) clearTimeout(debounceRef.current);
    navigate("");
  }

  const landing = variant === "landing";

  return (
    <form
      role="search"
      action={action}
      onSubmit={onSubmit}
      className="mt-3"
      aria-busy={pending}
    >
      <label className="relative block">
        <span className="sr-only">Search people</span>
        <Search
          className={`pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 ${
            landing ? "text-[var(--l-muted,#5c5c5c)]" : "text-croxane-muted"
          }`}
          strokeWidth={1.75}
        />
        <input
          type="search"
          name="q"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          maxLength={500}
          autoComplete="off"
          enterKeyHint="search"
          className={
            landing
              ? "w-full rounded-full border border-[var(--l-line,#d6d4ce)] bg-white py-2.5 pr-10 pl-10 text-sm text-[var(--l-ink,#0c0c0c)] outline-none placeholder:text-[var(--l-muted,#5c5c5c)] focus:border-[var(--l-accent,#ff5c7a)]"
              : "w-full rounded-full border border-croxane-border bg-croxane-charcoal/60 py-2.5 pr-10 pl-10 text-sm text-croxane-white outline-none placeholder:text-croxane-muted focus:border-croxane-coral"
          }
        />
        {value ? (
          <button
            type="button"
            onClick={onClear}
            className={
              landing
                ? "absolute top-1/2 right-2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[var(--l-muted,#5c5c5c)] hover:bg-[var(--l-bg-deep,#ebe9e4)] hover:text-[var(--l-ink,#0c0c0c)]"
                : "absolute top-1/2 right-2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-croxane-muted hover:bg-croxane-ink hover:text-croxane-white"
            }
            aria-label="Clear search"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        ) : null}
      </label>
    </form>
  );
}

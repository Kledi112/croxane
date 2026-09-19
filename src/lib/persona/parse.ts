import {
  croxanePassportSchema,
  type CroxanePassport,
  type PassportItem,
} from "@/lib/persona/schema";

export type ParsePassportResult =
  | { ok: true; passport: CroxanePassport; jsonText: string }
  | { ok: false; error: string };

function extractJsonCandidate(raw: string): string | null {
  const labeled =
    /```(?:json)?\s*CROXANE_PASSPORT\s*([\s\S]*?)```/i.exec(raw) ??
    /```CROXANE_PASSPORT\s*([\s\S]*?)```/i.exec(raw);

  if (labeled?.[1]) {
    return labeled[1].trim();
  }

  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(raw);
  if (fenced?.[1]?.includes('"items"')) {
    return fenced[1].trim();
  }

  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start >= 0 && end > start) {
    const slice = raw.slice(start, end + 1);
    if (slice.includes('"items"')) {
      return slice;
    }
  }

  return null;
}

export function parsePassportPaste(raw: string): ParsePassportResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: "Paste is empty" };
  }

  const candidate = extractJsonCandidate(trimmed);
  if (!candidate) {
    return {
      ok: false,
      error:
        "Could not find a CROXANE_PASSPORT JSON block. Include a fenced ```json CROXANE_PASSPORT block.",
    };
  }

  let parsedUnknown: unknown;
  try {
    parsedUnknown = JSON.parse(candidate);
  } catch {
    return {
      ok: false,
      error: "Passport JSON is invalid. Fix the JSON and try again.",
    };
  }

  const parsed = croxanePassportSchema.safeParse(parsedUnknown);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Passport failed validation",
    };
  }

  return {
    ok: true,
    passport: parsed.data,
    jsonText: candidate,
  };
}

export function normalizeItemsForInsert(
  items: PassportItem[],
  discoveries: string[] | undefined,
  seeking?: CroxanePassport["seeking"],
  offering?: CroxanePassport["offering"],
) {
  const rows = items.map((item, index) => ({
    category: item.category,
    content: item.content,
    status: item.status ?? null,
    importance: item.importance ?? null,
    confidence: item.confidence ?? null,
    privacyLevel: item.privacy_level ?? "UNCERTAIN",
    socialRelevance: item.social_relevance ?? null,
    sortOrder: index,
  }));

  const existingDiscoveryTexts = new Set(
    rows
      .filter((r) => r.category === "discoveries")
      .map((r) => r.content.toLowerCase()),
  );

  (discoveries ?? []).slice(0, 3).forEach((text, i) => {
    if (existingDiscoveryTexts.has(text.toLowerCase())) return;
    rows.push({
      category: "discoveries",
      content: text,
      status: "CURRENT",
      importance: 5,
      confidence: 4,
      privacyLevel: "PUBLIC_SAFE",
      socialRelevance: 5,
      sortOrder: rows.length + i,
    });
  });

  for (const item of seeking ?? []) {
    rows.push({
      category: "seeking",
      content: `[${item.kind}] ${item.content}`,
      status: "CURRENT",
      importance: 5,
      confidence: 4,
      privacyLevel: "DISCOVERABLE",
      socialRelevance: 5,
      sortOrder: rows.length,
    });
  }

  for (const item of offering ?? []) {
    rows.push({
      category: "offering",
      content: `[${item.kind}] ${item.content}`,
      status: "CURRENT",
      importance: 5,
      confidence: 4,
      privacyLevel: "PUBLIC_SAFE",
      socialRelevance: 5,
      sortOrder: rows.length,
    });
  }

  return rows;
}

export function pickDiscoveries(
  passport: CroxanePassport,
  max = 3,
): string[] {
  const fromField = (passport.discoveries ?? [])
    .map((d) => d.trim())
    .filter(Boolean);

  if (fromField.length > 0) {
    return fromField.slice(0, max);
  }

  return passport.items
    .filter((i) => i.category === "discoveries")
    .map((i) => i.content)
    .slice(0, max);
}

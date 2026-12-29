/**
 * Parse raw player names from Messenger / Viber / WhatsApp / Reclub text.
 * Supports:
 * - Plain lines: "Juan Dela Cruz"
 * - Numbered lists: "1. Juan", "1) Maria", "02 - Pedro"
 * - Bulleted lists: "- Ana", "• Ben", "* Carlo"
 * - Comma-separated single line: "Juan, Maria, Pedro"
 */
export function parsePlayerList(raw: string): string[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];

  const rawLines = trimmed.includes('\n')
    ? trimmed.split(/\r?\n/)
    : trimmed.includes(',')
      ? trimmed.split(',')
      : [trimmed];

  const seen = new Set<string>();
  const names: string[] = [];

  for (const line of rawLines) {
    let clean = line
      .replace(/^\s*(?:\d+[.)\-:]|[-•*✓✔☑–—])\s*/u, '')
      .replace(/\s*\([^)]*\)\s*$/u, (m) => {
        // Strip trailing status notes like "(paid)" or "(late)" if short
        return m.length <= 16 ? '' : m;
      })
      .replace(/\s+/g, ' ')
      .trim();

    // Ignore obvious header/empty lines
    if (!clean) continue;
    if (/^(players?|waitlist|confirmed|going|attendees?|roster)[:\s]*$/i.test(clean)) {
      continue;
    }
    if (clean.length > 48) {
      clean = clean.slice(0, 48).trim();
    }

    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    names.push(clean);
  }

  return names;
}

export interface ReclubImportResult {
  names: string[];
  error?: string;
}

/**
 * Best-effort public Reclub URL attendee fetcher.
 * Reclub often blocks cross-origin requests or requires auth, so this
 * always returns a clean fallback error instructing paste import.
 */
export async function tryImportReclubUrl(url: string): Promise<ReclubImportResult> {
  const cleaned = url.trim();
  if (!cleaned) {
    return { names: [], error: 'Enter a Reclub link.' };
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(cleaned.startsWith('http') ? cleaned : `https://${cleaned}`);
  } catch {
    return { names: [], error: 'Invalid URL. Paste names below instead.' };
  }

  if (!/reclub/i.test(parsedUrl.hostname)) {
    return { names: [], error: 'Not a Reclub link. Paste names below.' };
  }

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch(parsedUrl.toString(), {
      signal: controller.signal,
      mode: 'cors',
    });
    window.clearTimeout(timeout);

    if (!res.ok) {
      return { names: [], error: 'Reclub blocked fetch. Paste list below.' };
    }

    const html = await res.text();
    // Try extracting JSON-LD / attendee-like blocks if public HTML is returned
    const names = extractNamesFromHtml(html);
    if (names.length < 2) {
      return { names: [], error: 'No public attendee list found. Paste below.' };
    }
    return { names };
  } catch {
    window.clearTimeout(timeout);
    return { names: [], error: 'CORS or auth wall. Paste names below.' };
  }
}

function extractNamesFromHtml(html: string): string[] {
  const found = new Set<string>();
  const nameMatches = html.matchAll(/"display_?name"\s*:\s*"([^"]{2,40})"/gi);
  for (const m of nameMatches) {
    const n = m[1].trim();
    if (n) found.add(n);
  }
  return Array.from(found);
}

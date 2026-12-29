export const MENU_SHEET_CSV_URL =
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vSxp8kO8b2ZL-SJs2FUYAY1_ckhFDmi8VTs44onNUQ-xzNOBvw8kL6p6Ou4fr4yn3P5XCpomaFLGzTB/pub?output=csv';

export interface SheetMenuItem {
  id: string;
  name: string;
  description: string;
  price: string;
  numericPrice: number | null;
  category: string;
  imageUrl: string;
  initials: string;
}

/**
 * RFC-4180 compliant CSV parser handling quoted fields, escaped quotes,
 * embedded commas, CRLF/LF/CR line endings, and leading UTF-8 BOM.
 */
function parseCsvRows(raw: string): string[][] {
  const text = raw.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && text[i + 1] === '\n') {
        i++;
      }
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) {
        rows.push(row);
      }
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  row.push(field.trim());
  if (row.some((cell) => cell.length > 0)) {
    rows.push(row);
  }

  return rows;
}

function getInitials(name: string): string {
  const parts = name
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'CE';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function normalizeImageUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return '';
    }
    // Request a crisp, fast crop from Unsplash when no sizing params exist
    if (
      parsed.hostname.includes('images.unsplash.com') &&
      !parsed.searchParams.has('w')
    ) {
      parsed.searchParams.set('auto', 'format');
      parsed.searchParams.set('fit', 'crop');
      parsed.searchParams.set('w', '800');
      parsed.searchParams.set('q', '80');
      return parsed.toString();
    }
    return parsed.toString();
  } catch {
    return '';
  }
}

function formatPrice(rawPrice: string): { display: string; num: number | null } {
  const cleaned = rawPrice.trim();
  if (!cleaned) return { display: 'Market', num: null };
  const match = cleaned.match(/[\d,]+(?:\.\d{1,2})?/);
  const num = match ? Number(match[0].replace(/,/g, '')) : null;
  if (cleaned.includes('₹') || cleaned.toLowerCase().includes('rs')) {
    return { display: cleaned, num };
  }
  if (num !== null && !Number.isNaN(num)) {
    return { display: `₹${cleaned}`, num };
  }
  return { display: cleaned, num };
}

function findColumnIndex(headers: string[], candidates: string[]): number {
  const normalized = headers.map((h) => h.toLowerCase().trim());
  for (const candidate of candidates) {
    const idx = normalized.findIndex((h) => h.includes(candidate));
    if (idx !== -1) return idx;
  }
  return -1;
}

export function parseMenuCsv(csvText: string): SheetMenuItem[] {
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) return [];

  const headers = rows[0];
  const nameIdx = findColumnIndex(headers, ['food item', 'item', 'name', 'dish']);
  const descIdx = findColumnIndex(headers, ['description', 'desc', 'details', 'notes']);
  const priceIdx = findColumnIndex(headers, ['price', 'rate', 'cost']);
  const catIdx = findColumnIndex(headers, ['category', 'section', 'type', 'group']);
  const imgIdx = findColumnIndex(headers, ['image url', 'image', 'photo', 'img']);

  const items: SheetMenuItem[] = [];

  for (let i = 1; i < rows.length; i++) {
    const cells = rows[i];
    const name = (nameIdx >= 0 ? cells[nameIdx] : cells[0])?.trim() ?? '';
    if (!name) continue;

    const description =
      (descIdx >= 0 ? cells[descIdx] : cells[1])?.trim() ??
      'Freshly prepared to order at Cafe Ethernal.';
    const rawPrice = (priceIdx >= 0 ? cells[priceIdx] : cells[2])?.trim() ?? '';
    const category =
      (catIdx >= 0 ? cells[catIdx] : cells[3])?.trim() || 'Specials';
    const rawImg = (imgIdx >= 0 ? cells[imgIdx] : cells[4])?.trim() ?? '';
    const { display, num } = formatPrice(rawPrice);

    items.push({
      id: `${category}-${name}-${i}`
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-'),
      name,
      description,
      price: display,
      numericPrice: num,
      category,
      imageUrl: normalizeImageUrl(rawImg),
      initials: getInitials(name),
    });
  }

  return items;
}

export async function fetchMenuFromSheet(
  signal?: AbortSignal
): Promise<SheetMenuItem[]> {
  const cacheBust = `&_ts=${Date.now()}`;
  const res = await fetch(`${MENU_SHEET_CSV_URL}${cacheBust}`, {
    method: 'GET',
    signal,
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error(`Menu sheet returned status ${res.status}`);
  }
  const csvText = await res.text();
  const parsed = parseMenuCsv(csvText);
  if (parsed.length === 0) {
    throw new Error('No menu items found in the spreadsheet.');
  }
  return parsed;
}

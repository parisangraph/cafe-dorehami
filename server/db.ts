import fs from 'fs';
import path from 'path';
import type { CafeSettings, Category, Order, Product } from '../src/types/index.ts';
import {
  DEFAULT_SETTINGS,
  SEED_CATEGORIES,
  SEED_ORDERS,
  SEED_PRODUCTS,
} from '../src/data/seed.ts';

export interface AdminRecord {
  username: string;
  passwordHash: string;
  salt: string;
  createdAt: string;
}

export interface SessionRecord {
  token: string;
  username: string;
  createdAt: string;
  expiresAt: string;
}

export interface DatabaseState {
  categories: Category[];
  products: Product[];
  orders: Order[];
  settings: CafeSettings;
  admin: AdminRecord | null;
  sessions: SessionRecord[];
  invoiceSeq: number;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'dorehami-db.json');

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function createInitialState(): DatabaseState {
  return {
    categories: structuredClone(SEED_CATEGORIES),
    products: structuredClone(SEED_PRODUCTS),
    orders: structuredClone(SEED_ORDERS),
    settings: structuredClone(DEFAULT_SETTINGS),
    admin: null,
    sessions: [],
    invoiceSeq: 1009,
  };
}

let cachedState: DatabaseState | null = null;

export function getDb(): DatabaseState {
  if (cachedState) return cachedState;
  ensureDataDir();
  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<DatabaseState>;
      cachedState = {
        categories: Array.isArray(parsed.categories) && parsed.categories.length > 0
          ? parsed.categories
          : structuredClone(SEED_CATEGORIES),
        products: Array.isArray(parsed.products)
          ? parsed.products
          : structuredClone(SEED_PRODUCTS),
        orders: Array.isArray(parsed.orders)
          ? parsed.orders
          : structuredClone(SEED_ORDERS),
        settings: {
          ...DEFAULT_SETTINGS,
          ...(parsed.settings ?? {}),
        },
        admin: parsed.admin ?? null,
        sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
        invoiceSeq: typeof parsed.invoiceSeq === 'number' ? parsed.invoiceSeq : 1009,
      };
      return cachedState;
    } catch {
      cachedState = createInitialState();
      saveDb(cachedState);
      return cachedState;
    }
  }
  cachedState = createInitialState();
  saveDb(cachedState);
  return cachedState;
}

export function saveDb(state: DatabaseState): void {
  ensureDataDir();
  // Prune expired sessions before writing
  const nowMs = Date.now();
  state.sessions = state.sessions.filter(
    (s) => new Date(s.expiresAt).getTime() > nowMs
  );
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
  cachedState = state;
}

export function nextInvoiceNumber(state: DatabaseState): string {
  const seq = state.invoiceSeq;
  state.invoiceSeq = seq + 1;
  let jalaliYear = '1405';
  try {
    const parts = new Intl.DateTimeFormat('en-US-u-ca-persian', {
      year: 'numeric',
    }).formatToParts(new Date());
    const y = parts.find((p) => p.type === 'year')?.value;
    if (y) jalaliYear = y;
  } catch {
    // keep default
  }
  return `DR-${jalaliYear}-${String(seq).padStart(4, '0')}`;
}

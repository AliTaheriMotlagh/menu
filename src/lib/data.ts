import { getDb } from "./db";
import type { Category, MenuData, Product, Settings, Tag } from "./types";

export function getSettings(): Settings {
  const rows = getDb().prepare("SELECT key, value FROM settings").all() as Array<{
    key: string;
    value: string;
  }>;
  const settings: Settings = {};
  for (const row of rows) settings[row.key] = row.value;
  return settings;
}

export function getPublicSettings(): Settings {
  const settings = getSettings();
  delete settings.password_hash;
  delete settings.session_secret;
  delete settings.password_changed;
  return settings;
}

function parseProduct(row: Record<string, unknown>): Product {
  let tags: Tag[] = [];
  try {
    const parsed = JSON.parse(String(row.tags ?? "[]"));
    if (Array.isArray(parsed)) tags = parsed as Tag[];
  } catch {
    tags = [];
  }
  return {
    id: Number(row.id),
    category_id: row.category_id == null ? null : Number(row.category_id),
    category_name: row.category_name ? String(row.category_name) : undefined,
    name: String(row.name),
    description: String(row.description ?? ""),
    ingredients: String(row.ingredients ?? ""),
    price: Number(row.price ?? 0),
    old_price: row.old_price == null ? null : Number(row.old_price),
    image: String(row.image ?? ""),
    tags,
    available: Number(row.available) === 1,
    featured: Number(row.featured) === 1,
    sort: Number(row.sort ?? 0),
    created_at: row.created_at ? String(row.created_at) : undefined,
  };
}

export function getCategories(admin = false): Category[] {
  const rows = getDb()
    .prepare(
      `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id) AS count
       FROM categories c
       ${admin ? "" : "WHERE c.active = 1"}
       ORDER BY c.sort ASC, c.id ASC`
    )
    .all() as Array<Record<string, unknown>>;

  return rows.map((row) => ({
    id: Number(row.id),
    name: String(row.name),
    icon: String(row.icon ?? "starter"),
    description: String(row.description ?? ""),
    sort: Number(row.sort ?? 0),
    active: Number(row.active) === 1,
    count: Number(row.count ?? 0),
  }));
}

export function getProducts(admin = false): Product[] {
  const rows = getDb()
    .prepare(
      `SELECT p.*, c.name AS category_name
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       ${admin ? "" : "WHERE p.available = 1 AND (c.active = 1 OR p.category_id IS NULL)"}
       ORDER BY p.sort ASC, p.id ASC`
    )
    .all() as Array<Record<string, unknown>>;

  return rows.map(parseProduct);
}

export function getMenu(): MenuData {
  return {
    settings: getPublicSettings(),
    categories: getCategories(false),
    products: getProducts(false),
  };
}

export function getProduct(id: number): Product | null {
  const row = getDb()
    .prepare(
      `SELECT p.*, c.name AS category_name FROM products p
       LEFT JOIN categories c ON c.id = p.category_id WHERE p.id = ?`
    )
    .get(id) as Record<string, unknown> | undefined;
  return row ? parseProduct(row) : null;
}

export type Stats = {
  products: number;
  categories: number;
  available: number;
  unavailable: number;
  featured: number;
  viewsToday: number;
  viewsWeek: number;
  productViewsToday: number;
  series: Array<{ date: string; label: string; views: number; opens: number }>;
  topProducts: Array<{ id: number; name: string; opens: number }>;
};

function localDateKey(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getStats(): Stats {
  const db = getDb();
  const counts = db
    .prepare(
      `SELECT
        COUNT(*) AS products,
        SUM(CASE WHEN available = 1 THEN 1 ELSE 0 END) AS available,
        SUM(CASE WHEN featured = 1 THEN 1 ELSE 0 END) AS featured
       FROM products`
    )
    .get() as { products: number; available: number | null; featured: number | null };
  const categoryCount = db
    .prepare("SELECT COUNT(*) AS c FROM categories")
    .get() as { c: number };

  const todayKey = localDateKey(new Date());
  const viewsToday = (
    db
      .prepare(
        "SELECT COUNT(*) AS c FROM events WHERE kind = 'view' AND date(created_at, 'localtime') = ?"
      )
      .get(todayKey) as { c: number }
  ).c;
  const productViewsToday = (
    db
      .prepare(
        "SELECT COUNT(*) AS c FROM events WHERE kind = 'product' AND date(created_at, 'localtime') = ?"
      )
      .get(todayKey) as { c: number }
  ).c;

  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 6);
  weekAgo.setHours(0, 0, 0, 0);

  const rows = db
    .prepare(
      `SELECT date(created_at, 'localtime') AS day, kind, COUNT(*) AS c
       FROM events
       WHERE created_at >= datetime(?)
       GROUP BY day, kind`
    )
    .all(weekAgo.toISOString().slice(0, 19).replace("T", " ")) as Array<{
    day: string;
    kind: string;
    c: number;
  }>;

  const map = new Map<string, { views: number; opens: number }>();
  for (const row of rows) {
    const entry = map.get(row.day) ?? { views: 0, opens: 0 };
    if (row.kind === "view") entry.views += row.c;
    if (row.kind === "product") entry.opens += row.c;
    map.set(row.day, entry);
  }

  const weekday = new Intl.DateTimeFormat("fa-IR", { weekday: "short" });
  const series: Stats["series"] = [];
  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const key = localDateKey(date);
    const entry = map.get(key) ?? { views: 0, opens: 0 };
    series.push({
      date: key,
      label: i === 0 ? "امروز" : weekday.format(date),
      views: entry.views,
      opens: entry.opens,
    });
  }

  const viewsWeek = series.reduce((total, day) => total + day.views, 0);

  const topProducts = db
    .prepare(
      `SELECT p.id, p.name, COUNT(e.id) AS opens
       FROM events e JOIN products p ON p.id = e.product_id
       WHERE e.kind = 'product'
       GROUP BY p.id ORDER BY opens DESC LIMIT 5`
    )
    .all() as Array<{ id: number; name: string; opens: number }>;

  return {
    products: counts.products,
    categories: categoryCount.c,
    available: counts.available ?? 0,
    unavailable: counts.products - (counts.available ?? 0),
    featured: counts.featured ?? 0,
    viewsToday,
    viewsWeek,
    productViewsToday,
    series,
    topProducts,
  };
}

export function trackEvent(kind: "view" | "product", productId?: number | null) {
  if (kind !== "view" && kind !== "product") return;
  getDb()
    .prepare("INSERT INTO events (kind, product_id) VALUES (?, ?)")
    .run(kind, productId ?? null);

  // Keep the events table small; 90 days is plenty for the panel.
  if (Math.random() < 0.02) {
    getDb()
      .prepare("DELETE FROM events WHERE created_at < datetime('now', '-90 days')")
      .run();
  }
}

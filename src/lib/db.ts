import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const dataDir = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(process.cwd(), "data");

fs.mkdirSync(dataDir, { recursive: true });

const globalForDb = globalThis as unknown as { __atashDb?: Database.Database };

function createDb() {
  const db = new Database(path.join(dataDir, "menu.db"));
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.pragma("synchronous = NORMAL");
  return db;
}

export function getDb() {
  if (!globalForDb.__atashDb) {
    const db = createDb();
    migrate(db);
    globalForDb.__atashDb = db;
  }
  return globalForDb.__atashDb;
}

function migrate(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      icon TEXT NOT NULL DEFAULT 'starter',
      description TEXT NOT NULL DEFAULT '',
      sort INTEGER NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      ingredients TEXT NOT NULL DEFAULT '',
      price INTEGER NOT NULL DEFAULT 0,
      old_price INTEGER,
      image TEXT NOT NULL DEFAULT '',
      tags TEXT NOT NULL DEFAULT '[]',
      available INTEGER NOT NULL DEFAULT 1,
      featured INTEGER NOT NULL DEFAULT 0,
      sort INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      kind TEXT NOT NULL,
      product_id INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
    CREATE INDEX IF NOT EXISTS idx_events_created ON events(created_at);
    CREATE INDEX IF NOT EXISTS idx_events_kind ON events(kind);
  `);

  seed(db);
}

export const DEFAULT_SETTINGS: Record<string, string> = {
  name: "کباب‌سرای آتش",
  tagline: "گوشت، آتش، حوصله",
  about: "از سال ۱۳۸۴، زغال، دنده و یک دیگ سبزی. آشپزخانه‌ای کوچک با حوصله‌ای زیاد.",
  phone: "۰۲۱ ۸۸۷۷ ۶۶۵۵",
  address: "تهران، خیابان ولیعصر، نرسیده به پارک ساعی، پلاک ۱۲۴",
  instagram: "atash.grill",
  hours: "هر روز، ۱۲:۰۰ تا ۲۳:۳۰",
  open_time: "12:00",
  close_time: "23:30",
  currency: "تومان",
  logo: "/brand.svg",
  public_url: "",
  notice: "سفارش‌ها تا نیم‌ساعت قبل از بستن پذیرفته می‌شوند.",
  password_changed: "0",
};

const SEED_CATEGORIES: Array<{
  name: string;
  icon: string;
  description: string;
  products: Array<{
    name: string;
    description: string;
    ingredients: string;
    price: number;
    oldPrice?: number;
    image: string;
    tags: string[];
    featured?: boolean;
  }>;
}> = [
  {
    name: "پیش‌غذا",
    icon: "starter",
    description: "شروع آرام",
    products: [
      {
        name: "میرزا قاسمی",
        description:
          "بادمجان کبابی روی شعله، گوجه، سیر تازه و تخم‌مرغ محلی. با نان سنگک داغ.",
        ingredients: "بادمجان کبابی، گوجه، سیر، تخم‌مرغ محلی، زردچوبه",
        price: 185000,
        image: "/uploads/mirza.webp",
        tags: ["veg", "popular"],
      },
      {
        name: "ماست موسیر",
        description: "ماست چکیدهٔ دامداری، موسیر کوهی و کمی روغن زیتون.",
        ingredients: "ماست چکیده، موسیر، روغن زیتون",
        price: 95000,
        image: "/uploads/mast.webp",
        tags: ["veg"],
      },
      {
        name: "سالاد شیرازی",
        description: "خیار، گوجه، پیاز قرمز و آبغورهٔ خانگی؛ خنک و ریز.",
        ingredients: "خیار، گوجه، پیاز قرمز، آبغوره، نعنا خشک",
        price: 120000,
        image: "/uploads/salad.webp",
        tags: ["veg"],
      },
    ],
  },
  {
    name: "کباب",
    icon: "flame",
    description: "روی زغال",
    products: [
      {
        name: "کباب کوبیده دوقلو",
        description:
          "۴۰۰ گرم گوشت چرخ‌کردهٔ تازه، پیاز و زعفران؛ با برنج ایرانی و کره.",
        ingredients: "گوشت گوسفندی و گوساله، پیاز، زعفران، برنج ایرانی، کره",
        price: 485000,
        image: "/uploads/koobideh.webp",
        tags: ["popular", "chef"],
        featured: true,
      },
      {
        name: "کباب برگ نرگسی",
        description: "راستهٔ فیلهٔ گوسفندی، چرب و نرم، با زردهٔ تخم‌مرغ و کره.",
        ingredients: "فیلهٔ گوسفند، زعفران، زردهٔ تخم‌مرغ، کره",
        price: 780000,
        image: "/uploads/barg.webp",
        tags: ["chef"],
        featured: true,
      },
      {
        name: "جوجه کباب زعفرانی",
        description:
          "سینهٔ مرغ مزه‌دارشده در زعفران و آبلیمو، با گوجه کبابی و برنج.",
        ingredients: "مرغ، زعفران، آبلیمو، ماست، گوجه کبابی",
        price: 520000,
        image: "/uploads/jujeh.webp",
        tags: ["popular"],
      },
    ],
  },
  {
    name: "خورش",
    icon: "pot",
    description: "دیگ‌های آرام",
    products: [
      {
        name: "قورمه سبزی",
        description:
          "سبزی تازهٔ سرخ‌شده، لپه، لیمو عمانی و گوشت گوسفندی؛ با برنج زعفرانی.",
        ingredients: "سبزی خورشتی، لپه، گوشت گوسفند، لیمو عمانی، زعفران",
        price: 380000,
        image: "/uploads/ghormeh.webp",
        tags: ["chef"],
        featured: true,
      },
      {
        name: "فسنجان بادام",
        description: "گردوی آسیاب‌شده، رب انار و مرغ محلی؛ ترش و شیرین، آرام پخته.",
        ingredients: "گردو، رب انار، مرغ محلی، شکر، زعفران",
        price: 450000,
        image: "/uploads/fesenjan.webp",
        tags: ["new"],
      },
    ],
  },
  {
    name: "دریا",
    icon: "fish",
    description: "از دریا",
    products: [
      {
        name: "ماهی سفید دودی",
        description: "فیلهٔ ماهی سفید دودی روی چوب، با سبزیجات کبابی و لیمو.",
        ingredients: "ماهی سفید، سبزیجات فصل، لیمو، روغن زیتون",
        price: 650000,
        image: "/uploads/mahi.webp",
        tags: ["new"],
      },
      {
        name: "میگو سوخاری",
        description: "میگوی بندرعباس، پوشش ترد کنجدی، با سس فلفل شیرین.",
        ingredients: "میگو، آرد، کنجد، تخم‌مرغ، سس فلفل شیرین",
        price: 580000,
        image: "/uploads/shrimp.webp",
        tags: ["spicy"],
      },
    ],
  },
  {
    name: "دسر",
    icon: "dessert",
    description: "آخر شب",
    products: [
      {
        name: "بستنی زعفرانی سنتی",
        description: "بستنی سنتی با خلال بادام و زعفران قائنات.",
        ingredients: "شیر، خامه، زعفران، خلال بادام، گلاب",
        price: 195000,
        image: "/uploads/bastani.webp",
        tags: ["popular"],
        featured: true,
      },
      {
        name: "فالوده شیرازی",
        description: "رشتهٔ فالوده، شربت گلاب و آبلیمو؛ با بستنی سنتی.",
        ingredients: "نشاسته، گلاب، آبلیمو، بستنی سنتی",
        price: 145000,
        image: "/uploads/faloodeh.webp",
        tags: ["veg"],
      },
    ],
  },
  {
    name: "نوشیدنی",
    icon: "drink",
    description: "سرد و گرم",
    products: [
      {
        name: "دوغ گازدار",
        description: "دوغ خانگی با نعنا و نمک دریا؛ در بطری شیشه‌ای.",
        ingredients: "ماست، آب، نعنا، نمک دریا",
        price: 65000,
        image: "/uploads/doogh.webp",
        tags: ["veg"],
      },
      {
        name: "چای دارچین",
        description: "چای سیاه دمنوش‌شده با چوب دارچین، در قوری سفالی.",
        ingredients: "چای سیاه، دارچین، هل",
        price: 45000,
        image: "/uploads/tea.webp",
        tags: ["veg"],
      },
    ],
  },
];

function seed(db: Database.Database) {
  const row = db.prepare("SELECT COUNT(*) AS c FROM settings").get() as { c: number };
  if (row.c > 0) return;

  const insertSetting = db.prepare(
    "INSERT INTO settings (key, value) VALUES (?, ?)"
  );
  const password = process.env.ADMIN_PASSWORD || "admin1234";
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");

  const transaction = db.transaction(() => {
    for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
      insertSetting.run(key, value);
    }
    insertSetting.run("password_hash", `${salt}:${hash}`);
    insertSetting.run("session_secret", crypto.randomBytes(32).toString("hex"));

    const insertCategory = db.prepare(
      "INSERT INTO categories (name, icon, description, sort, active) VALUES (?, ?, ?, ?, 1)"
    );
    const insertProduct = db.prepare(`
      INSERT INTO products
        (category_id, name, description, ingredients, price, old_price, image, tags, available, featured, sort)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
    `);

    SEED_CATEGORIES.forEach((category, categoryIndex) => {
      const result = insertCategory.run(
        category.name,
        category.icon,
        category.description,
        categoryIndex
      );
      category.products.forEach((product, productIndex) => {
        insertProduct.run(
          result.lastInsertRowid,
          product.name,
          product.description,
          product.ingredients,
          product.price,
          product.oldPrice ?? null,
          product.image,
          JSON.stringify(product.tags),
          product.featured ? 1 : 0,
          productIndex
        );
      });
    });
  });

  transaction();
}

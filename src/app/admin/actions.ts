"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { endSession, hashPassword, requireAdmin, verifyPassword } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { parsePrice, toEnglishDigits } from "@/lib/format";
import { removeUpload, saveUpload } from "@/lib/upload";
import { CATEGORY_ICONS, TAG_ORDER, type Tag } from "@/lib/types";

export type ActionState = { ok: boolean; message: string } | null;

const db = () => getDb();

function refresh() {
  revalidatePath("/", "layout");
  revalidatePath("/admin");
  revalidatePath("/admin/products");
  revalidatePath("/admin/categories");
  revalidatePath("/admin/settings");
}

function text(formData: FormData, key: string, max: number) {
  return String(formData.get(key) ?? "").trim().slice(0, max);
}

export async function saveProduct(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  await requireAdmin();

  const idRaw = formData.get("id");
  const id = idRaw ? Number(idRaw) : null;
  const name = text(formData, "name", 80);

  if (name.length < 2) {
    return { ok: false, message: "نام محصول را کامل وارد کنید." };
  }

  const categoryId = Number(formData.get("category_id"));
  const category = db()
    .prepare("SELECT id FROM categories WHERE id = ?")
    .get(categoryId);
  if (!category) {
    return { ok: false, message: "دسته‌بندی را انتخاب کنید." };
  }

  const price = parsePrice(formData.get("price"), 0);
  if (price <= 0) {
    return { ok: false, message: "قیمت باید بزرگ‌تر از صفر باشد." };
  }

  let oldPrice = parsePrice(formData.get("old_price"), 0);
  if (oldPrice <= price) oldPrice = 0;

  const sortInput = toEnglishDigits(String(formData.get("sort") ?? "0"));
  const sortValue = Number(sortInput.replace(/[^\d-]/g, ""));
  const sort = Number.isFinite(sortValue) ? sortValue : 0;

  const tags = formData
    .getAll("tags")
    .map(String)
    .filter((tag): tag is Tag => (TAG_ORDER as string[]).includes(tag));

  const description = text(formData, "description", 600);
  const ingredients = text(formData, "ingredients", 300);
  const available = formData.get("available") === "1" ? 1 : 0;
  const featured = formData.get("featured") === "1" ? 1 : 0;

  const existing = id
    ? (db().prepare("SELECT * FROM products WHERE id = ?").get(id) as
        | { image: string }
        | undefined)
    : undefined;

  if (id && !existing) {
    return { ok: false, message: "محصول پیدا نشد." };
  }

  let image = existing?.image ?? "";
  try {
    const uploaded = await saveUpload(formData.get("image_file"), "product");
    if (uploaded) {
      image = uploaded;
      if (existing?.image) await removeUpload(existing.image);
    } else if (formData.get("remove_image") === "1") {
      if (existing?.image) await removeUpload(existing.image);
      image = "";
    }
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "تصویر ذخیره نشد.",
    };
  }

  try {
    if (id) {
      db()
        .prepare(
          `UPDATE products SET
            category_id = ?, name = ?, description = ?, ingredients = ?,
            price = ?, old_price = ?, image = ?, tags = ?, available = ?,
            featured = ?, sort = ?, updated_at = datetime('now')
           WHERE id = ?`
        )
        .run(
          categoryId,
          name,
          description,
          ingredients,
          price,
          oldPrice > 0 ? oldPrice : null,
          image,
          JSON.stringify(tags),
          available,
          featured,
          sort,
          id
        );
    } else {
      const nextSort = (
        db()
          .prepare("SELECT COALESCE(MAX(sort), 0) + 1 AS next FROM products WHERE category_id = ?")
          .get(categoryId) as { next: number }
      ).next;
      db()
        .prepare(
          `INSERT INTO products
            (category_id, name, description, ingredients, price, old_price, image, tags, available, featured, sort)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          categoryId,
          name,
          description,
          ingredients,
          price,
          oldPrice > 0 ? oldPrice : null,
          image,
          JSON.stringify(tags),
          available,
          featured,
          sortInput ? sort : nextSort
        );
    }

    refresh();
    return { ok: true, message: id ? "تغییرات ذخیره شد." : "محصول اضافه شد." };
  } catch (error) {
    console.error(error);
    return { ok: false, message: "ذخیره نشد؛ دوباره تلاش کنید." };
  }
}

export async function deleteProduct(id: number): Promise<ActionState> {
  await requireAdmin();
  const row = db()
    .prepare("SELECT image FROM products WHERE id = ?")
    .get(id) as { image: string } | undefined;
  if (!row) return { ok: false, message: "محصول پیدا نشد." };

  db().prepare("DELETE FROM products WHERE id = ?").run(id);
  await removeUpload(row.image);
  refresh();
  return { ok: true, message: "محصول حذف شد." };
}

export async function toggleProduct(id: number): Promise<ActionState> {
  await requireAdmin();
  const row = db()
    .prepare("SELECT available FROM products WHERE id = ?")
    .get(id) as { available: number } | undefined;
  if (!row) return { ok: false, message: "محصول پیدا نشد." };

  db()
    .prepare("UPDATE products SET available = ?, updated_at = datetime('now') WHERE id = ?")
    .run(row.available ? 0 : 1, id);
  refresh();
  return {
    ok: true,
    message: row.available ? "محصول از منو برداشته شد." : "محصول در منو نمایش داده می‌شود.",
  };
}

export async function saveCategory(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  await requireAdmin();

  const idRaw = formData.get("id");
  const id = idRaw ? Number(idRaw) : null;
  const name = text(formData, "name", 40);
  const description = text(formData, "description", 80);
  const iconRaw = String(formData.get("icon") ?? "starter");
  const icon = CATEGORY_ICONS.some((item) => item.key === iconRaw)
    ? iconRaw
    : "starter";
  const sortValue = Number(toEnglishDigits(String(formData.get("sort") ?? "0")).replace(/[^\d-]/g, ""));
  const sort = Number.isFinite(sortValue) ? sortValue : 0;
  const active = formData.get("active") === "1" ? 1 : 0;

  if (name.length < 2) {
    return { ok: false, message: "نام دسته را وارد کنید." };
  }

  try {
    if (id) {
      db()
        .prepare(
          "UPDATE categories SET name = ?, icon = ?, description = ?, sort = ?, active = ? WHERE id = ?"
        )
        .run(name, icon, description, sort, active, id);
    } else {
      db()
        .prepare(
          "INSERT INTO categories (name, icon, description, sort, active) VALUES (?, ?, ?, ?, ?)"
        )
        .run(name, icon, description, sort, active);
    }
    refresh();
    return { ok: true, message: id ? "دسته ذخیره شد." : "دسته ساخته شد." };
  } catch (error) {
    console.error(error);
    return { ok: false, message: "ذخیره نشد؛ دوباره تلاش کنید." };
  }
}

export async function deleteCategory(id: number): Promise<ActionState> {
  await requireAdmin();
  const count = (
    db()
      .prepare("SELECT COUNT(*) AS c FROM products WHERE category_id = ?")
      .get(id) as { c: number }
  ).c;

  if (count > 0) {
    return {
      ok: false,
      message: "این دسته محصول دارد؛ اول محصول‌ها را به دستهٔ دیگری منتقل کنید.",
    };
  }

  db().prepare("DELETE FROM categories WHERE id = ?").run(id);
  refresh();
  return { ok: true, message: "دسته حذف شد." };
}

export async function toggleCategory(id: number): Promise<ActionState> {
  await requireAdmin();
  const row = db()
    .prepare("SELECT active FROM categories WHERE id = ?")
    .get(id) as { active: number } | undefined;
  if (!row) return { ok: false, message: "دسته پیدا نشد." };

  db().prepare("UPDATE categories SET active = ? WHERE id = ?").run(row.active ? 0 : 1, id);
  refresh();
  return {
    ok: true,
    message: row.active ? "دسته پنهان شد." : "دسته در منو نمایش داده می‌شود.",
  };
}

const SETTING_LIMITS: Record<string, number> = {
  name: 80,
  tagline: 120,
  about: 600,
  phone: 40,
  address: 300,
  instagram: 60,
  hours: 120,
  open_time: 5,
  close_time: 5,
  currency: 20,
  notice: 300,
  public_url: 200,
};

export async function saveSettings(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  await requireAdmin();

  const updates: Record<string, string> = {};
  for (const [key, limit] of Object.entries(SETTING_LIMITS)) {
    updates[key] = text(formData, key, limit);
  }

  if (updates.name.length < 2) {
    return { ok: false, message: "نام رستوران را وارد کنید." };
  }

  for (const key of ["open_time", "close_time"] as const) {
    const value = toEnglishDigits(updates[key]);
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) {
      return { ok: false, message: "ساعت کاری را به شکل ۱۲:۳۰ وارد کنید." };
    }
    updates[key] = value;
  }

  if (updates.public_url) {
    try {
      const url = new URL(updates.public_url);
      if (!["http:", "https:"].includes(url.protocol)) throw new Error("bad protocol");
      updates.public_url = url.origin + url.pathname.replace(/\/+$/, "");
    } catch {
      return { ok: false, message: "آدرس عمومی سایت معتبر نیست." };
    }
  }

  try {
    const logo = await saveUpload(formData.get("logo_file"), "logo");
    if (logo) {
      const old = db()
        .prepare("SELECT value FROM settings WHERE key = 'logo'")
        .get() as { value: string } | undefined;
      updates.logo = logo;
      if (old?.value) await removeUpload(old.value);
    }

    const statement = db().prepare(
      "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
    );
    const run = db().transaction(() => {
      for (const [key, value] of Object.entries(updates)) {
        statement.run(key, value);
      }
    });
    run();

    refresh();
    return { ok: true, message: "تنظیمات ذخیره شد." };
  } catch (error) {
    console.error(error);
    return {
      ok: false,
      message: error instanceof Error ? error.message : "ذخیره نشد؛ دوباره تلاش کنید.",
    };
  }
}

export async function changePassword(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  await requireAdmin();

  const current = String(formData.get("current") ?? "");
  const next = String(formData.get("next") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (!verifyPassword(current)) {
    return { ok: false, message: "رمز فعلی درست نیست." };
  }
  if (next.length < 8) {
    return { ok: false, message: "رمز جدید باید حداقل ۸ نویسه باشد." };
  }
  if (next !== confirm) {
    return { ok: false, message: "تکرار رمز جدید یکسان نیست." };
  }

  const statement = db().prepare(
    "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
  );
  statement.run("password_hash", hashPassword(next));
  statement.run("password_changed", "1");
  refresh();
  return { ok: true, message: "رمز عبور تغییر کرد." };
}

export async function logoutAction() {
  await endSession();
  redirect("/admin/login");
}

"use client";

import { useActionState, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon, type IconName } from "@/components/Icon";
import { ConfirmDialog, Modal } from "@/components/admin/Modal";
import { Toast, type ToastData } from "@/components/admin/Toast";
import { fa } from "@/lib/format";
import { CATEGORY_ICONS, type Category } from "@/lib/types";
import {
  deleteCategory,
  saveCategory,
  toggleCategory,
  type ActionState,
} from "@/app/admin/actions";

const ICONS: Record<string, IconName> = {
  starter: "starter",
  flame: "flame",
  pot: "pot",
  fish: "fish",
  salad: "salad",
  dessert: "dessert",
  drink: "drink",
  bread: "bread",
};

export function CategoriesManager({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<Category | "new" | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<ToastData>(null);
  const closeToast = useCallback(() => setToast(null), []);

  const count = categories.reduce((total, item) => total + item.count, 0);

  async function onToggle(category: Category) {
    const result = await toggleCategory(category.id);
    if (result) setToast({ type: result.ok ? "ok" : "error", text: result.message });
    router.refresh();
  }

  async function onDelete() {
    if (!deleting) return;
    setBusy(true);
    const result = await deleteCategory(deleting.id);
    setBusy(false);
    if (result) setToast({ type: result.ok ? "ok" : "error", text: result.message });
    if (result?.ok) {
      setDeleting(null);
      router.refresh();
    }
  }

  return (
    <>
      <header className="page-head">
        <div>
          <span className="eyebrow">ساختار منو</span>
          <h1>دسته‌بندی‌ها</h1>
          <p className="page-sub">
            {fa(categories.length)} دسته و {fa(count)} محصول
          </p>
        </div>
        <div className="head-actions">
          <button type="button" className="btn btn-primary" onClick={() => setEditing("new")}>
            <Icon name="plus" size={16} />
            دستهٔ جدید
          </button>
        </div>
      </header>

      <div className="cat-grid">
        {categories.map((category) => (
          <article className={`cat-card ${category.active ? "" : "is-hidden"}`} key={category.id}>
            <div className="cat-top">
              <span className="cat-icon">
                <Icon name={ICONS[category.icon] ?? "starter"} size={22} />
              </span>
              <span className={`pill ${category.active ? "pill-green" : "pill-muted"}`}>
                {category.active ? "فعال" : "پنهان"}
              </span>
            </div>
            <div className="cat-copy">
              <b>{category.name}</b>
              <small>{category.description || "بدون توضیح"}</small>
            </div>
            <div className="cat-meta">
              <span>{fa(category.count)} محصول</span>
              <span>ترتیب {fa(category.sort)}</span>
            </div>
            <div className="cat-actions">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(category)}>
                <Icon name="edit" size={14} />
                ویرایش
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => onToggle(category)}>
                <Icon name="eye" size={14} />
                {category.active ? "پنهان کن" : "نمایش بده"}
              </button>
              <button
                type="button"
                className="btn-icon danger"
                aria-label={`حذف ${category.name}`}
                onClick={() => setDeleting(category)}
              >
                <Icon name="trash" size={15} />
              </button>
            </div>
          </article>
        ))}

        <button type="button" className="cat-add" onClick={() => setEditing("new")}>
          <Icon name="plus" size={20} />
          <b>دستهٔ تازه</b>
          <small>مثلاً دسر یا نوشیدنی</small>
        </button>
      </div>

      {editing ? (
        <CategoryForm
          key={editing === "new" ? "new" : editing.id}
          category={editing === "new" ? null : editing}
          onCancel={() => setEditing(null)}
          onDone={(message) => {
            setEditing(null);
            setToast({ type: "ok", text: message });
            router.refresh();
          }}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(deleting)}
        title="حذف دسته"
        text={
          deleting
            ? `دستهٔ «${deleting.name}» حذف شود؟ فقط دسته‌های بدون محصول حذف می‌شوند.`
            : ""
        }
        busy={busy}
        onCancel={() => setDeleting(null)}
        onConfirm={onDelete}
      />

      <Toast data={toast} onClose={closeToast} />
    </>
  );
}

function CategoryForm({
  category,
  onCancel,
  onDone,
}: {
  category: Category | null;
  onCancel: () => void;
  onDone: (message: string) => void;
}) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    saveCategory,
    null
  );
  const [icon, setIcon] = useState(category?.icon ?? "starter");

  useEffect(() => {
    if (state?.ok) onDone(state.message);
  }, [state, onDone]);

  return (
    <Modal
      title={category ? "ویرایش دسته" : "دستهٔ جدید"}
      subtitle="دسته‌ها ترتیب نمایش در منو را می‌سازند."
      onClose={onCancel}
    >
      <form action={formAction}>
        {category ? <input type="hidden" name="id" value={category.id} /> : null}
        <div className="modal-body">
          <div className="form-grid">
            <div className="field">
              <label htmlFor="c-name">نام دسته</label>
              <input
                id="c-name"
                className="input"
                name="name"
                defaultValue={category?.name ?? ""}
                placeholder="مثلاً دسر"
                maxLength={40}
                required
                data-autofocus
              />
            </div>

            <div className="field">
              <label htmlFor="c-sort">ترتیب</label>
              <input
                id="c-sort"
                className="input"
                name="sort"
                type="number"
                defaultValue={category?.sort ?? ""}
                placeholder="خودکار"
              />
            </div>

            <div className="field span-2">
              <label htmlFor="c-icon">آیکن دسته</label>
              <div className="icon-select">
                <span className="cat-icon">
                  <Icon name={ICONS[icon] ?? "starter"} size={20} />
                </span>
                <select
                  id="c-icon"
                  className="select"
                  name="icon"
                  value={icon}
                  onChange={(event) => setIcon(event.target.value)}
                >
                  {CATEGORY_ICONS.map((item) => (
                    <option key={item.key} value={item.key}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="field span-2">
              <label htmlFor="c-desc">توضیح کوتاه</label>
              <input
                id="c-desc"
                className="input"
                name="description"
                defaultValue={category?.description ?? ""}
                placeholder="مثلاً آخر شب"
                maxLength={80}
              />
            </div>

            <div className="field span-2 switches">
              <label className="switch">
                <input
                  type="checkbox"
                  name="active"
                  value="1"
                  defaultChecked={category ? category.active : true}
                />
                <span>در منو نمایش داده شود</span>
              </label>
            </div>
          </div>

          {state && !state.ok ? (
            <p className="form-message form-message-error" role="alert">
              <Icon name="close" size={14} />
              {state.message}
            </p>
          ) : null}

          <div className="form-actions">
            <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={pending}>
              انصراف
            </button>
            <button type="submit" className="btn btn-primary" disabled={pending}>
              {pending ? "در حال ذخیره…" : category ? "ذخیرهٔ تغییرات" : "ساخت دسته"}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}

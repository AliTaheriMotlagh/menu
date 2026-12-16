"use client";

import {
  useActionState,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/Icon";
import { ConfirmDialog, Modal } from "@/components/admin/Modal";
import { Toast, type ToastData } from "@/components/admin/Toast";
import { fa } from "@/lib/format";
import {
  TAG_LABELS,
  TAG_ORDER,
  type Category,
  type Product,
} from "@/lib/types";
import {
  deleteProduct,
  saveProduct,
  toggleProduct,
  type ActionState,
} from "@/app/admin/actions";

type Props = {
  products: Product[];
  categories: Category[];
  currency: string;
  initialNew?: boolean;
};

export function ProductsManager({ products, categories, currency, initialNew }: Props) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"all" | number>("all");
  const [status, setStatus] = useState<"all" | "available" | "hidden">("all");
  const [editing, setEditing] = useState<Product | "new" | null>(
    initialNew ? "new" : null
  );
  const [deleting, setDeleting] = useState<Product | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<ToastData>(null);

  const closeToast = useCallback(() => setToast(null), []);

  const filtered = useMemo(() => {
    const needle = query.trim();
    return products.filter((product) => {
      if (category !== "all" && product.category_id !== category) return false;
      if (status === "available" && !product.available) return false;
      if (status === "hidden" && product.available) return false;
      if (
        needle &&
        !`${product.name} ${product.description} ${product.category_name ?? ""}`.includes(
          needle
        )
      ) {
        return false;
      }
      return true;
    });
  }, [products, query, category, status]);

  async function onToggle(product: Product) {
    const result = await toggleProduct(product.id);
    if (result) setToast({ type: result.ok ? "ok" : "error", text: result.message });
    router.refresh();
  }

  async function onDelete() {
    if (!deleting) return;
    setBusy(true);
    const result = await deleteProduct(deleting.id);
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
          <span className="eyebrow">منوی رستوران</span>
          <h1>محصولات</h1>
          <p className="page-sub">
            {fa(products.length)} محصول در {fa(categories.length)} دسته‌بندی
          </p>
        </div>
        <div className="head-actions">
          <button type="button" className="btn btn-primary" onClick={() => setEditing("new")}>
            <Icon name="plus" size={16} />
            محصول جدید
          </button>
        </div>
      </header>

      <div className="box">
        <div className="filter-bar">
          <div className="ad-search">
            <Icon name="search" size={16} />
            <input
              type="search"
              placeholder="جست‌وجوی محصول…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="جست‌وجوی محصول"
            />
          </div>
          <select
            className="select"
            value={category}
            onChange={(event) =>
              setCategory(event.target.value === "all" ? "all" : Number(event.target.value))
            }
            aria-label="فیلتر دسته"
          >
            <option value="all">همهٔ دسته‌ها</option>
            {categories.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
          <select
            className="select"
            value={status}
            onChange={(event) =>
              setStatus(event.target.value as "all" | "available" | "hidden")
            }
            aria-label="فیلتر وضعیت"
          >
            <option value="all">همهٔ وضعیت‌ها</option>
            <option value="available">موجود</option>
            <option value="hidden">ناموجود</option>
          </select>
          <span className="filter-count">{fa(filtered.length)} نتیجه</span>
        </div>

        {filtered.length === 0 ? (
          <div className="table-empty">
            <Icon name="box" size={28} />
            <b>محصولی پیدا نشد</b>
            <p>فیلترها را عوض کنید یا یک محصول تازه اضافه کنید.</p>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => {
              setQuery("");
              setCategory("all");
              setStatus("all");
            }}>
              پاک کردن فیلترها
            </button>
          </div>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>محصول</th>
                  <th>دسته</th>
                  <th>قیمت</th>
                  <th>برچسب‌ها</th>
                  <th>وضعیت</th>
                  <th aria-label="عملیات" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((product) => (
                  <tr key={product.id}>
                    <td>
                      <div className="product-cell">
                        <span className="thumb">
                          {product.image ? (
                            <img src={product.image} alt="" loading="lazy" />
                          ) : (
                            <Icon name="image" size={18} />
                          )}
                        </span>
                        <span className="product-copy">
                          <b>{product.name}</b>
                          <small>{product.description || "بدون توضیح"}</small>
                          <small className="product-meta">
                            {fa(product.price)} {currency}
                            <i className={product.available ? "is-on" : "is-off"}>
                              {product.available ? "موجود" : "ناموجود"}
                            </i>
                          </small>
                        </span>
                      </div>
                    </td>
                    <td>{product.category_name ?? "—"}</td>
                    <td className="num">
                      {fa(product.price)}
                      <small>{currency}</small>
                    </td>
                    <td>
                      <div className="mini-tags">
                        {product.tags.length === 0 ? (
                          <span className="muted">—</span>
                        ) : (
                          product.tags.slice(0, 2).map((tag) => (
                            <span className="mini-tag" key={tag}>
                              {TAG_LABELS[tag]}
                            </span>
                          ))
                        )}
                      </div>
                    </td>
                    <td>
                      <button
                        type="button"
                        className={`pill ${product.available ? "pill-green" : "pill-muted"}`}
                        onClick={() => onToggle(product)}
                        title="تغییر وضعیت نمایش"
                      >
                        {product.available ? "موجود" : "ناموجود"}
                      </button>
                    </td>
                    <td>
                      <div className="row-actions">
                        <button
                          type="button"
                          className="btn-icon"
                          aria-label={`ویرایش ${product.name}`}
                          onClick={() => setEditing(product)}
                        >
                          <Icon name="edit" size={15} />
                        </button>
                        <button
                          type="button"
                          className="btn-icon danger"
                          aria-label={`حذف ${product.name}`}
                          onClick={() => setDeleting(product)}
                        >
                          <Icon name="trash" size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editing ? (
        <ProductForm
          key={editing === "new" ? "new" : editing.id}
          product={editing === "new" ? null : editing}
          categories={categories}
          currency={currency}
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
        title="حذف محصول"
        text={
          deleting
            ? `«${deleting.name}» برای همیشه از منو حذف می‌شود. این کار برگشت‌پذیر نیست.`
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

function ProductForm({
  product,
  categories,
  currency,
  onCancel,
  onDone,
}: {
  product: Product | null;
  categories: Category[];
  currency: string;
  onCancel: () => void;
  onDone: (message: string) => void;
}) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    saveProduct,
    null
  );
  const [preview, setPreview] = useState<string | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [fileName, setFileName] = useState("");
  const objectUrl = useRef<string | null>(null);

  useEffect(() => {
    if (state?.ok) onDone(state.message);
  }, [state, onDone]);

  useEffect(() => {
    return () => {
      if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    };
  }, []);

  function onFile(file: File | null) {
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    objectUrl.current = null;
    if (!file) {
      setPreview(null);
      setFileName("");
      return;
    }
    const url = URL.createObjectURL(file);
    objectUrl.current = url;
    setPreview(url);
    setFileName(file.name);
    setRemoveImage(false);
  }

  const shownImage = removeImage ? null : preview || product?.image || null;

  return (
    <Modal
      title={product ? "ویرایش محصول" : "محصول جدید"}
      subtitle={product ? product.name : "اطلاعات غذایی را وارد کنید"}
      onClose={onCancel}
      wide
    >
      <form action={formAction}>
        {product ? <input type="hidden" name="id" value={product.id} /> : null}
        <input type="hidden" name="remove_image" value={removeImage ? "1" : "0"} />

        <div className="modal-body">
          <div className="form-grid">
            <div className="field span-2">
              <label htmlFor="p-name">نام محصول</label>
              <input
                id="p-name"
                className="input"
                name="name"
                defaultValue={product?.name ?? ""}
                placeholder="مثلاً کباب کوبیده دوقلو"
                required
                maxLength={80}
                data-autofocus
              />
            </div>

            <div className="field">
              <label htmlFor="p-cat">دسته‌بندی</label>
              <select
                id="p-cat"
                className="select"
                name="category_id"
                defaultValue={product?.category_id ?? categories[0]?.id ?? ""}
                required
              >
                {categories.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="p-sort">ترتیب نمایش</label>
              <input
                id="p-sort"
                className="input"
                name="sort"
                type="number"
                defaultValue={product?.sort ?? ""}
                placeholder="خودکار"
              />
            </div>

            <div className="field">
              <label htmlFor="p-price">قیمت ({currency})</label>
              <input
                id="p-price"
                className="input"
                name="price"
                inputMode="numeric"
                defaultValue={product?.price ?? ""}
                placeholder="۴۸۵۰۰۰"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="p-old">قیمت قبل از تخفیف</label>
              <input
                id="p-old"
                className="input"
                name="old_price"
                inputMode="numeric"
                defaultValue={product?.old_price ?? ""}
                placeholder="اختیاری"
              />
            </div>

            <div className="field span-2">
              <label htmlFor="p-desc">توضیحات</label>
              <textarea
                id="p-desc"
                className="textarea"
                name="description"
                defaultValue={product?.description ?? ""}
                placeholder="چه چیزی در بشقاب است؟ با چه چیزی سرو می‌شود؟"
                maxLength={600}
              />
            </div>

            <div className="field span-2">
              <label htmlFor="p-ing">ترکیبات</label>
              <input
                id="p-ing"
                className="input"
                name="ingredients"
                defaultValue={product?.ingredients ?? ""}
                placeholder="گوشت گوسفندی، پیاز، زعفران (با ویرگول جدا کنید)"
                maxLength={300}
              />
            </div>

            <div className="field span-2">
              <span className="label-text">برچسب‌ها</span>
              <div className="check-row">
                {TAG_ORDER.map((tag) => (
                  <label className="check-chip" key={tag}>
                    <input
                      type="checkbox"
                      name="tags"
                      value={tag}
                      defaultChecked={product?.tags.includes(tag)}
                    />
                    <span>{TAG_LABELS[tag]}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="field span-2">
              <span className="label-text">تصویر محصول</span>
              <div className="image-field">
                <span className="image-preview">
                  {shownImage ? (
                    <img src={shownImage} alt="پیش‌نمایش" />
                  ) : (
                    <>
                      <Icon name="image" size={22} />
                      <small>بدون تصویر</small>
                    </>
                  )}
                </span>
                <div className="image-controls">
                  <label className="btn btn-ghost btn-sm upload-btn">
                    <Icon name="image" size={14} />
                    {fileName || (product?.image ? "تغییر تصویر" : "انتخاب تصویر")}
                    <input
                      type="file"
                      name="image_file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      onChange={(event) => onFile(event.target.files?.[0] ?? null)}
                    />
                  </label>
                  <span className="hint">
                    JPG، PNG یا WebP · حداکثر ۱۲ مگابایت · پیشنهاد ۱۶۰۰×۱۲۰۰
                  </span>
                  {shownImage ? (
                    <button
                      type="button"
                      className="text-btn danger"
                      onClick={() => {
                        setRemoveImage(true);
                        setPreview(null);
                        setFileName("");
                        if (objectUrl.current) {
                          URL.revokeObjectURL(objectUrl.current);
                          objectUrl.current = null;
                        }
                      }}
                    >
                      حذف تصویر
                    </button>
                  ) : null}
                </div>
              </div>
            </div>

            <div className="field span-2 switches">
              <label className="switch">
                <input
                  type="checkbox"
                  name="available"
                  value="1"
                  defaultChecked={product ? product.available : true}
                />
                <span>در منو نمایش داده شود</span>
              </label>
              <label className="switch">
                <input
                  type="checkbox"
                  name="featured"
                  value="1"
                  defaultChecked={product?.featured ?? false}
                />
                <span>در بخش پیشنهاد سرآشپز دیده شود</span>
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
              {pending ? "در حال ذخیره…" : product ? "ذخیرهٔ تغییرات" : "افزودن محصول"}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}

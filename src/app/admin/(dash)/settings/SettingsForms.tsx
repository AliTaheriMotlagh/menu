"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/Icon";
import { faDigits } from "@/lib/format";
import type { Settings } from "@/lib/types";
import {
  changePassword,
  saveSettings,
  type ActionState,
} from "@/app/admin/actions";

export function SettingsForm({ settings }: { settings: Settings }) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    saveSettings,
    null
  );
  const [logo, setLogo] = useState<string | null>(null);
  const objectUrl = useRef<string | null>(null);

  useEffect(() => {
    if (state?.ok) router.refresh();
  }, [state, router]);

  useEffect(() => {
    return () => {
      if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    };
  }, []);

  function onLogo(file: File | null) {
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    objectUrl.current = null;
    if (!file) {
      setLogo(null);
      return;
    }
    const url = URL.createObjectURL(file);
    objectUrl.current = url;
    setLogo(url);
  }

  const shownLogo = logo || settings.logo || "/brand.svg";

  return (
    <form action={formAction} id="settings-form" className="settings-form">
      <section className="box">
        <header className="box-head">
          <div>
            <h2>هویت رستوران</h2>
            <p>این اطلاعات در سربرگ منو و فاکتور QR دیده می‌شود.</p>
          </div>
          <span className="box-step">{faDigits("01")}</span>
        </header>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="s-name">نام رستوران</label>
            <input
              id="s-name"
              className="input"
              name="name"
              defaultValue={settings.name}
              maxLength={80}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="s-tagline">شعار کوتاه</label>
            <input
              id="s-tagline"
              className="input"
              name="tagline"
              defaultValue={settings.tagline}
              maxLength={120}
              placeholder="گوشت، آتش، حوصله"
            />
          </div>
          <div className="field span-2">
            <label htmlFor="s-about">دربارهٔ رستوران</label>
            <textarea
              id="s-about"
              className="textarea"
              name="about"
              defaultValue={settings.about}
              maxLength={600}
              placeholder="یک یا دو خط دربارهٔ آشپزخانه و حال‌وهوای رستوران"
            />
          </div>
          <div className="field span-2">
            <span className="label-text">لوگوی رستوران</span>
            <div className="logo-field">
              <span className="logo-preview">
                <img src={shownLogo} alt="لوگو" />
              </span>
              <div>
                <label className="btn btn-ghost btn-sm upload-btn">
                  <Icon name="image" size={14} />
                  انتخاب لوگو
                  <input
                    type="file"
                    name="logo_file"
                    accept="image/png,image/webp,image/svg+xml,image/jpeg"
                    onChange={(event) => onLogo(event.target.files?.[0] ?? null)}
                  />
                </label>
                <p className="hint">مربعی، حداقل ۲۵۶ پیکسل، پس‌زمینهٔ شفاف بهتر است.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="box">
        <header className="box-head">
          <div>
            <h2>تماس و ساعت کاری</h2>
            <p>وضعیت باز یا بسته بودن رستوران از این ساعت‌ها محاسبه می‌شود.</p>
          </div>
          <span className="box-step">{faDigits("02")}</span>
        </header>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="s-phone">شماره تماس</label>
            <input
              id="s-phone"
              className="input"
              name="phone"
              defaultValue={settings.phone}
              maxLength={40}
              inputMode="tel"
              dir="ltr"
            />
          </div>
          <div className="field">
            <label htmlFor="s-instagram">اینستاگرام</label>
            <input
              id="s-instagram"
              className="input"
              name="instagram"
              defaultValue={settings.instagram}
              maxLength={60}
              dir="ltr"
              placeholder="atash.grill"
            />
          </div>
          <div className="field span-2">
            <label htmlFor="s-address">نشانی</label>
            <input
              id="s-address"
              className="input"
              name="address"
              defaultValue={settings.address}
              maxLength={300}
            />
          </div>
          <div className="field span-2">
            <label htmlFor="s-hours">ساعت کاری (متن نمایشی)</label>
            <input
              id="s-hours"
              className="input"
              name="hours"
              defaultValue={settings.hours}
              maxLength={120}
              placeholder="هر روز، ۱۲:۰۰ تا ۲۳:۳۰"
            />
          </div>
          <div className="field">
            <label htmlFor="s-open">ساعت باز شدن</label>
            <input
              id="s-open"
              className="input"
              type="time"
              name="open_time"
              defaultValue={settings.open_time}
              dir="ltr"
              required
            />
          </div>
          <div className="field">
            <label htmlFor="s-close">ساعت بستن</label>
            <input
              id="s-close"
              className="input"
              type="time"
              name="close_time"
              defaultValue={settings.close_time}
              dir="ltr"
              required
            />
          </div>
        </div>
      </section>

      <section className="box">
        <header className="box-head">
          <div>
            <h2>منوی عمومی</h2>
            <p>واحد قیمت و آدرسی که QR به آن اشاره می‌کند.</p>
          </div>
          <span className="box-step">{faDigits("03")}</span>
        </header>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="s-currency">واحد قیمت</label>
            <input
              id="s-currency"
              className="input"
              name="currency"
              defaultValue={settings.currency}
              maxLength={20}
              placeholder="تومان"
            />
          </div>
          <div className="field">
            <label htmlFor="s-url">آدرس عمومی سایت (برای QR)</label>
            <input
              id="s-url"
              className="input"
              name="public_url"
              defaultValue={settings.public_url}
              maxLength={200}
              dir="ltr"
              placeholder="https://menu.example.com"
              inputMode="url"
            />
            <span className="hint">خالی بگذارید تا از آدرس فعلی مرورگر استفاده شود.</span>
          </div>
          <div className="field span-2">
            <label htmlFor="s-notice">یادداشت پایین منو</label>
            <input
              id="s-notice"
              className="input"
              name="notice"
              defaultValue={settings.notice}
              maxLength={300}
              placeholder="سفارش‌ها تا نیم‌ساعت قبل از بستن پذیرفته می‌شوند."
            />
          </div>
        </div>
      </section>

      {state ? (
        <p
          className={`form-message ${state.ok ? "form-message-ok" : "form-message-error"}`}
          role="status"
        >
          <Icon name={state.ok ? "check" : "close"} size={14} />
          {state.message}
        </p>
      ) : null}

      <div className="settings-actions">
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? "در حال ذخیره…" : "ذخیرهٔ تنظیمات"}
        </button>
        <span className="hint">تغییرات بلافاصله در منو اعمال می‌شود.</span>
      </div>
    </form>
  );
}

export function PasswordForm() {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    changePassword,
    null
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  return (
    <section className="box password-box" id="password">
      <header className="box-head">
        <div>
          <h2>امنیت و رمز عبور</h2>
          <p>رمز پیش‌فرض را به یک رمز قوی و یکتا تغییر دهید.</p>
        </div>
        <span className="box-step">
          <Icon name="lock" size={16} />
        </span>
      </header>

      <form action={formAction} ref={formRef} className="password-form">
        <div className="form-grid">
          <div className="field span-2">
            <label htmlFor="pw-current">رمز فعلی</label>
            <input
              id="pw-current"
              className="input"
              name="current"
              type="password"
              autoComplete="current-password"
              required
              dir="ltr"
            />
          </div>
          <div className="field">
            <label htmlFor="pw-new">رمز جدید</label>
            <input
              id="pw-new"
              className="input"
              name="next"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              dir="ltr"
            />
            <span className="hint">حداقل ۸ نویسه، ترکیبی از حرف و رقم.</span>
          </div>
          <div className="field">
            <label htmlFor="pw-confirm">تکرار رمز جدید</label>
            <input
              id="pw-confirm"
              className="input"
              name="confirm"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              dir="ltr"
            />
          </div>
        </div>

        {state ? (
          <p
            className={`form-message ${state.ok ? "form-message-ok" : "form-message-error"}`}
            role="status"
          >
            <Icon name={state.ok ? "check" : "close"} size={14} />
            {state.message}
          </p>
        ) : null}

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={pending}>
            {pending ? "در حال تغییر…" : "تغییر رمز عبور"}
          </button>
        </div>
      </form>
    </section>
  );
}

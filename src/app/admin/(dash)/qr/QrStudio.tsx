"use client";

import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { faDigits } from "@/lib/format";

const QUICK_TABLES = ["1", "2", "3", "4", "5", "6"];

export function QrStudio({
  name,
  tagline,
  logo,
  publicUrl,
}: {
  name: string;
  tagline: string;
  logo: string;
  publicUrl: string;
}) {
  const [table, setTable] = useState("");
  const [size, setSize] = useState(1024);
  const [origin, setOrigin] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const base = (publicUrl || origin || "").replace(/\/+$/, "");
  const target = useMemo(() => {
    if (!base) return "";
    return table.trim() ? `${base}/?t=${encodeURIComponent(table.trim())}` : `${base}/`;
  }, [base, table]);

  const query = table.trim() ? `&t=${encodeURIComponent(table.trim())}` : "";
  const preview = `/api/qr?size=720${query}`;
  const printQr = `/api/qr?size=1200&format=svg${query}`;

  async function copyLink() {
    if (!target) return;
    try {
      await navigator.clipboard.writeText(target);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <>
      <div className="qr-grid">
        <section className="box qr-controls">
          <header className="box-head">
            <div>
              <h2>ساخت کد</h2>
              <p>نام میز در بالای منو برای مهمان نمایش داده می‌شود.</p>
            </div>
            <span className="box-step">
              <Icon name="qr" size={17} />
            </span>
          </header>

          <div className="field">
            <label htmlFor="qr-table">نام یا شمارهٔ میز</label>
            <input
              id="qr-table"
              className="input"
              value={table}
              onChange={(event) => setTable(event.target.value.slice(0, 24))}
              placeholder="مثلاً ۱۲ یا تراس"
            />
          </div>

          <div className="quick-tables">
            <span>سریع:</span>
            {QUICK_TABLES.map((number) => (
              <button
                key={number}
                type="button"
                className={`mini-chip ${table === number ? "is-active" : ""}`}
                onClick={() => setTable(number)}
              >
                میز {faDigits(number)}
              </button>
            ))}
            <button type="button" className="mini-chip" onClick={() => setTable("")}>
              بدون میز
            </button>
          </div>

          <div className="field">
            <label htmlFor="qr-size">کیفیت خروجی</label>
            <select
              id="qr-size"
              className="select"
              value={size}
              onChange={(event) => setSize(Number(event.target.value))}
            >
              <option value={720}>۷۲۰ پیکسل — مناسب نمایش</option>
              <option value={1024}>۱۰۲۴ پیکسل — مناسب چاپ</option>
              <option value={1600}>۱۶۰۰ پیکسل — چاپ بزرگ</option>
            </select>
          </div>

          <div className="link-box">
            <span className="link-label">آدرس مقصد</span>
            <code dir="ltr">{target || "…"}</code>
            <button type="button" className="btn-icon" onClick={copyLink} aria-label="کپی آدرس">
              <Icon name={copied ? "check" : "copy"} size={15} />
            </button>
          </div>

          <div className="qr-actions">
            <a
              className="btn btn-primary"
              href={`/api/qr?size=${size}&format=png&download=1${query}`}
            >
              <Icon name="download" size={15} />
              دانلود PNG
            </a>
            <a
              className="btn btn-ghost"
              href={`/api/qr?size=${size}&format=svg&download=1${query}`}
            >
              <Icon name="download" size={15} />
              دانلود SVG
            </a>
            <button type="button" className="btn btn-ghost" onClick={() => window.print()}>
              <Icon name="printer" size={15} />
              چاپ پوستر
            </button>
          </div>

          {publicUrl ? null : (
            <p className="notice-line">
              <Icon name="clock" size={14} />
              این کد به آدرس فعلی ({origin || "همین دامنه"}) اشاره می‌کند. برای استفادهٔ واقعی،
              «آدرس عمومی سایت» را در <a href="/admin/settings">تنظیمات</a> وارد کنید.
            </p>
          )}
          <p className="hint">
            چاپ پوستر روی کاغذ A5 تنظیم شده است. در پنجرهٔ چاپ، گزینهٔ Background graphics را
            روشن کنید.
          </p>
        </section>

        <section className="box qr-preview-box">
          <div className="qr-card">
            <div className="qr-card-brand">
              <img src={logo} alt="" />
              <span>
                <b>{name}</b>
                <small>{tagline}</small>
              </span>
            </div>
            <p className="qr-card-kicker">منوی دیجیتال</p>
            <p className="qr-card-title">برای دیدن منو اسکن کنید</p>
            <div className="qr-image-wrap">
              {origin ? (
                <img src={preview} alt="کد QR منو" width={300} height={300} />
              ) : null}
            </div>
            {table.trim() ? (
              <span className="qr-table">میز {faDigits(table.trim())}</span>
            ) : null}
            <span className="qr-card-foot">بدون نصب اپلیکیشن · همیشه به‌روز</span>
          </div>
          <p className="hint center">
            اسکن را با دوربین گوشی امتحان کنید؛ پیش‌نمایش با هر تغییر به‌روز می‌شود.
          </p>
        </section>
      </div>

      <div className="print-sheet" aria-hidden="true">
        <div className="poster">
          <div className="poster-top">
            <img src={logo} alt="" className="poster-logo" />
            <span className="poster-eyebrow">منوی دیجیتال</span>
            <h2>{name}</h2>
            <p>{tagline}</p>
          </div>
          <div className="poster-qr">
            {origin ? <img src={printQr} alt="QR" /> : null}
          </div>
          <div className="poster-bottom">
            {table.trim() ? <span className="poster-table">میز {faDigits(table.trim())}</span> : null}
            <p>دوربین گوشی را روی کد بگیرید</p>
            <small>بدون نصب اپلیکیشن · منوی همیشه به‌روز</small>
          </div>
        </div>
      </div>
    </>
  );
}

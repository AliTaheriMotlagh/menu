import Link from "next/link";
import { Icon } from "@/components/Icon";
import { isDefaultPassword } from "@/lib/auth";
import { getSettings, getStats } from "@/lib/data";
import { fa, openingState, todayLabel } from "@/lib/format";

export const dynamic = "force-dynamic";

export default function DashboardPage() {
  const stats = getStats();
  const settings = getSettings();
  const openState = openingState(settings.open_time, settings.close_time);
  const defaultPassword = isDefaultPassword();

  const max = Math.max(
    1,
    ...stats.series.map((day) => Math.max(day.views, day.opens))
  );
  const topMax = Math.max(1, ...stats.topProducts.map((item) => item.opens));

  return (
    <>
      <header className="page-head">
        <div>
          <span className="eyebrow">پنل مدیریت</span>
          <h1>داشبورد</h1>
          <p className="page-sub">
            {todayLabel()} · {openState.open ? "رستوران باز است" : "رستوران بسته است"}
          </p>
        </div>
        <div className="head-actions">
          <Link href="/" target="_blank" className="btn btn-ghost">
            <Icon name="external" size={15} />
            مشاهدهٔ منو
          </Link>
          <Link href="/admin/products?new=1" className="btn btn-primary">
            <Icon name="plus" size={16} />
            محصول جدید
          </Link>
        </div>
      </header>

      {defaultPassword ? (
        <div className="alert alert-warn">
          <Icon name="lock" size={17} />
          <div>
            <b>رمز عبور پیش‌فرض فعال است.</b>
            <span>برای امنیت پنل، همین حالا رمز را از بخش تنظیمات تغییر دهید.</span>
          </div>
          <Link href="/admin/settings#password" className="alert-link">
            تغییر رمز
            <Icon name="arrow" size={13} />
          </Link>
        </div>
      ) : null}

      <div className="stat-grid">
        <article className="stat-card">
          <span className="stat-icon">
            <Icon name="eye" size={18} />
          </span>
          <span className="stat-label">بازدید امروز</span>
          <b className="stat-value">{fa(stats.viewsToday)}</b>
          <span className="stat-note">{fa(stats.productViewsToday)} بار باز کردن غذا</span>
        </article>

        <article className="stat-card">
          <span className="stat-icon">
            <Icon name="chart" size={18} />
          </span>
          <span className="stat-label">بازدید هفت روز</span>
          <b className="stat-value">{fa(stats.viewsWeek)}</b>
          <span className="stat-note">میانگین روزانه {fa(Math.round(stats.viewsWeek / 7))}</span>
        </article>

        <article className="stat-card">
          <span className="stat-icon">
            <Icon name="box" size={18} />
          </span>
          <span className="stat-label">محصولات منو</span>
          <b className="stat-value">{fa(stats.products)}</b>
          <span className="stat-note">
            {fa(stats.available)} موجود
            {stats.unavailable > 0 ? ` · ${fa(stats.unavailable)} ناموجود` : ""}
          </span>
        </article>

        <article className="stat-card">
          <span className="stat-icon">
            <Icon name="tag" size={18} />
          </span>
          <span className="stat-label">دسته‌بندی‌ها</span>
          <b className="stat-value">{fa(stats.categories)}</b>
          <span className="stat-note">{fa(stats.featured)} پیشنهاد سرآشپز</span>
        </article>
      </div>

      <div className="dash-grid">
        <section className="box">
          <header className="box-head">
            <div>
              <h2>بازدید هفته</h2>
              <p>بازدید صفحه و باز کردن جزئیات غذا</p>
            </div>
            <div className="legend">
              <span>
                <i className="dot-views" />
                بازدید
              </span>
              <span>
                <i className="dot-opens" />
                جزئیات غذا
              </span>
            </div>
          </header>

          {stats.viewsWeek === 0 && stats.series.every((day) => day.opens === 0) ? (
            <div className="box-empty">
              <Icon name="chart" size={26} />
              <p>هنوز بازدیدی ثبت نشده. QR منو را در سالن بگذارید تا آمار اینجا پر شود.</p>
              <Link href="/admin/qr" className="btn btn-ghost btn-sm">
                ساخت QR
              </Link>
            </div>
          ) : (
            <div className="chart" role="img" aria-label="نمودار بازدید هفت روز گذشته">
              {stats.series.map((day) => (
                <div className="chart-col" key={day.date}>
                  <div className="chart-pair">
                    <span
                      className="bar bar-views"
                      style={{ height: `${Math.max(2, (day.views / max) * 100)}%` }}
                      title={`${fa(day.views)} بازدید`}
                    />
                    <span
                      className="bar bar-opens"
                      style={{ height: `${Math.max(2, (day.opens / max) * 100)}%` }}
                      title={`${fa(day.opens)} باز کردن غذا`}
                    />
                  </div>
                  <span className="chart-label">{day.label}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="box">
          <header className="box-head">
            <div>
              <h2>پربازدیدترین غذاها</h2>
              <p>بر اساس باز کردن جزئیات</p>
            </div>
            <Link href="/admin/products" className="box-link">
              همه
              <Icon name="arrow" size={13} />
            </Link>
          </header>

          {stats.topProducts.length === 0 ? (
            <div className="box-empty compact">
              <Icon name="star" size={22} />
              <p>وقتی مهمان‌ها جزئیات غذاها را باز کنند، اینجا رتبه می‌گیرند.</p>
            </div>
          ) : (
            <ol className="rank-list">
              {stats.topProducts.map((item, index) => (
                <li key={item.id}>
                  <span className="rank">{fa(index + 1)}</span>
                  <span className="rank-name">{item.name}</span>
                  <span className="rank-bar">
                    <i style={{ width: `${Math.max(6, (item.opens / topMax) * 100)}%` }} />
                  </span>
                  <span className="rank-count">{fa(item.opens)}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <div className="dash-grid">
        <section className="box">
          <header className="box-head">
            <div>
              <h2>وضعیت منو</h2>
              <p>خلاصهٔ چیزی که مهمان می‌بیند</p>
            </div>
            <span className={`pill ${openState.open ? "pill-green" : "pill-muted"}`}>
              {openState.open ? "باز" : "بسته"}
            </span>
          </header>
          <div className="summary-list">
            <div>
              <span>ساعت کاری</span>
              <b>{settings.hours}</b>
            </div>
            <div>
              <span>تماس</span>
              <b>{settings.phone}</b>
            </div>
            <div>
              <span>نشانی</span>
              <b>{settings.address}</b>
            </div>
            <div>
              <span>آدرس عمومی QR</span>
              <b dir="ltr">{settings.public_url || "آدرس فعلی سایت"}</b>
            </div>
          </div>
          <div className="box-actions">
            <Link href="/admin/categories" className="btn btn-ghost btn-sm">
              <Icon name="tag" size={14} />
              دسته‌بندی‌ها
            </Link>
            <Link href="/admin/settings" className="btn btn-ghost btn-sm">
              <Icon name="settings" size={14} />
              تنظیمات منو
            </Link>
          </div>
        </section>

        <section className="box">
          <header className="box-head">
            <div>
              <h2>میان‌بُرها</h2>
              <p>کارهای پرتکرار</p>
            </div>
          </header>
          <div className="quick-list">
            <Link href="/admin/products?new=1">
              <span className="quick-icon">
                <Icon name="plus" size={17} />
              </span>
              <span>
                <b>افزودن محصول</b>
                <small>نام، قیمت، تصویر و توضیحات</small>
              </span>
              <Icon name="arrow" size={14} />
            </Link>
            <Link href="/admin/qr">
              <span className="quick-icon">
                <Icon name="qr" size={17} />
              </span>
              <span>
                <b>QR میزها</b>
                <small>ساخت و چاپ کد برای هر میز</small>
              </span>
              <Icon name="arrow" size={14} />
            </Link>
            <Link href="/admin/settings">
              <span className="quick-icon">
                <Icon name="settings" size={17} />
              </span>
              <span>
                <b>تنظیمات رستوران</b>
                <small>نام، ساعت کاری، نشانی و رمز</small>
              </span>
              <Icon name="arrow" size={14} />
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}

import Link from "next/link";
import { Icon } from "@/components/Icon";
import { AdminNav } from "@/components/admin/AdminNav";
import { isDefaultPassword, requireAdmin } from "@/lib/auth";
import { getPublicSettings } from "@/lib/data";
import { logoutAction } from "../actions";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "پنل مدیریت",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdmin();
  const settings = getPublicSettings();
  const defaultPassword = isDefaultPassword();

  return (
    <div className="admin">
      <aside className="side">
        <div className="side-brand">
          <span className="side-mark">
            <img src={settings.logo || "/brand.svg"} alt="" />
          </span>
          <div>
            <b>{settings.name}</b>
            <small>پنل مدیریت</small>
          </div>
        </div>

        <AdminNav />

        <div className="side-foot">
          {defaultPassword ? (
            <Link href="/admin/settings" className="side-warn">
              <Icon name="lock" size={14} />
              رمز پیش‌فرض فعال است
            </Link>
          ) : null}
          <Link href="/" target="_blank" className="side-link side-link-soft">
            <Icon name="external" size={17} />
            <span>مشاهدهٔ منو</span>
          </Link>
          <form action={logoutAction}>
            <button type="submit" className="side-link side-link-soft">
              <Icon name="logout" size={17} />
              <span>خروج از حساب</span>
            </button>
          </form>
          <span className="side-version">منوی دیجیتال · نسخهٔ ۱.۰</span>
        </div>
      </aside>

      <div className="panel-area">
        <header className="topbar">
          <div className="topbar-brand">
            <img src={settings.logo || "/brand.svg"} alt="" />
            <span>
              <b>{settings.name}</b>
              <small>پنل مدیریت</small>
            </span>
          </div>
          <div className="topbar-actions">
            <Link href="/" target="_blank" className="icon-only" aria-label="مشاهدهٔ منو">
              <Icon name="external" size={18} />
            </Link>
            <form action={logoutAction}>
              <button type="submit" className="icon-only" aria-label="خروج از حساب">
                <Icon name="logout" size={18} />
              </button>
            </form>
          </div>
        </header>

        <main className="panel-main">
          <div className="panel-wrap">{children}</div>
        </main>

        <AdminNav variant="mobile" />
      </div>
    </div>
  );
}

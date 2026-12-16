import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Icon } from "@/components/Icon";
import { getSession } from "@/lib/auth";
import { getPublicSettings } from "@/lib/data";
import { LoginForm } from "./LoginForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "ورود به پنل",
  robots: { index: false, follow: false },
};

export default async function LoginPage() {
  if (await getSession()) redirect("/admin");
  const settings = getPublicSettings();

  return (
    <div className="login">
      <section className="login-art">
        <div className="login-art-inner">
          <div className="login-brand">
            <span className="side-mark">
              <img src={settings.logo || "/brand.svg"} alt="" />
            </span>
            <div>
              <b>{settings.name}</b>
              <small>پنل مدیریت منو</small>
            </div>
          </div>

          <div className="login-quote">
            <span className="login-kicker">منوی دیجیتال</span>
            <h1>
              هر شب،
              <br />
              یک منوی تازه.
            </h1>
            <p>{settings.tagline}</p>
          </div>

          <div className="login-meta">
            <span>
              <Icon name="pin" size={14} />
              {settings.address}
            </span>
            <span>
              <Icon name="clock" size={14} />
              {settings.hours}
            </span>
          </div>
        </div>
        <span className="login-ember login-ember-a" aria-hidden="true" />
        <span className="login-ember login-ember-b" aria-hidden="true" />
      </section>

      <section className="login-panel">
        <div className="login-card">
          <span className="login-lock">
            <Icon name="lock" size={20} />
          </span>
          <h2>ورود به پنل</h2>
          <p className="login-sub">برای مدیریت محصولات، دسته‌ها و QR منو وارد شوید.</p>

          <LoginForm />

          <p className="login-help">
            رمز اولیه در فایل <code>README.md</code> نوشته شده است.
          </p>

          <Link href="/" className="login-back">
            <Icon name="arrow" size={14} />
            بازگشت به منو
          </Link>
        </div>
        <p className="login-foot">© {settings.name} — همهٔ حقوق محفوظ است.</p>
      </section>
    </div>
  );
}

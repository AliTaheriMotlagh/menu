import type { Metadata } from "next";
import { Icon } from "@/components/Icon";
import { getSettings } from "@/lib/data";
import { PasswordForm, SettingsForm } from "./SettingsForms";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "تنظیمات",
};

export default function SettingsPage() {
  const settings = getSettings();

  return (
    <>
      <header className="page-head">
        <div>
          <span className="eyebrow">پیکربندی</span>
          <h1>تنظیمات</h1>
          <p className="page-sub">اطلاعات رستوران، ساعت کاری، آدرس QR و امنیت پنل</p>
        </div>
        <div className="head-actions">
          <a href="/" target="_blank" className="btn btn-ghost">
            <Icon name="external" size={15} />
            مشاهدهٔ منو
          </a>
        </div>
      </header>

      <SettingsForm settings={settings} />

      <PasswordForm />
    </>
  );
}

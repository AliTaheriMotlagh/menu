import type { Metadata } from "next";
import { Icon } from "@/components/Icon";
import { getSettings } from "@/lib/data";
import { QrStudio } from "./QrStudio";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "QR و میزها",
};

export default function QrPage() {
  const settings = getSettings();

  return (
    <>
      <header className="page-head">
        <div>
          <span className="eyebrow">دسترسی مهمان</span>
          <h1>QR و میزها</h1>
          <p className="page-sub">برای هر میز یک کد جدا بسازید و روی میز بگذارید.</p>
        </div>
        <div className="head-actions">
          <a href="/" target="_blank" className="btn btn-ghost">
            <Icon name="external" size={15} />
            مشاهدهٔ منو
          </a>
        </div>
      </header>

      <QrStudio
        name={settings.name}
        tagline={settings.tagline}
        logo={settings.logo || "/brand.svg"}
        publicUrl={settings.public_url}
      />
    </>
  );
}

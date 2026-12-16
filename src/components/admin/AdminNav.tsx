"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/Icon";

const items: Array<{ href: string; label: string; icon: IconName; exact?: boolean }> = [
  { href: "/admin", label: "داشبورد", icon: "dashboard", exact: true },
  { href: "/admin/products", label: "محصولات", icon: "box" },
  { href: "/admin/categories", label: "دسته‌بندی", icon: "tag" },
  { href: "/admin/qr", label: "QR و میزها", icon: "qr" },
  { href: "/admin/settings", label: "تنظیمات", icon: "settings" },
];

export function AdminNav({ variant = "side" }: { variant?: "side" | "mobile" }) {
  const pathname = usePathname();
  return (
    <nav className={variant === "side" ? "side-nav" : "mobile-nav"} aria-label="بخش‌های پنل">
      {items.map((item) => {
        const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`${variant === "side" ? "side-link" : "mobile-link"} ${active ? "is-active" : ""}`}
            aria-current={active ? "page" : undefined}
          >
            <Icon name={item.icon} size={18} />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

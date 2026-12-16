"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { fa, price, toEnglishDigits } from "@/lib/format";
import { TAG_LABELS, type Product } from "@/lib/types";
import { SmartImage } from "./SmartImage";

const BADGE_CLASS: Record<string, string> = {
  chef: "badge-chef",
  popular: "badge-popular",
  new: "badge-new",
  spicy: "badge-spicy",
  veg: "badge-veg",
};

export function ProductBadges({
  tags,
  limit,
}: {
  tags: Product["tags"];
  limit?: number;
}) {
  const ordered = ["chef", "popular", "new", "spicy", "veg"].filter((tag) =>
    tags.includes(tag as Product["tags"][number])
  ) as Product["tags"];
  const visible = typeof limit === "number" ? ordered.slice(0, limit) : ordered;
  return (
    <>
      {visible.map((tag) => (
        <span key={tag} className={`badge ${BADGE_CLASS[tag] ?? "badge-new"}`}>
          {tag === "chef" ? <Icon name="star" size={10} /> : null}
          {TAG_LABELS[tag]}
        </span>
      ))}
    </>
  );
}

type Props = {
  product: Product;
  currency: string;
  phone: string;
  onClose: () => void;
};

export function ProductDetail({ product, currency, phone, onClose }: Props) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const node = dialogRef.current;
    node?.querySelector<HTMLElement>("[data-autofocus]")?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab" || !node) return;
      const focusable = Array.from(
        node.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
        )
      ).filter((element) => element.offsetParent !== null);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      previous?.focus?.({ preventScroll: true });
    };
  }, [onClose]);

  const ingredients = product.ingredients
    .split(/[،,]/)
    .map((item) => item.trim())
    .filter(Boolean);

  const tel = toEnglishDigits(phone).replace(/[^\d+]/g, "");

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div
      className="overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dish-title"
    >
      <div className="overlay-backdrop" onClick={onClose} />
      <div className="detail" ref={dialogRef}>
        <button
          type="button"
          className="detail-close"
          onClick={onClose}
          aria-label="بستن"
          data-autofocus
        >
          <Icon name="close" />
        </button>

        <div className="detail-media">
          <SmartImage
            src={product.image}
            alt={product.name}
            sizes="(max-width: 760px) 100vw, 52vw"
            priority
          />
          {product.tags.includes("chef") ? (
            <span className="f-badge">
              <Icon name="star" size={11} />
              پیشنهاد سرآشپز
            </span>
          ) : null}
        </div>

        <div className="detail-body">
          <div className="detail-cat">
            {product.category_name ?? "منو"}
            {product.available ? null : " · فعلاً موجود نیست"}
          </div>
          <h2 className="detail-title" id="dish-title">
            {product.name}
          </h2>
          <p className="detail-desc">{product.description}</p>

          <div className="detail-tags">
            <ProductBadges tags={product.tags} />
          </div>

          {ingredients.length > 0 ? (
            <>
              <div className="detail-block-title">ترکیبات</div>
              <ul className="ing-list">
                {ingredients.map((item) => (
                  <li className="ing" key={item}>
                    {item}
                  </li>
                ))}
              </ul>
            </>
          ) : null}

          <div className="detail-buy">
            <div className="detail-price">
              <span>قیمت</span>
              <b>
                {price(product.price)}
                <small>{currency}</small>
              </b>
              {product.old_price && product.old_price > product.price ? (
                <s>{fa(product.old_price)}</s>
              ) : null}
            </div>
            <div className="detail-actions">
              <button type="button" className="detail-share" onClick={copyLink}>
                <Icon name={copied ? "check" : "link"} size={14} />
                {copied ? "کپی شد" : "کپی لینک"}
              </button>
              {tel ? (
                <a className="detail-call" href={`tel:${tel}`}>
                  <Icon name="phone" size={14} />
                  سفارش تلفنی
                </a>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

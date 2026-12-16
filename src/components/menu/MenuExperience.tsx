"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent } from "react";
import { Icon, type IconName } from "@/components/Icon";
import { fa, faDigits, openingState, todayLabel } from "@/lib/format";
import { playSound, setSoundEnabled } from "@/lib/sfx";
import {
  TAG_LABELS,
  TAG_ORDER,
  type Category,
  type MenuData,
  type Product,
  type Tag,
} from "@/lib/types";
import { ProductBadges, ProductDetail } from "./ProductDetail";
import { SmartImage } from "./SmartImage";

const CATEGORY_ICONS: Record<string, IconName> = {
  starter: "starter",
  flame: "flame",
  pot: "pot",
  fish: "fish",
  salad: "salad",
  dessert: "dessert",
  drink: "drink",
  bread: "bread",
};

const SORTS = [
  { value: "featured", label: "پیشنهاد ما" },
  { value: "price-asc", label: "ارزان‌ترین" },
  { value: "price-desc", label: "گران‌ترین" },
  { value: "newest", label: "تازه‌ترین" },
] as const;

type SortValue = (typeof SORTS)[number]["value"];

function track(kind: "view" | "product", productId?: number) {
  if (typeof navigator === "undefined") return;
  const body = JSON.stringify({ kind, productId });
  try {
    if (navigator.sendBeacon) {
      navigator.sendBeacon(
        "/api/track",
        new Blob([body], { type: "application/json" })
      );
      return;
    }
  } catch {
    // Fall through to fetch.
  }
  void fetch("/api/track", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
    keepalive: true,
  }).catch(() => undefined);
}

function Brand({
  logo,
  name,
  className = "brand-mark",
}: {
  logo: string;
  name: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <span className={className}>
      {logo && !failed ? (
        <img src={logo} alt="" onError={() => setFailed(true)} />
      ) : (
        <span>{name.trim().charAt(0) || "آ"}</span>
      )}
    </span>
  );
}

export function MenuExperience({
  data,
  initialProductId,
  table,
}: {
  data: MenuData;
  initialProductId?: number | null;
  table?: string | null;
}) {
  const { settings, categories, products } = data;
  const currency = settings.currency || "تومان";

  const [category, setCategory] = useState<number | "all">("all");
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState<Tag | null>(null);
  const [sort, setSort] = useState<SortValue>("featured");
  const [soundOn, setSoundOn] = useState(false);
  const [active, setActive] = useState<Product | null>(() => {
    if (!initialProductId) return null;
    return products.find((product) => product.id === initialProductId) ?? null;
  });

  const searchRef = useRef<HTMLInputElement>(null);
  const seen = useRef<Set<number>>(new Set());

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem("atash:sound") === "1";
      setSoundOn(stored);
      setSoundEnabled(stored);
    } catch {
      // Storage can be unavailable in private modes.
    }
  }, []);

  useEffect(() => {
    try {
      if (sessionStorage.getItem("atash:visit")) return;
      sessionStorage.setItem("atash:visit", "1");
      track("view");
    } catch {
      track("view");
    }
  }, []);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (active) url.searchParams.set("p", String(active.id));
    else url.searchParams.delete("p");
    window.history.replaceState(null, "", url);
  }, [active]);

  useEffect(() => {
    document.body.classList.toggle("is-locked", Boolean(active));
    return () => document.body.classList.remove("is-locked");
  }, [active]);

  const toggleSound = useCallback(() => {
    setSoundOn((current) => {
      const next = !current;
      setSoundEnabled(next);
      try {
        window.localStorage.setItem("atash:sound", next ? "1" : "0");
      } catch {
        // Ignore storage errors.
      }
      if (next) playSound("toggle");
      return next;
    });
  }, []);

  const openProduct = useCallback((product: Product) => {
    playSound("open");
    setActive(product);
    if (!seen.current.has(product.id)) {
      seen.current.add(product.id);
      track("product", product.id);
    }
  }, []);

  const closeProduct = useCallback(() => {
    playSound("close");
    setActive(null);
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const typing =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT" ||
        target?.isContentEditable;
      if (active) return;
      if (event.key === "/" && !typing) {
        event.preventDefault();
        searchRef.current?.focus();
      }
      if ((event.key === "m" || event.key === "M") && !typing && !event.metaKey && !event.ctrlKey) {
        toggleSound();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [active, toggleSound]);

  const counts = useMemo(() => {
    const map = new Map<number, number>();
    for (const product of products) {
      if (product.category_id == null) continue;
      map.set(product.category_id, (map.get(product.category_id) ?? 0) + 1);
    }
    return map;
  }, [products]);

  const availableTags = useMemo(
    () => TAG_ORDER.filter((item) => products.some((product) => product.tags.includes(item))),
    [products]
  );

  const filtered = useMemo(() => {
    const needle = query.trim();
    let list = products.filter((product) => {
      if (category !== "all" && product.category_id !== category) return false;
      if (tag && !product.tags.includes(tag)) return false;
      if (needle) {
        const haystack = `${product.name} ${product.description} ${product.ingredients}`;
        if (!haystack.includes(needle)) return false;
      }
      return true;
    });

    list = [...list];
    if (sort === "price-asc") list.sort((a, b) => a.price - b.price);
    else if (sort === "price-desc") list.sort((a, b) => b.price - a.price);
    else if (sort === "newest") list.sort((a, b) => b.id - a.id);
    else list.sort((a, b) => a.sort - b.sort || a.id - b.id);

    return list;
  }, [products, category, tag, query, sort]);

  const grouped =
    category === "all" && !query.trim() && !tag && sort === "featured";

  const groups = useMemo(() => {
    if (!grouped) return [];
    return categories
      .map((item) => ({
        category: item,
        items: filtered.filter((product) => product.category_id === item.id),
      }))
      .filter((group) => group.items.length > 0);
  }, [grouped, categories, filtered]);

  const featured = useMemo(
    () => products.filter((product) => product.featured).slice(0, 3),
    [products]
  );

  const isFiltering = Boolean(query.trim() || tag || category !== "all");
  const openState = openingState(settings.open_time, settings.close_time);
  const tel = (settings.phone || "").replace(/[^\d+]/g, "");

  const reset = useCallback(() => {
    setCategory("all");
    setQuery("");
    setTag(null);
    setSort("featured");
  }, []);

  function onGridKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    const keys = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];
    if (!keys.includes(event.key)) return;
    const cards = Array.from(
      event.currentTarget.querySelectorAll<HTMLButtonElement>("[data-card]")
    );
    const index = cards.indexOf(document.activeElement as HTMLButtonElement);
    if (index < 0) return;

    let next = index;
    if (event.key === "ArrowLeft") next = index + 1;
    if (event.key === "ArrowRight") next = index - 1;
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      let columns = 1;
      const firstTop = cards[0].offsetTop;
      for (const card of cards) {
        if (card.offsetTop === firstTop) columns += 1;
        else break;
      }
      if (cards.length <= 1) return;
      const firstRow = cards.filter((card) => card.offsetTop === firstTop).length;
      columns = Math.max(1, firstRow);
      next = event.key === "ArrowDown" ? index + columns : index - columns;
    }
    if (next >= 0 && next < cards.length) {
      event.preventDefault();
      cards[next].focus();
    }
  }

  const titleWords = settings.name.trim().split(/\s+/);
  const titleFirst = titleWords.shift() ?? settings.name;
  const titleRest = titleWords.join(" ");

  return (
    <div className="scene">
      <div className="ambient" aria-hidden="true">
        <span className="haze haze-a" />
        <span className="haze haze-b" />
        {[
          [8, "16s", "-2s", "30px"],
          [17, "21s", "-9s", "-26px"],
          [26, "18s", "-14s", "18px"],
          [39, "24s", "-4s", "-34px"],
          [52, "17s", "-11s", "24px"],
          [64, "22s", "-7s", "-20px"],
          [73, "19s", "-16s", "32px"],
          [86, "25s", "-3s", "-28px"],
          [94, "20s", "-13s", "16px"],
        ].map(([x, dur, delay, drift], index) => (
          <span
            key={index}
            className="ember"
            style={
              {
                "--x": `${x}%`,
                "--dur": dur,
                "--delay": delay,
                "--drift": drift,
              } as CSSProperties
            }
          />
        ))}
      </div>

      <header className="hud">
        <div className="shell">
          <div className="hud-inner">
            <div className="brand">
              <Brand logo={settings.logo || ""} name={settings.name} />
              <div className="brand-text">
                <span className="brand-name">{settings.name}</span>
                <span className="brand-sub">{settings.tagline}</span>
              </div>
            </div>
            <div className="hud-side">
              {table ? (
                <span className="table-chip">
                  <Icon name="pin" size={13} />
                  میز {faDigits(table)}
                </span>
              ) : null}
              <span className={`open-chip ${openState.open ? "is-open" : ""}`}>
                <i />
                <span>{openState.label}</span>
              </span>
              <button
                type="button"
                className="icon-btn"
                aria-pressed={soundOn}
                aria-label={soundOn ? "قطع صدای منو" : "پخش صدای منو"}
                onClick={toggleSound}
              >
                <Icon name={soundOn ? "sound" : "mute"} />
                <span>صدا</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <main>
        <div className="shell">
          <section className="hero">
            <div className="hero-main">
              <div className="kicker">
                <span className="kicker-label">منوی رستوران</span>
                <span className="kicker-rule" />
                <span>{todayLabel()}</span>
              </div>
              <h1>
                <span className="hero-line">{titleFirst}</span>
                {titleRest ? <span className="hero-line accent">{titleRest}</span> : null}
              </h1>
              <p className="hero-tagline">{settings.tagline}</p>
              <p className="hero-lead">{settings.about}</p>
              <div className="hero-meta">
                {settings.phone ? (
                  <a className="meta-item" href={`tel:${tel}`}>
                    <Icon name="phone" size={15} />
                    {settings.phone}
                  </a>
                ) : null}
                {settings.address ? (
                  <span className="meta-item">
                    <Icon name="pin" size={15} />
                    {settings.address}
                  </span>
                ) : null}
                {settings.hours ? (
                  <span className="meta-item">
                    <Icon name="clock" size={15} />
                    {settings.hours}
                  </span>
                ) : null}
              </div>
            </div>

            <aside className="hero-aside">
              <div className="aside-top">
                <span className="aside-label">وضعیت رستوران</span>
                <span className={`status-line ${openState.open ? "" : "closed"}`}>
                  <i />
                  {openState.open ? "باز" : "بسته"}
                </span>
              </div>
              <div className="aside-row">
                <span>امروز</span>
                <b>{todayLabel()}</b>
              </div>
              <div className="aside-row">
                <span>ساعت کاری</span>
                <b className="gold">{settings.hours}</b>
              </div>
              <div className="aside-row">
                <span>تعداد آیتم</span>
                <b>{fa(products.length)} مورد</b>
              </div>
              {settings.notice ? <p className="aside-foot">{settings.notice}</p> : null}
            </aside>
          </section>
        </div>

        <div className="toolbar" id="menu">
          <div className="shell">
            <div className="toolbar-inner">
              <div className="search">
                <span className="search-icon">
                  <Icon name="search" />
                </span>
                <label className="sr-only" htmlFor="menu-search">
                  جست‌وجو در منو
                </label>
                <input
                  id="menu-search"
                  ref={searchRef}
                  className="search-input"
                  type="search"
                  placeholder="دنبال چه چیزی هستید؟"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
                {query ? (
                  <button
                    type="button"
                    className="search-clear"
                    onClick={() => setQuery("")}
                    aria-label="پاک کردن جست‌وجو"
                  >
                    <Icon name="close" />
                  </button>
                ) : null}
              </div>

              <div className="sort-wrap">
                <Icon name="filter" />
                <label className="sr-only" htmlFor="menu-sort">
                  مرتب‌سازی
                </label>
                <select
                  id="menu-sort"
                  className="sort-select"
                  value={sort}
                  onChange={(event) => setSort(event.target.value as SortValue)}
                >
                  {SORTS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <span className="toolbar-meta">
                {isFiltering ? (
                  <>
                    <b>{fa(filtered.length)}</b> نتیجه
                  </>
                ) : (
                  <>{fa(products.length)} آیتم</>
                )}
              </span>

              <div className="cat-scroller" role="tablist" aria-label="دسته‌بندی منو">
                <button
                  type="button"
                  role="tab"
                  aria-selected={category === "all"}
                  className={`cat-pill ${category === "all" ? "is-active" : ""}`}
                  onClick={() => setCategory("all")}
                >
                  همه
                  <b>{fa(products.length)}</b>
                </button>
                {categories.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={category === item.id}
                    className={`cat-pill ${category === item.id ? "is-active" : ""}`}
                    onClick={() => setCategory(item.id)}
                  >
                    {item.name}
                    <b>{fa(counts.get(item.id) ?? 0)}</b>
                  </button>
                ))}
              </div>

              {availableTags.length > 0 ? (
                <div className="tag-scroller" aria-label="فیلترها">
                  {availableTags.map((item) => (
                    <button
                      key={item}
                      type="button"
                      className={`tag-pill ${tag === item ? "is-active" : ""}`}
                      onClick={() => setTag(tag === item ? null : item)}
                      aria-pressed={tag === item}
                    >
                      {TAG_LABELS[item]}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        </div>

        <div className="shell">
          <div className="menu-layout">
            <aside className="rail" aria-label="دسته‌بندی">
              <div className="rail-head">
                <span>دسته‌ها</span>
                <b>{fa(categories.length)} گروه</b>
              </div>
              <div className="rail-list">
                <button
                  type="button"
                  className={`rail-item ${category === "all" ? "is-active" : ""}`}
                  onClick={() => setCategory("all")}
                  onPointerEnter={() => playSound("hover")}
                  aria-current={category === "all"}
                >
                  <span className="rail-index">۰</span>
                  <span className="rail-text">
                    <span className="rail-name">همهٔ منو</span>
                    <span className="rail-desc">یک نگاه به همه</span>
                  </span>
                  <span className="rail-count">{fa(products.length)}</span>
                </button>
                {categories.map((item, index) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`rail-item ${category === item.id ? "is-active" : ""}`}
                    onClick={() => setCategory(item.id)}
                    onPointerEnter={() => playSound("hover")}
                    aria-current={category === item.id}
                  >
                    <span className="rail-index">
                      {faDigits(String(index + 1).padStart(2, "0"))}
                    </span>
                    <span className="rail-text">
                      <span className="rail-name">{item.name}</span>
                      <span className="rail-desc">{item.description}</span>
                    </span>
                    <span className="rail-count">{fa(counts.get(item.id) ?? 0)}</span>
                  </button>
                ))}
              </div>
              {availableTags.length > 0 ? (
                <div className="rail-note">
                  <b>فیلتر سریع</b>
                  <div className="rail-tags">
                    {availableTags.map((item) => (
                      <button
                        key={item}
                        type="button"
                        className={`tag-pill ${tag === item ? "is-active" : ""}`}
                        onClick={() => setTag(tag === item ? null : item)}
                        aria-pressed={tag === item}
                      >
                        {TAG_LABELS[item]}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </aside>

            <div className="content">
              {!isFiltering && featured.length > 0 ? (
                <>
                  <div className="section-head">
                    <h2 className="section-title">پیشنهاد سرآشپز</h2>
                    <span className="section-sub">
                      {fa(featured.length)} انتخاب، امشب
                    </span>
                  </div>
                  <div className={`featured featured--${featured.length}`}>
                    {featured.map((product, index) => (
                      <button
                        key={product.id}
                        type="button"
                        className="f-card"
                        onClick={() => openProduct(product)}
                        onPointerEnter={() => playSound("hover")}
                        aria-haspopup="dialog"
                      >
                        <span className="f-media">
                          <SmartImage
                            src={product.image}
                            alt={product.name}
                            sizes={index === 0 ? "(max-width: 760px) 78vw, 55vw" : "(max-width: 760px) 78vw, 30vw"}
                            priority={index === 0}
                          />
                        </span>
                        <span className="f-body">
                          <span className="f-badge">
                            <Icon name="star" size={11} />
                            انتخاب آشپزخانه
                          </span>
                          <span className="f-title">{product.name}</span>
                          <span className="f-desc">{product.description}</span>
                          <span className="f-price">
                            <b>{fa(product.price)}</b>
                            {currency}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                </>
              ) : null}

              <div className="section-head">
                <h2 className="section-title">
                  {isFiltering ? "نتیجه‌ها" : "منوی کامل"}
                </h2>
                <span className="section-sub">
                  {isFiltering
                    ? `${fa(filtered.length)} مورد پیدا شد`
                    : `${fa(products.length)} آیتم در ${fa(categories.length)} دسته`}
                </span>
              </div>

              <div onKeyDown={onGridKeyDown}>
                {filtered.length === 0 ? (
                  <div className="empty">
                    <span className="empty-icon">
                      <Icon name="search" />
                    </span>
                    <h3>چیزی پیدا نشد</h3>
                    <p>عبارت یا فیلتر دیگری را امتحان کنید.</p>
                    <button type="button" onClick={reset}>
                      پاک کردن فیلترها
                    </button>
                  </div>
                ) : grouped ? (
                  groups.map((group) => (
                    <section className="group" key={group.category.id}>
                      <div className="group-head">
                        <h3 className="group-title">
                          {group.category.name}
                          <span>{fa(group.items.length)}</span>
                        </h3>
                        <span className="group-line" />
                        <span className="group-desc">{group.category.description}</span>
                      </div>
                      <div className="grid">
                        {group.items.map((product, index) => (
                          <ProductCard
                            key={product.id}
                            product={product}
                            index={index}
                            currency={currency}
                            onOpen={openProduct}
                          />
                        ))}
                      </div>
                    </section>
                  ))
                ) : (
                  <div className="grid" key={`${category}-${tag}-${sort}-${query}`}>
                    {filtered.map((product, index) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        index={index}
                        currency={currency}
                        onOpen={openProduct}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="footer">
        <div className="shell">
          <div className="footer-grid">
            <div className="footer-brand">
              <Brand logo={settings.logo || ""} name={settings.name} />
              <h2>{settings.name}</h2>
              <p>{settings.tagline}. {settings.about}</p>
            </div>
            <div className="footer-col">
              <h3>تماس و نشانی</h3>
              {settings.phone ? (
                <a className="footer-link" href={`tel:${tel}`}>
                  <Icon name="phone" size={14} />
                  {settings.phone}
                </a>
              ) : null}
              {settings.address ? (
                <span className="footer-link">
                  <Icon name="pin" size={14} />
                  {settings.address}
                </span>
              ) : null}
              {settings.hours ? (
                <span className="footer-link">
                  <Icon name="clock" size={14} />
                  {settings.hours}
                </span>
              ) : null}
            </div>
            <div className="footer-col">
              <h3>شبکه‌های اجتماعی</h3>
              {settings.instagram ? (
                <a
                  className="footer-link"
                  href={`https://instagram.com/${settings.instagram.replace(/^@/, "")}`}
                  target="_blank"
                  rel="noreferrer noopener"
                >
                  <Icon name="instagram" size={14} />
                  @{settings.instagram.replace(/^@/, "")}
                </a>
              ) : null}
              <span className="footer-link">
                <Icon name="qr" size={14} />
                منوی دیجیتال، همیشه به‌روز
              </span>
            </div>
          </div>
          <div className="footer-bottom">
            <span>
              © {new Intl.DateTimeFormat("fa-IR", { year: "numeric" }).format(new Date())}{" "}
              {settings.name}
            </span>
            <span>قیمت‌ها به {currency} است</span>
          </div>
        </div>
      </footer>

      <div className="keys-hint" aria-hidden="true">
        <span>
          <kbd>/</kbd> جست‌وجو
        </span>
        <span>
          <kbd>←</kbd>
          <kbd>→</kbd> حرکت
        </span>
        <span>
          <kbd>↵</kbd> جزئیات
        </span>
        <span>
          <kbd>Esc</kbd> بستن
        </span>
        <span>
          <kbd>M</kbd> صدا
        </span>
      </div>

      <p className="sr-only" aria-live="polite">
        {fa(filtered.length)} آیتم نمایش داده می‌شود
      </p>

      {active ? (
        <ProductDetail
          product={active}
          currency={currency}
          phone={settings.phone || ""}
          onClose={closeProduct}
        />
      ) : null}
    </div>
  );
}

function ProductCard({
  product,
  index,
  currency,
  onOpen,
}: {
  product: Product;
  index: number;
  currency: string;
  onOpen: (product: Product) => void;
}) {
  return (
    <button
      type="button"
      className="card"
      data-card
      style={{ "--i": Math.min(index, 8) } as CSSProperties}
      onClick={() => onOpen(product)}
      onPointerEnter={() => playSound("hover")}
      aria-haspopup="dialog"
    >
      <span className="card-media">
        <SmartImage
          src={product.image}
          alt={product.name}
          sizes="(max-width: 520px) 100vw, (max-width: 980px) 45vw, 280px"
        />
        <span className="card-badges">
          <ProductBadges tags={product.tags} limit={2} />
        </span>
      </span>
      <span className="card-body">
        <span className="card-cat">
          {product.category_name ?? "منو"}
          {product.featured ? " · انتخاب آشپزخانه" : ""}
        </span>
        <span className="card-title">{product.name}</span>
        <span className="card-desc">{product.description}</span>
        <span className="card-foot">
          <span className="price">
            <b>{fa(product.price)}</b>
            <span>{currency}</span>
            {product.old_price && product.old_price > product.price ? (
              <small>{fa(product.old_price)}</small>
            ) : null}
          </span>
          <span className="card-go">
            جزئیات
            <Icon name="arrow" size={13} />
          </span>
        </span>
      </span>
    </button>
  );
}

const faNumber = new Intl.NumberFormat("fa-IR");

export function fa(value: number) {
  return faNumber.format(value);
}

export function price(value: number) {
  return faNumber.format(Math.max(0, Math.round(value)));
}

const DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];

export function faDigits(value: string | number) {
  return String(value).replace(/[0-9]/g, (digit) => DIGITS[Number(digit)]);
}

export function toEnglishDigits(value: string) {
  return value
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));
}

export function parsePrice(value: FormDataEntryValue | null, fallback = 0) {
  if (typeof value !== "string") return fallback;
  const normalized = toEnglishDigits(value).replace(/[^\d]/g, "");
  if (!normalized) return fallback;
  return Number(normalized);
}

function minutesOf(time: string) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function openingState(openTime: string, closeTime: string) {
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Tehran",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const now = formatter.format(new Date());
  const open = minutesOf(openTime);
  const close = minutesOf(closeTime);
  const current = minutesOf(now);
  if (open == null || close == null || current == null) {
    return { open: false, label: "ساعت کاری" };
  }
  const isOpen =
    close >= open
      ? current >= open && current < close
      : current >= open || current < close;
  return { open: isOpen, label: isOpen ? "همین حالا باز است" : "بسته است" };
}

export function todayLabel() {
  return new Intl.DateTimeFormat("fa-IR", {
    timeZone: "Asia/Tehran",
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());
}

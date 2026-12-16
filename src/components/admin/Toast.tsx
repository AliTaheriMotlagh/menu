"use client";

import { useEffect } from "react";
import { Icon } from "@/components/Icon";

export type ToastData = { type: "ok" | "error"; text: string } | null;

export function Toast({
  data,
  onClose,
}: {
  data: ToastData;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!data) return;
    const timer = window.setTimeout(onClose, 3800);
    return () => window.clearTimeout(timer);
  }, [data, onClose]);

  if (!data) return null;

  return (
    <div className={`toast toast-${data.type}`} role="status" aria-live="polite">
      <Icon name={data.type === "ok" ? "check" : "close"} size={15} />
      <span>{data.text}</span>
      <button type="button" onClick={onClose} aria-label="بستن">
        <Icon name="close" size={12} />
      </button>
    </div>
  );
}

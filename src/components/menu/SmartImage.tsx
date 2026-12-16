"use client";

import Image from "next/image";
import { useState } from "react";
import { Icon } from "@/components/Icon";

type Props = {
  src: string;
  alt: string;
  sizes: string;
  priority?: boolean;
  fallbackIcon?: string;
  label?: string;
};

export function SmartImage({
  src,
  alt,
  sizes,
  priority = false,
  fallbackIcon = "flame",
  label = "بدون تصویر",
}: Props) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <span className="card-fallback" aria-label={alt} role="img">
        <Icon name={fallbackIcon} />
        <em>{label}</em>
      </span>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      onError={() => setFailed(true)}
    />
  );
}

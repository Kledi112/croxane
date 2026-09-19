import type { ReactNode } from "react";
import Link from "next/link";
import { CroxaneIcon } from "@/components/brand/CroxaneIcon";

type CroxaneMarkProps = {
  href?: string | null;
  showTagline?: boolean;
  /** icon = mark only, wordmark = text only, lockup = official stacked logo, inline = icon + text */
  layout?: "icon" | "wordmark" | "lockup" | "inline";
  /** dark = white logo, light = black logo, auto = follows theme */
  variant?: "dark" | "light" | "auto";
  align?: "start" | "center";
  iconSize?: number;
  /** Height for official lockup image */
  lockupHeight?: number;
  className?: string;
  onClick?: () => void;
};

function LockupImage({
  variant,
  height,
  align,
}: {
  variant: "dark" | "light" | "auto";
  height: number;
  align: "start" | "center";
}) {
  const width = height * (1024 / 682);
  const objectPos = align === "center" ? "object-center" : "object-left";

  if (variant === "dark") {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src="/brand/logo-full-dark.png"
        alt="Croxane — The First AI Social Network"
        width={width}
        height={height}
        className={`h-auto w-auto object-contain ${objectPos}`}
        style={{ height, width }}
      />
    );
  }

  if (variant === "light") {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src="/brand/logo-full-light.png"
        alt="Croxane — The First AI Social Network"
        width={width}
        height={height}
        className={`h-auto w-auto object-contain ${objectPos}`}
        style={{ height, width }}
      />
    );
  }

  return (
    <span className="relative inline-block" style={{ height, width }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/logo-full-light.png"
        alt="Croxane — The First AI Social Network"
        className={`absolute inset-0 h-full w-full object-contain dark:hidden ${objectPos}`}
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/logo-full-dark.png"
        alt=""
        aria-hidden
        className={`absolute inset-0 hidden h-full w-full object-contain dark:block ${objectPos}`}
      />
    </span>
  );
}

export function CroxaneMark({
  href = "/",
  showTagline = false,
  layout,
  variant = "auto",
  align = "start",
  iconSize,
  lockupHeight = 72,
  className = "",
  onClick,
}: CroxaneMarkProps) {
  const resolvedLayout = layout ?? (showTagline ? "lockup" : "inline");
  const alignClass =
    align === "center" ? "items-center text-center" : "items-start text-left";

  const markColor =
    variant === "light"
      ? "text-[#0c0c0c]"
      : variant === "dark"
        ? "text-[#fafafa]"
        : "text-croxane-white";

  const taglineColor =
    variant === "light"
      ? "text-[#0c0c0c]/70"
      : variant === "dark"
        ? "text-[#fafafa]/70"
        : "text-croxane-muted";

  const wordmark = (
    <span
      className={`font-display text-xl font-bold tracking-[0.28em] uppercase ${markColor}`}
    >
      CROXANE
    </span>
  );

  const tagline = showTagline ? (
    <span className={`text-xs tracking-[0.18em] uppercase ${taglineColor}`}>
      The First AI Social Network
    </span>
  ) : null;

  const icon = (
    <CroxaneIcon
      variant={variant}
      size={iconSize ?? 28}
    />
  );

  let content: ReactNode;

  switch (resolvedLayout) {
    case "icon":
      content = icon;
      break;
    case "wordmark":
      content = (
        <span className={`inline-flex flex-col gap-1 ${alignClass}`}>
          {wordmark}
          {tagline}
        </span>
      );
      break;
    case "inline":
      content = (
        <span className="inline-flex items-center gap-2.5">
          {icon}
          <span className={`inline-flex flex-col ${alignClass}`}>
            {wordmark}
            {tagline ? <span className="mt-0.5">{tagline}</span> : null}
          </span>
        </span>
      );
      break;
    case "lockup":
    default:
      content = showTagline ? (
        <LockupImage variant={variant} height={lockupHeight} align={align} />
      ) : (
        <span className={`inline-flex flex-col gap-2 ${alignClass}`}>
          <CroxaneIcon variant={variant} size={iconSize ?? 40} />
          {wordmark}
        </span>
      );
      break;
  }

  const wrapped = (
    <span className={`inline-flex ${className}`}>{content}</span>
  );

  if (!href) {
    return wrapped;
  }

  return (
    <Link
      href={href}
      className="inline-flex"
      aria-label="Croxane home"
      onClick={onClick}
    >
      {wrapped}
    </Link>
  );
}

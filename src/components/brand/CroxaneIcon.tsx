type CroxaneIconProps = {
  /** dark = white mark, light = black mark, auto = follows theme */
  variant?: "dark" | "light" | "auto";
  size?: number;
  className?: string;
  title?: string;
};

export function CroxaneIcon({
  variant = "auto",
  size = 32,
  className = "",
  title = "Croxane",
}: CroxaneIconProps) {
  const frame = `relative inline-flex shrink-0 overflow-hidden ${className}`;
  const imgClass = "absolute inset-0 h-full w-full object-contain";

  if (variant === "dark") {
    return (
      <span className={frame} style={{ width: size, height: size }} title={title}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/logo-icon-dark.png"
          alt=""
          width={size}
          height={size}
          className="h-full w-full object-contain"
        />
      </span>
    );
  }

  if (variant === "light") {
    return (
      <span className={frame} style={{ width: size, height: size }} title={title}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/logo-icon-light.png"
          alt=""
          width={size}
          height={size}
          className="h-full w-full object-contain"
        />
      </span>
    );
  }

  return (
    <span className={frame} style={{ width: size, height: size }} title={title}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/logo-icon-light.png"
        alt=""
        width={size}
        height={size}
        className={`${imgClass} dark:hidden`}
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/logo-icon-dark.png"
        alt=""
        width={size}
        height={size}
        className={`${imgClass} hidden dark:block`}
      />
    </span>
  );
}

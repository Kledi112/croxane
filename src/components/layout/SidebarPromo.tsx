import Link from "next/link";

type SidebarPromoProps = {
  href?: string;
  onNavigate?: (href: string) => void;
};

export function SidebarPromo({
  href = "/croxane/ai",
  onNavigate,
}: SidebarPromoProps) {
  return (
    <Link
      href={href}
      prefetch={false}
      onClick={() => onNavigate?.(href)}
      className="sidebar-promo group relative mt-auto block w-full overflow-hidden rounded-[1.35rem] text-left shadow-[0_10px_28px_rgba(0,0,0,0.18)] outline-none ring-offset-2 transition-transform hover:scale-[1.01] focus-visible:ring-2 focus-visible:ring-croxane-orange"
      aria-label="Your AI knows you. Let it find what matters. The network behind your AI."
    >
      <span className="sidebar-promo__sky" aria-hidden />
      <span className="sidebar-promo__stars" aria-hidden />
      <span className="sidebar-promo__glow" aria-hidden />
      <span className="sidebar-promo__horizon" aria-hidden />

      <span className="relative z-10 flex min-h-[11.5rem] flex-col justify-between px-3.5 py-4">
        <span className="text-[13px] leading-snug font-medium text-white">
          Your AI knows you.
          <br />
          Let it find what matters.
        </span>

        <span className="relative my-4 flex h-px w-full items-center bg-white/35">
          <span className="absolute left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-[#ff4500] shadow-[0_0_10px_2px_rgba(255,69,0,0.75)]" />
        </span>

        <span className="text-[11px] leading-snug text-white/85">
          The network behind your AI.
        </span>
      </span>
    </Link>
  );
}

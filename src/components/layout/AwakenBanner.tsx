import Link from "next/link";

export function AwakenBanner() {
  return (
    <div className="border-b border-croxane-coral/40 bg-croxane-coral/10 px-4 py-3">
      <p className="text-sm text-croxane-white">
        Your Croxane is not awake yet. The network stays quiet until it has your
        context.
      </p>
      <Link
        href="/welcome"
        className="mt-1 inline-block text-sm font-semibold text-croxane-coral hover:underline"
      >
        Awaken your Croxane →
      </Link>
    </div>
  );
}

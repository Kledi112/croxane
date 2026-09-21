import Link from "next/link";

export function AwakenBanner() {
  return (
    <div className="border-b border-croxane-orange/30 bg-croxane-orange/10 px-4 py-2.5">
      <p className="text-sm text-croxane-white">
        Your Croxane isn&apos;t awake yet.{" "}
        <Link
          href="/welcome"
          className="font-semibold text-croxane-orange hover:underline"
        >
          Create your Croxane →
        </Link>
      </p>
    </div>
  );
}

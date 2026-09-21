import { auth } from "@/lib/auth";

/** Guests only — signed-in users are redirected from the page to /explore. */
export default async function SearchLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await auth();
  return <>{children}</>;
}

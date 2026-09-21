import { redirect } from "next/navigation";

type Props = {
  searchParams: Promise<{ step?: string; source?: string; error?: string }>;
};

/** Legacy path — awaken flow lives on /welcome */
export default async function OnboardingRedirect({ searchParams }: Props) {
  const params = await searchParams;
  const q = new URLSearchParams();
  if (params.step) q.set("step", params.step);
  if (params.source) q.set("source", params.source);
  if (params.error) q.set("error", params.error);
  const qs = q.toString();
  redirect(`/welcome${qs ? `?${qs}` : ""}`);
}

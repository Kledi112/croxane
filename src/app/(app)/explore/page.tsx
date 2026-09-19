import { redirect } from "next/navigation";

type Props = {
  searchParams: Promise<{ q?: string }>;
};

/** Legacy route — identity pivot uses /search */
export default async function ExploreRedirect({ searchParams }: Props) {
  const params = await searchParams;
  const q = params.q ? `?q=${encodeURIComponent(params.q)}` : "";
  redirect(`/search${q}`);
}

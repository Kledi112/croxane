import { redirect } from "next/navigation";

/** Legacy route — Credits live at /credits. */
export default function TokensRedirectPage() {
  redirect("/credits");
}

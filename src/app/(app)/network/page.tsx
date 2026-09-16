import { redirect } from "next/navigation";

/** Legacy route — Connections lives at /connections. */
export default function NetworkRedirectPage() {
  redirect("/connections");
}

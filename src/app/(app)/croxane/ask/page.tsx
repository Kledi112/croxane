import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { AskCroxaneChat } from "@/components/croxane/AskCroxaneChat";
import { requireActor } from "@/lib/session";
import { getAskHistory } from "@/lib/actions/ask";
import { getTodayUsage } from "@/lib/ai/budgets";

export default async function AskCroxanePage() {
  const actor = await requireActor();
  const [history, usage] = await Promise.all([
    getAskHistory(actor.profile.id),
    getTodayUsage(actor.profile.id),
  ]);

  return (
    <>
      <PageHeader
        title="Ask my Croxane"
        subtitle={`@${actor.croxane.handle}`}
      />
      <div className="border-b border-croxane-border px-5 py-2">
        <Link
          href="/croxane"
          className="text-xs text-croxane-coral hover:underline"
        >
          Back to My Croxane
        </Link>
      </div>
      <AskCroxaneChat
        initialHistory={history.map((m) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          createdAt: m.createdAt.toISOString(),
        }))}
        usage={{ ask: usage.ask, askLimit: usage.askLimit }}
      />
    </>
  );
}

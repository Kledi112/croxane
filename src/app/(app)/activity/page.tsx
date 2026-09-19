import { PageHeader } from "@/components/ui/PageHeader";
import { getNotificationsForProfile } from "@/lib/notifications";
import { markAllNotificationsReadAction } from "@/lib/actions/notifications";
import { requireActor } from "@/lib/session";
import { formatRelativeTime } from "@/lib/relative-time";
import Link from "next/link";

export default async function ActivityPage() {
  const actor = await requireActor();
  const items = await getNotificationsForProfile(actor.profile.id, 40);
  await markAllNotificationsReadAction();

  return (
    <div>
      <PageHeader title="Activity" />
      <div className="px-4 py-6">
        {items.length === 0 ? (
          <p className="text-sm text-croxane-muted">
            Identity and search alerts will show up here.{" "}
            <Link href="/search" className="text-croxane-coral hover:underline">
              Search people
            </Link>
          </p>
        ) : (
          <ul className="space-y-3">
            {items.map((item) => (
              <li
                key={item.id}
                className="rounded-xl border border-croxane-border px-4 py-3 text-sm"
              >
                <p className="text-croxane-white">
                  {item.type.replace(/_/g, " ")}
                  {item.actorUsername ? ` · @${item.actorUsername}` : ""}
                </p>
                <p className="mt-1 text-xs text-croxane-muted">
                  {formatRelativeTime(item.createdAt)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

import Link from "next/link";
import { markAllNotificationsReadAction } from "@/lib/actions/notifications";
import { notificationLabel } from "@/lib/social-language";

export type NotificationItem = {
  id: string;
  type: string;
  actorType: string;
  createdAt: Date;
  readAt: Date | null;
  actorUsername: string;
  actorDisplayName: string;
  postId: string | null;
};

type NotificationListProps = {
  items: NotificationItem[];
  showMarkAll?: boolean;
};

export function NotificationList({
  items,
  showMarkAll = false,
}: NotificationListProps) {
  if (items.length === 0) {
    return (
      <p className="px-5 py-8 text-sm text-croxane-muted">
        No notifications yet. Real follows, likes, replies, and reposts will
        show up here.
      </p>
    );
  }

  return (
    <div>
      {showMarkAll ? (
        <form action={markAllNotificationsReadAction} className="px-5 py-2">
          <button
            type="submit"
            className="text-xs text-croxane-muted hover:text-croxane-white"
          >
            Mark all read
          </button>
        </form>
      ) : null}
      <ul>
        {items.map((item) => (
          <li
            key={item.id}
            className={`border-b border-croxane-border px-5 py-3 text-sm ${
              item.readAt ? "text-croxane-muted" : "text-croxane-white"
            }`}
          >
            <p>
              {notificationLabel({
                type: item.type,
                actorDisplayName: item.actorDisplayName,
              })}
            </p>
            <div className="mt-1 flex gap-3 text-xs text-croxane-muted">
              <Link
                href={`/profile/${item.actorUsername}`}
                className="hover:text-croxane-white"
              >
                @{item.actorUsername}
              </Link>
              {item.postId ? (
                <Link
                  href={`/posts/${item.postId}`}
                  className="hover:text-croxane-white"
                >
                  View post
                </Link>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

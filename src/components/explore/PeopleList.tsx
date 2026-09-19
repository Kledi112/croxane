import Link from "next/link";

type Person = {
  id: string;
  username: string;
  displayName: string;
  bio: string | null;
  headline?: string | null;
};

type PeopleListProps = {
  people: Person[];
  emptyLabel?: string;
};

export function PeopleList({
  people,
  emptyLabel = "No people yet.",
}: PeopleListProps) {
  if (people.length === 0) {
    return <p className="text-sm text-croxane-muted">{emptyLabel}</p>;
  }

  return (
    <ul className="space-y-3">
      {people.map((p) => (
        <li
          key={p.id}
          className="rounded-xl border border-croxane-border px-4 py-3"
        >
          <Link
            href={`/${p.username}`}
            className="text-sm font-semibold text-croxane-white hover:underline"
          >
            {p.displayName}
          </Link>
          <p className="text-xs text-croxane-muted">
            @{p.username}
            {p.headline ? ` · ${p.headline}` : ""}
          </p>
          {p.bio ? (
            <p className="mt-1 text-xs text-croxane-muted line-clamp-2">{p.bio}</p>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

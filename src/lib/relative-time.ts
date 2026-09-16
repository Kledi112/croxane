export function formatRelativeTime(input: Date | string) {
  const date = input instanceof Date ? input : new Date(input);
  const ms = Date.now() - date.getTime();
  const seconds = Math.round(ms / 1000);

  if (Number.isNaN(date.getTime())) return "";
  if (seconds < 45) return "now";
  if (seconds < 90) return "1m";

  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m`;

  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h`;

  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d`;

  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
  }).format(date);
}

type EmptyStateProps = {
  title: string;
  description: string;
  children?: React.ReactNode;
};

export function EmptyState({ title, description, children }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-start gap-3 px-5 py-16">
      <h2 className="font-display text-2xl font-semibold tracking-tight text-croxane-white">
        {title}
      </h2>
      <p className="max-w-md text-sm leading-relaxed text-croxane-muted">
        {description}
      </p>
      {children}
    </div>
  );
}

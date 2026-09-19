type PageHeaderProps = {
  title: string;
  subtitle?: string;
  children?: React.ReactNode;
};

export function PageHeader({ title, subtitle, children }: PageHeaderProps) {
  return (
    <header className="sticky top-0 z-10 border-b border-croxane-border bg-croxane-black/90 px-5 py-3.5 backdrop-blur-md">
      <h1 className="font-display text-lg font-semibold tracking-tight text-croxane-white">
        {title}
      </h1>
      {subtitle ? (
        <p className="mt-0.5 text-xs text-croxane-muted">{subtitle}</p>
      ) : null}
      {children}
    </header>
  );
}

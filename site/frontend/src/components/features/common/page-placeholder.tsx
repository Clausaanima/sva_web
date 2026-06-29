type PagePlaceholderProps = {
  title: string;
  description?: string;
};

export function PagePlaceholder({ title, description }: PagePlaceholderProps) {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10">
      <h1
        className="mb-3 text-2xl font-normal sm:text-3xl"
        style={{ fontFamily: "var(--font-accent)" }}
      >
        {title}
      </h1>
      {description ? (
        <p className="text-sm text-muted-foreground">{description}</p>
      ) : null}
    </div>
  );
}

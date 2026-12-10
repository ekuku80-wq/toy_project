export function ComingSoon({ title }: { title: string }) {
  return (
    <section className="flex flex-col gap-1">
      <h1 className="font-heading text-xl font-semibold">{title}</h1>
      <p className="text-sm text-muted-foreground">준비 중이에요.</p>
    </section>
  );
}

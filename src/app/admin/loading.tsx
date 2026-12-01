export default function AdminLoading() {
  return (
    <div className="animate-pulse space-y-6" aria-busy aria-label="Loading">
      <div className="h-8 w-48 rounded bg-sand" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-28 rounded-2xl bg-sand" />
        ))}
      </div>
      <div className="h-80 rounded-2xl bg-sand" />
    </div>
  );
}

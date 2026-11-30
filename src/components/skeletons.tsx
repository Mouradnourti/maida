export function MenuSkeleton() {
  return (
    <div className="min-h-screen animate-pulse">
      <div className="h-72 bg-night" />
      <div className="mx-auto grid max-w-6xl gap-3 px-6 pt-8 sm:grid-cols-2">
        {Array.from({ length: 6 }, (_, i) => <div key={i} className="h-36 rounded-[1.25rem] bg-sand" />)}
      </div>
    </div>
  );
}

export function BlockSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="animate-pulse space-y-3">
      {Array.from({ length: rows }, (_, i) => <div key={i} className="h-24 rounded-[1.25rem] bg-sand" />)}
    </div>
  );
}

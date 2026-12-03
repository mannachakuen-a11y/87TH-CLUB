export default function Loading() {
  return (
    <div className="mx-auto max-w-[1920px] px-4 pt-6 md:px-6" aria-busy="true" aria-label="Loading">
      <div className="h-12 w-64 animate-pulse bg-paper" />
      <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
        {Array.from({ length: 12 }).map((_, i) => <div key={i} className="aspect-[4/5] animate-pulse bg-paper" />)}
      </div>
    </div>
  );
}

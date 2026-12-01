export default function Loading() {
  return (
    <div className="space-y-8 animate-pulse" aria-busy="true">
      {/* Skeleton Header / Hero Card */}
      <div className="bg-white p-6 md:p-8 rounded-2xl border border-gray-100 flex flex-col md:flex-row gap-6 items-center md:items-start">
        <div className="w-36 h-44 bg-slate-200 rounded-xl flex-shrink-0" />
        <div className="flex-1 w-full space-y-4">
          <div className="h-7 w-48 bg-slate-200 rounded-lg mx-auto md:mx-0" />
          <div className="h-5 w-36 bg-slate-200 rounded mx-auto md:mx-0" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="h-16 bg-slate-100 rounded-lg" />
            <div className="h-16 bg-slate-100 rounded-lg" />
            <div className="h-16 bg-slate-100 rounded-lg" />
            <div className="h-16 bg-slate-100 rounded-lg" />
          </div>
        </div>
      </div>

      {/* Skeleton Grid Konten */}
      <div className="space-y-4">
        <div className="h-6 w-44 bg-slate-200 rounded" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="h-36 bg-slate-200 rounded-xl" />
          <div className="h-36 bg-slate-200 rounded-xl" />
          <div className="h-36 bg-slate-200 rounded-xl" />
        </div>
      </div>
    </div>
  );
}
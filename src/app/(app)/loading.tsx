import { Skeleton } from "@/components/ui/skeleton"

export default function Loading() {
  return (
    <div className="pt-safe flex flex-col gap-6 px-4 pb-24" aria-busy="true">
      <div className="flex flex-col gap-2 pt-3">
        <Skeleton className="h-8 w-40 rounded-lg" />
      </div>
      <Skeleton className="h-44 w-full rounded-3xl" />
      <div className="flex flex-col gap-2.5">
        <Skeleton className="h-6 w-32 rounded-md" />
        <div className="overflow-hidden rounded-2xl bg-card">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="flex items-center gap-3 py-2.5 pl-4">
              <Skeleton className="size-9 rounded-[0.6rem]" />
              <div className="flex flex-1 items-center gap-3 pr-4">
                <div className="flex flex-1 flex-col gap-1.5">
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-3.5 w-1/3" />
                </div>
                <Skeleton className="h-4 w-20" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

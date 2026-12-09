import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardLoading() {
  return (
    <div className="space-y-6 w-full pb-8">
      <Skeleton className="h-20 w-full rounded-2xl" />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-4">
        <Skeleton className="md:col-span-2 xl:col-span-5 h-36 rounded-2xl" />
        <Skeleton className="xl:col-span-4 h-36 rounded-2xl" />
        <Skeleton className="xl:col-span-3 h-36 rounded-2xl" />
        <Skeleton className="xl:col-span-4 h-28 rounded-2xl" />
        <Skeleton className="xl:col-span-4 h-28 rounded-2xl" />
        <Skeleton className="xl:col-span-4 h-28 rounded-2xl" />
      </div>
      <Skeleton className="h-72 w-full rounded-2xl" />
    </div>
  );
}

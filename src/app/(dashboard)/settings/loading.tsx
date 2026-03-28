import { Skeleton } from '@/components/ui/skeleton'

export default function SettingsLoading() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-8 w-56" />
      <Skeleton className="h-4 w-96" />
      <div className="h-[540px] rounded-2xl border border-border/70 bg-muted/30" />
    </div>
  )
}

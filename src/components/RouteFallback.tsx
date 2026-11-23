/** 懒加载路由首次进入时的占位 UI */
export default function RouteFallback() {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-text-secondary">
      <span className="h-8 w-8 animate-spin rounded-full border-2 border-border border-t-primary" />
      <span className="text-sm">页面加载中…</span>
    </div>
  )
}

import { cn } from '@/lib/utils'

export function StatCard({ label, value, delta, icon: Icon, iconColor = 'text-amber-400', trend }) {
  const positive = delta && !delta.startsWith('-')
  return (
    <div className="stat-card glass-card-hover">
      <div className="flex items-start justify-between">
        <span className="text-xs text-slate-400 uppercase tracking-wide font-medium">{label}</span>
        {Icon && (
          <div className={cn('w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center', iconColor)}>
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>
      <div className="text-3xl font-bold text-white mt-2">{value ?? '—'}</div>
      {delta && (
        <div className={cn('text-xs font-medium flex items-center gap-1 mt-1', positive ? 'text-crisis-green' : 'text-crisis-red')}>
          <span>{positive ? '▲' : '▼'} {delta}</span>
          {trend && <span className="text-slate-500 font-normal">{trend}</span>}
        </div>
      )}
    </div>
  )
}

export function SeverityBadge({ severity }) {
  const map = {
    critical: 'status-critical',
    high: 'bg-crisis-orange/20 text-crisis-orange border border-crisis-orange/30 status-badge',
    medium: 'status-warning',
    low: 'status-stable',
    stable: 'status-stable',
    inactive: 'status-inactive',
  }
  return (
    <span className={map[severity?.toLowerCase()] || 'status-inactive'}>
      <span className="w-1.5 h-1.5 rounded-full bg-current" />
      {severity}
    </span>
  )
}

export function LoadingSpinner({ size = 'md', className }) {
  const sizes = { sm: 'w-4 h-4', md: 'w-8 h-8', lg: 'w-12 h-12' }
  return <div className={cn('spinner', sizes[size], className)} />
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      {Icon && (
        <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center mb-4">
          <Icon className="w-8 h-8 text-slate-500" />
        </div>
      )}
      <h3 className="text-slate-300 font-semibold mb-1">{title}</h3>
      {description && <p className="text-slate-500 text-sm max-w-xs mb-4">{description}</p>}
      {action}
    </div>
  )
}

export function PageHeader({ title, subtitle, actions, breadcrumb }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6">
      <div>
        {breadcrumb && (
          <div className="text-xs text-slate-500 mb-1 flex items-center gap-1">
            {breadcrumb}
          </div>
        )}
        <h1 className="text-2xl font-bold text-white tracking-tight">{title}</h1>
        {subtitle && <p className="text-slate-400 text-sm mt-1">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
    </div>
  )
}

export function AlertBanner({ type = 'warning', message, onDismiss }) {
  const styles = {
    warning: 'bg-amber-500/10 border-amber-500/25 text-amber-300',
    error: 'bg-crisis-red/10 border-crisis-red/25 text-crisis-red',
    success: 'bg-crisis-green/10 border-crisis-green/25 text-crisis-green',
    info: 'bg-crisis-teal/10 border-crisis-teal/25 text-crisis-teal',
  }
  return (
    <div className={cn('flex items-start gap-3 p-4 rounded-xl border animate-fade-in', styles[type])}>
      <p className="text-sm flex-1">{message}</p>
      {onDismiss && (
        <button onClick={onDismiss} className="hover:opacity-70 transition-opacity text-lg leading-none">×</button>
      )}
    </div>
  )
}

export function DataTable({ columns, data, loading, onRowClick }) {
  if (loading) {
    return (
      <div className="space-y-2 p-4">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="h-10 rounded-lg shimmer" />
        ))}
      </div>
    )
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-white/8">
            {columns.map(col => (
              <th key={col.key} className="text-left py-3 px-4 text-xs font-semibold text-slate-400 uppercase tracking-wider whitespace-nowrap">
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="text-center py-12 text-slate-500">
                No data available
              </td>
            </tr>
          ) : (
            data.map((row, i) => (
              <tr
                key={row.id || i}
                className={cn('table-row', onRowClick && 'cursor-pointer hover:bg-white/5')}
                onClick={() => onRowClick?.(row)}
              >
                {columns.map(col => (
                  <td key={col.key} className="py-3 px-4 text-slate-300">
                    {col.render ? col.render(row[col.key], row) : (row[col.key] ?? '—')}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}

export { HealthBanner } from './HealthBanner'

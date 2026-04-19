import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs) {
  return twMerge(clsx(inputs))
}

export function formatDate(date) {
  if (!date) return 'N/A'
  const d = date instanceof Date ? date : new Date(date)
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d)
}

export function formatRelativeTime(date) {
  if (!date) return 'N/A'
  const d = date instanceof Date ? date : new Date(date)
  const now = new Date()
  const diff = now - d
  const seconds = Math.floor(diff / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)

  if (days > 0) return `${days}d ago`
  if (hours > 0) return `${hours}h ago`
  if (minutes > 0) return `${minutes}m ago`
  return 'Just now'
}

export function getSeverityColor(severity) {
  const map = {
    critical: 'text-crisis-red',
    high: 'text-crisis-orange',
    medium: 'text-amber-400',
    low: 'text-crisis-green',
    stable: 'text-crisis-teal',
  }
  return map[severity?.toLowerCase()] || 'text-slate-400'
}

export function getSeverityBg(severity) {
  const map = {
    critical: 'bg-crisis-red/20 border-crisis-red/30 text-crisis-red',
    high: 'bg-crisis-orange/20 border-crisis-orange/30 text-crisis-orange',
    medium: 'bg-amber-500/20 border-amber-500/30 text-amber-400',
    low: 'bg-crisis-green/20 border-crisis-green/30 text-crisis-green',
    stable: 'bg-crisis-teal/20 border-crisis-teal/30 text-crisis-teal',
  }
  return map[severity?.toLowerCase()] || 'bg-white/10 border-white/20 text-slate-400'
}

export function truncate(str, maxLen = 80) {
  if (!str) return ''
  return str.length > maxLen ? str.slice(0, maxLen) + '…' : str
}

export function generateId() {
  return Math.random().toString(36).substr(2, 9)
}

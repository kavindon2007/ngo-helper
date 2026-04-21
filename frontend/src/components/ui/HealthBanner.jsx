import React, { useEffect, useState } from 'react';
import { coreService } from '@/services/api';
import { ShieldCheck, ShieldAlert, ShieldX, Loader2 } from 'lucide-react';

export function HealthBanner() {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchHealth() {
      try {
        const data = await coreService.health();
        setHealth(data);
      } catch (err) {
        setHealth({ status: 'down', error: true });
      } finally {
        setLoading(false);
      }
    }
    fetchHealth();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-slate-400 text-xs px-3 py-1.5 bg-slate-800/50 rounded-full w-max border border-white/5">
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
        Checking systems...
      </div>
    );
  }

  if (health?.status === 'ok') {
    return (
      <div className="flex items-center gap-2 text-emerald-400 text-xs font-medium px-3 py-1.5 bg-emerald-500/10 rounded-full w-max border border-emerald-500/20">
        <ShieldCheck className="w-3.5 h-3.5" />
        All systems operational
      </div>
    );
  }

  if (health?.status === 'degraded') {
    return (
      <div className="flex items-center gap-2 text-amber-400 text-xs font-medium px-3 py-1.5 bg-amber-500/10 rounded-full w-max border border-amber-500/20 shadow-[0_0_10px_rgba(245,158,11,0.1)]">
        <ShieldAlert className="w-3.5 h-3.5" />
        Systems Degraded{!health?.firebase?.connected ? ' (Database Error)' : ''}{!health?.gemini?.connected ? ' (AI Disconnected)' : ''}
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 text-red-400 text-xs font-medium px-3 py-1.5 bg-red-500/10 rounded-full w-max border border-red-500/20 shadow-[0_0_10px_rgba(239,68,68,0.1)] animate-pulse">
      <ShieldX className="w-3.5 h-3.5" />
      Critical Services Down
    </div>
  );
}

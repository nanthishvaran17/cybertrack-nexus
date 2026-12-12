import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface TableLoadingStateProps {
  title?: string;
  subtitle?: string;
  rows?: number;
  columns?: string[];
}

export function TableLoadingState({
  title = 'Loading live records…',
  subtitle = 'Synchronizing with department ledger',
  rows = 5,
  columns,
}: TableLoadingStateProps) {
  return (
    <div className="w-full">
      {/* Visible user-friendly status banner */}
      <div className="px-5 py-3.5 border-b border-border/70 bg-primary/[0.03] flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          </div>
          <div>
            <p className="text-xs font-semibold text-foreground">{title}</p>
            <p className="text-[11px] text-muted-foreground">{subtitle}</p>
          </div>
        </div>
        <span className="text-[11px] font-mono font-medium text-primary hidden sm:inline">
          Fetching…
        </span>
      </div>

      {/* Optional column headers */}
      {columns && columns.length > 0 && (
        <div
          className="hidden md:grid gap-4 px-5 py-2.5 border-b border-border/60 text-[11px] font-bold uppercase tracking-wider text-muted-foreground bg-card"
          style={{ gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))` }}
        >
          {columns.map((col) => (
            <span key={col}>{col}</span>
          ))}
        </div>
      )}

      {/* Clean structured rows — no solid gray bars */}
      <div className="divide-y divide-border/60">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="px-5 py-3.5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="w-9 h-9 rounded-xl skeleton shrink-0" />
              <div className="space-y-1.5 flex-1 max-w-xs">
                <div className="h-3 w-36 rounded-full skeleton" />
                <div className="h-2.5 w-24 rounded-full skeleton" />
              </div>
            </div>
            <div className="hidden sm:block h-3 w-40 rounded-full skeleton" />
            <div className="hidden md:flex items-center gap-2">
              <div className="h-5 w-14 rounded-md skeleton" />
              <div className="h-5 w-12 rounded-md skeleton" />
            </div>
            <div className="h-6 w-20 rounded-full skeleton shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
}

interface PageLoadingStateProps {
  title?: string;
  subtitle?: string;
  cards?: number;
  className?: string;
}

export function PageLoadingState({
  title = 'Loading workspace…',
  subtitle = 'Retrieving latest department telemetry',
  cards = 4,
  className,
}: PageLoadingStateProps) {
  return (
    <div className={cn('space-y-5 w-full animate-fade-in', className)}>
      <div className="glass-card p-5 flex items-center gap-3.5">
        <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/25 flex items-center justify-center text-primary shrink-0">
          <Loader2 className="w-5 h-5 animate-spin" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-bold text-foreground">{title}</p>
          <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>
        </div>
      </div>

      {cards > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: cards }).map((_, i) => (
            <div key={i} className="glass-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="h-3 w-20 rounded-full skeleton" />
                <div className="w-8 h-8 rounded-lg skeleton" />
              </div>
              <div className="h-7 w-16 rounded-lg skeleton" />
              <div className="h-2.5 w-28 rounded-full skeleton" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

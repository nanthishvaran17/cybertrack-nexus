import { useState, useRef, useEffect, useMemo, type ReactNode } from 'react';
import { ChevronDown, Check, Search } from 'lucide-react';
import { cn } from '@/lib/utils';

export type SelectDotColor = 'cyan' | 'emerald' | 'amber' | 'rose' | 'slate' | 'purple';

export interface CustomSelectOption<T extends string | number = string> {
  value: T;
  label: string;
  description?: string;
  badge?: string | number;
  dotColor?: SelectDotColor;
  icon?: ReactNode;
}

interface CustomSelectProps<T extends string | number = string> {
  value: T;
  onChange: (value: T) => void;
  options: CustomSelectOption<T>[];
  placeholder?: string;
  icon?: ReactNode;
  menuTitle?: string;
  searchable?: boolean;
  align?: 'left' | 'right';
  isActiveFilter?: boolean;
  fullWidth?: boolean;
  className?: string;
  menuClassName?: string;
  ariaLabel?: string;
}

const DOT_STYLES: Record<SelectDotColor, string> = {
  cyan: 'bg-cyan-500 shadow-[0_0_8px_rgba(6,182,212,0.55)]',
  emerald: 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.55)]',
  amber: 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.55)]',
  rose: 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.55)]',
  purple: 'bg-purple-500 shadow-[0_0_8px_rgba(168,85,247,0.55)]',
  slate: 'bg-slate-400',
};

export function CustomSelect<T extends string | number = string>({
  value,
  onChange,
  options,
  placeholder = 'Select option...',
  icon,
  menuTitle,
  searchable = false,
  align = 'left',
  isActiveFilter = false,
  fullWidth = false,
  className,
  menuClassName,
  ariaLabel,
}: CustomSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value),
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.description && opt.description.toLowerCase().includes(q))
    );
  }, [options, query]);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  // Reset search & focus search input or sync highlighted index when opening
  useEffect(() => {
    if (open) {
      setQuery('');
      const idx = options.findIndex((o) => o.value === value);
      setHighlightedIndex(idx >= 0 ? idx : 0);
      if (searchable) {
        setTimeout(() => searchInputRef.current?.focus(), 10);
      }
    }
  }, [open, options, value, searchable]);

  // Keep highlighted option scrolled into view
  useEffect(() => {
    if (!open || !listRef.current) return;
    const el = listRef.current.querySelector(`[data-select-index="${highlightedIndex}"]`);
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ block: 'nearest' });
    }
  }, [highlightedIndex, open]);

  const selectOption = (opt: CustomSelectOption<T>) => {
    onChange(opt.value);
    setOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!open) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
        e.preventDefault();
        setOpen(true);
      }
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
      return;
    }

    if (filteredOptions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev + 1) % filteredOptions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev - 1 + filteredOptions.length) % filteredOptions.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = filteredOptions[highlightedIndex];
      if (target) selectOption(target);
    }
  };

  return (
    <div
      ref={containerRef}
      onKeyDown={handleKeyDown}
      className={cn('relative inline-block', fullWidth && 'w-full block')}
    >
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'flex items-center justify-between gap-2.5 h-9 px-3 rounded-xl border text-xs font-medium transition-all duration-150 shadow-sm select-none',
          fullWidth ? 'w-full' : 'min-w-[155px]',
          open
            ? 'bg-card border-primary/60 ring-2 ring-primary/15 text-foreground'
            : isActiveFilter
            ? 'bg-primary/[0.07] dark:bg-primary/15 border-primary/40 text-foreground hover:border-primary/60'
            : 'bg-background/90 dark:bg-slate-900/75 border-border/90 hover:border-primary/40 hover:bg-accent/50 text-foreground',
          className
        )}
      >
        <span className="flex items-center gap-2 min-w-0 truncate">
          {selectedOption?.dotColor ? (
            <span className={cn('w-2 h-2 rounded-full shrink-0', DOT_STYLES[selectedOption.dotColor])} />
          ) : (
            icon && <span className="text-muted-foreground shrink-0">{icon}</span>
          )}
          <span className="truncate font-semibold">
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </span>

        <span className="flex items-center gap-1.5 shrink-0">
          {selectedOption?.badge !== undefined && isActiveFilter && (
            <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md bg-primary/15 text-primary">
              {selectedOption.badge}
            </span>
          )}
          <ChevronDown
            className={cn(
              'w-3.5 h-3.5 text-muted-foreground transition-transform duration-200',
              open && 'rotate-180 text-primary'
            )}
          />
        </span>
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={ariaLabel || menuTitle || 'Options'}
          className={cn(
            'absolute top-full mt-2 z-50 min-w-[230px] popover-surface rounded-2xl overflow-hidden animate-scale-in ring-1 ring-primary/10',
            fullWidth && 'w-full min-w-full',
            align === 'right' ? 'right-0 origin-top-right' : 'left-0 origin-top-left',
            menuClassName
          )}
        >
          {/* Optional Header */}
          {menuTitle && (
            <div className="px-3.5 py-2 border-b border-border/75 bg-muted/30 dark:bg-white/[0.02] flex items-center justify-between">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-muted-foreground">
                {menuTitle}
              </span>
              <span className="text-[10px] font-mono text-muted-foreground/70">
                {filteredOptions.length}
              </span>
            </div>
          )}

          {/* Optional Search Box */}
          {searchable && (
            <div className="p-2 border-b border-border/70 bg-muted/20 dark:bg-white/[0.015]">
              <div className="relative flex items-center">
                <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setHighlightedIndex(0);
                  }}
                  placeholder="Filter options..."
                  className="w-full pl-8 pr-2.5 py-1.5 text-xs rounded-lg bg-background/90 border border-border/80 text-foreground placeholder:text-muted-foreground outline-none focus:outline-none focus-visible:outline-none focus-visible:shadow-none focus:border-primary/60"
                />
              </div>
            </div>
          )}

          {/* Options List */}
          <div ref={listRef} className="p-1.5 max-h-64 overflow-y-auto space-y-0.5">
            {filteredOptions.length === 0 ? (
              <div className="py-5 px-3 text-center text-xs text-muted-foreground">
                No options match &ldquo;{query}&rdquo;
              </div>
            ) : (
              filteredOptions.map((opt, idx) => {
                const isSelected = opt.value === value;
                const isHighlighted = idx === highlightedIndex;

                return (
                  <button
                    key={String(opt.value)}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    data-select-index={idx}
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    onClick={() => selectOption(opt)}
                    className={cn(
                      'w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl text-xs text-left transition-all duration-150 border',
                      isSelected
                        ? 'bg-primary/15 dark:bg-primary/20 border-primary/30 text-foreground font-semibold'
                        : isHighlighted
                        ? 'bg-accent/80 border-transparent text-foreground'
                        : 'bg-transparent border-transparent text-foreground/90 hover:bg-accent/60'
                    )}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      {opt.dotColor && (
                        <span className={cn('w-2 h-2 rounded-full shrink-0', DOT_STYLES[opt.dotColor])} />
                      )}
                      {opt.icon && (
                        <span className={cn('shrink-0', isSelected ? 'text-primary' : 'text-muted-foreground')}>
                          {opt.icon}
                        </span>
                      )}
                      <span className="min-w-0">
                        <span className="block truncate">{opt.label}</span>
                        {opt.description && (
                          <span className="block text-[10px] text-muted-foreground truncate font-normal">
                            {opt.description}
                          </span>
                        )}
                      </span>
                    </span>

                    <span className="flex items-center gap-1.5 shrink-0">
                      {opt.badge !== undefined && (
                        <span
                          className={cn(
                            'text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md border',
                            isSelected
                              ? 'bg-primary/15 border-primary/25 text-primary'
                              : 'bg-muted/70 dark:bg-white/5 border-border/60 text-muted-foreground'
                          )}
                        >
                          {opt.badge}
                        </span>
                      )}
                      {isSelected && <Check className="w-3.5 h-3.5 text-primary shrink-0" />}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

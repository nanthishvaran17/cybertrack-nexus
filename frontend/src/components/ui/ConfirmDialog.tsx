import { useEffect } from 'react';
import { AlertTriangle, LogOut, Loader2, ShieldAlert, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export type ConfirmDialogVariant = 'danger' | 'warning' | 'primary';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: ConfirmDialogVariant;
  icon?: 'logout' | 'alert' | 'warning';
  isLoading?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  icon = 'alert',
  isLoading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isLoading) {
        e.preventDefault();
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, isLoading, onCancel]);

  if (!open) return null;

  const iconTone =
    variant === 'danger'
      ? 'bg-rose-500/12 border-rose-500/25 text-rose-600 dark:text-rose-400'
      : variant === 'warning'
      ? 'bg-amber-500/12 border-amber-500/25 text-amber-600 dark:text-amber-400'
      : 'bg-primary/12 border-primary/25 text-primary';

  const confirmBtnTone =
    variant === 'danger'
      ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-sm shadow-rose-600/20'
      : variant === 'warning'
      ? 'bg-amber-600 hover:bg-amber-700 text-white shadow-sm shadow-amber-600/20'
      : 'bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm shadow-primary/20';

  const IconComp =
    icon === 'logout' ? LogOut : variant === 'warning' ? AlertTriangle : ShieldAlert;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/60 dark:bg-black/75 backdrop-blur-sm animate-fade-in"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-desc"
    >
      <div
        className="fixed inset-0 -z-10"
        onClick={() => !isLoading && onCancel()}
        aria-hidden
      />

      <div className="w-full max-w-md popover-surface rounded-2xl overflow-hidden animate-scale-in">
        <div className="p-6 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div
                className={cn(
                  'w-10 h-10 rounded-xl border flex items-center justify-center shrink-0',
                  iconTone
                )}
              >
                <IconComp className="w-5 h-5" />
              </div>
              <div className="space-y-1.5 pt-0.5">
                <h2 id="confirm-dialog-title" className="text-sm font-bold text-foreground">
                  {title}
                </h2>
                <p id="confirm-dialog-desc" className="text-xs text-muted-foreground leading-relaxed">
                  {description}
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={isLoading}
              onClick={onCancel}
              aria-label="Close confirmation"
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent/80 transition-colors shrink-0 disabled:opacity-40"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="px-6 py-3.5 bg-muted/40 border-t border-border/80 flex items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={isLoading}
            onClick={onCancel}
            className="px-4 py-2 rounded-xl bg-card border border-border hover:bg-accent text-xs font-semibold text-foreground transition-colors disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={isLoading}
            onClick={onConfirm}
            className={cn(
              'px-4 py-2 rounded-xl text-xs font-bold transition-colors inline-flex items-center gap-1.5 disabled:opacity-60',
              confirmBtnTone
            )}
          >
            {isLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

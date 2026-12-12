import { Link, useLocation } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';
import { cn } from '@/lib/utils';

const ROUTE_LABELS: Record<string, string> = {
  '': 'Overview',
  'students': 'Students',
  'platforms': 'Learning Platforms',
  'certifications': 'Certifications',
  'evidence': 'Evidence Verification',
  'mentor': 'Mentor Workspace',
  'analytics': 'Analytics & Reports',
  'integrations': 'Integration Health',
  'audit': 'Audit Logs',
  'settings': 'Settings',
  'profile': 'Account & Profile',
  'login': 'Sign In',
  '404': 'Not Found',
};

export function Breadcrumbs({ variant = 'default' }: { variant?: 'default' | 'header' }) {
  const location = useLocation();
  const pathnames = location.pathname.split('/').filter((x) => x);
  const isHeader = variant === 'header';

  // If on login or root overview, we can show a compact breadcrumb
  if (location.pathname === '/login') {
    return null;
  }

  return (
    <nav
      aria-label="Breadcrumb"
      className={cn(
        'flex items-center space-x-1.5 text-xs',
        isHeader ? 'text-slate-300' : 'text-muted-foreground'
      )}
    >
      <Link
        to="/"
        className={cn(
          'group flex items-center justify-center w-7 h-7 transition-colors rounded-lg',
          isHeader
            ? 'text-slate-300 hover:text-white hover:bg-white/10'
            : 'text-muted-foreground hover:text-primary hover:bg-accent/70'
        )}
        title={pathnames.length === 0 ? 'Overview (Current Page)' : 'Go to Overview'}
        aria-label="Overview Home"
        aria-current={pathnames.length === 0 ? 'page' : undefined}
      >
        <Home
          className={cn(
            'w-3.5 h-3.5 transition-colors',
            isHeader ? 'group-hover:text-sky-300' : 'group-hover:text-primary'
          )}
        />
      </Link>

      {pathnames.length === 0 ? (
        <>
          <ChevronRight className={cn('w-3.5 h-3.5 shrink-0', isHeader ? 'text-slate-500' : 'text-muted-foreground/50')} />
          <span className={cn('font-semibold', isHeader ? 'text-white' : 'text-foreground')}>Overview</span>
        </>
      ) : (
        pathnames.map((segment, index) => {
          const to = `/${pathnames.slice(0, index + 1).join('/')}`;
          const isLast = index === pathnames.length - 1;
          const label = ROUTE_LABELS[segment.toLowerCase()] || decodeURIComponent(segment);

          return (
            <div key={to} className="flex items-center space-x-1.5">
              <ChevronRight className={cn('w-3.5 h-3.5 shrink-0', isHeader ? 'text-slate-500' : 'text-muted-foreground/50')} />
              {isLast ? (
                <span
                  className={cn('font-semibold truncate max-w-[200px]', isHeader ? 'text-white' : 'text-foreground')}
                  aria-current="page"
                >
                  {label}
                </span>
              ) : (
                <Link
                  to={to}
                  className={cn(
                    'transition-colors truncate max-w-[150px]',
                    isHeader ? 'text-slate-300 hover:text-white' : 'hover:text-foreground'
                  )}
                >
                  {label}
                </Link>
              )}
            </div>
          );
        })
      )}
    </nav>
  );
}

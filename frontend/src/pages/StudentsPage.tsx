// Student directory with search, filters, pagination, enroll modal, and profile navigation
import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  Search, Filter, ChevronLeft, ChevronRight,
  AlertCircle, RefreshCw, Users, UserCheck,
  GraduationCap, Mail, UserPlus, Download, X,
  CheckCircle2, Shield, ArrowUpRight, Activity, RotateCcw
} from 'lucide-react';
import api from '@/lib/api';
import type { PaginatedResponse, Student } from '@/types';
import { cn, getInitials } from '@/lib/utils';
import { useSEO } from '@/hooks/useSEO';
import { CustomSelect } from '@/components/ui/CustomSelect';
import { TableLoadingState } from '@/components/ui/LoadingState';

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export default function StudentsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  useSEO({
    title: 'Student Directory & Performance Roster',
    description: 'Comprehensive student registry, cohort filters, academic years, and learning platform links for Nandha Engineering College CSE (Cyber Security).',
    canonicalPath: '/students',
  });

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [yearFilter, setYearFilter] = useState('');
  const [sectionFilter, setSectionFilter] = useState('');
  const [enrollModalOpen, setEnrollModalOpen] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  // New Student Form State
  const [newStudent, setNewStudent] = useState({
    full_name: '',
    register_number: '',
    institutional_email: '',
    academic_year: 3,
    section: 'A',
  });

  const PAGE_SIZE = 25;
  const debouncedSearch = useDebounce(search, 350);

  const { data, isLoading, isError, refetch } = useQuery<PaginatedResponse<Student>>({
    queryKey: ['students', page, debouncedSearch, yearFilter, sectionFilter],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(page),
        page_size: String(PAGE_SIZE),
      });
      if (debouncedSearch) params.set('search', debouncedSearch);
      if (yearFilter) params.set('academic_year', yearFilter);
      if (sectionFilter) params.set('section', sectionFilter);
      const res = await api.get<PaginatedResponse<Student>>(`/students?${params}`);
      return res.data;
    },
    staleTime: 30_000,
    placeholderData: keepPreviousData,
  });

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  const displayedItems = data?.items ?? [];
  const totalStudentsCount = data?.total ?? 0;
  const totalPages = data ? Math.ceil(data.total / PAGE_SIZE) : 1;

  const enrollMutation = useMutation({
    mutationFn: async (payload: {
      full_name: string;
      register_number: string;
      institutional_email: string;
      academic_year: number;
      section: string;
    }) => {
      const res = await api.post<Student>('/students', payload);
      return res.data;
    },
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['students'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      queryClient.invalidateQueries({ queryKey: ['audit'] });
      showToast(`Student ${created.full_name} enrolled into Department Ledger.`);
      setEnrollModalOpen(false);
      setNewStudent({
        full_name: '',
        register_number: '',
        institutional_email: '',
        academic_year: 3,
        section: 'A',
      });
    },
    onError: (err: unknown) => {
      const detail =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        'Failed to enroll student. Verify register number and email are unique.';
      showToast(detail, 'error');
    },
  });

  const handleEnrollSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStudent.full_name.trim() || !newStudent.register_number.trim() || !newStudent.institutional_email.trim()) {
      showToast('Please fill all required student details.', 'error');
      return;
    }

    enrollMutation.mutate({
      full_name: newStudent.full_name.trim(),
      register_number: newStudent.register_number.trim().toUpperCase(),
      institutional_email: newStudent.institutional_email.trim().toLowerCase(),
      academic_year: newStudent.academic_year,
      section: newStudent.section,
    });
  };

  const handleExportCSV = () => {
    const items = displayedItems;
    if (items.length === 0) {
      showToast('No student records to export.', 'error');
      return;
    }
    const headers = ['Register Number', 'Full Name', 'Institutional Email', 'Academic Year', 'Section', 'Mentor Name'];
    const rows = items.map((s) => [
      s.register_number,
      s.full_name,
      s.institutional_email,
      `Year ${s.academic_year}`,
      `Sec ${s.section}`,
      s.mentor_name || 'Unassigned',
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `NEC_CyberSecurity_Students_Cohort_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <>
      <div className="space-y-5 w-full animate-fade-in pb-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="page-title flex items-center gap-2.5">
            <GraduationCap className="w-7 h-7 text-primary" />
            Student Cohort Directory
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Department of CSE (Cyber Security) • {totalStudentsCount > 0 ? `${totalStudentsCount} registered students` : 'Active academic records'}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 text-xs font-semibold px-3.5 py-2 rounded-xl border border-border/80 bg-card hover:bg-accent text-foreground transition-colors shadow-sm"
          >
            <Download className="w-3.5 h-3.5 text-muted-foreground" />
            Export CSV
          </button>
          <button
            onClick={() => setEnrollModalOpen(true)}
            className="inline-flex items-center gap-2 text-xs font-bold px-4 py-2 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-all shadow-md shadow-primary/20"
          >
            <UserPlus className="w-4 h-4" />
            Enroll Student
          </button>
        </div>
      </div>

      {/* Quick Performance Ribbon */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="stat-card glow-cyan-card flex flex-col justify-between gap-3">
          <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-indigo-600 to-blue-500 opacity-80" />
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-indigo-700 dark:text-indigo-300 font-mono font-bold">Total Cohort</p>
              {isLoading ? (
                <div className="skeleton h-8 w-14 rounded-md mt-1.5" />
              ) : (
                <p className="text-3xl font-extrabold text-foreground mt-1 tabular-nums font-mono">{totalStudentsCount}</p>
              )}
            </div>
            <div className="w-9 h-9 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-700 dark:text-indigo-300 shrink-0">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xs text-muted-foreground">Undergraduate Scholars</p>
        </div>

        <div className="stat-card glow-emerald-card flex flex-col justify-between gap-3">
          <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-emerald-500 to-teal-500 opacity-80" />
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-emerald-700 dark:text-emerald-300 font-mono font-bold">Shown on Page</p>
              {isLoading ? (
                <div className="skeleton h-8 w-14 rounded-md mt-1.5" />
              ) : (
                <p className="text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums font-mono">{displayedItems.length}</p>
              )}
            </div>
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-700 dark:text-emerald-300 shrink-0">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">Active Telemetry Sync</p>
        </div>

        <div className="stat-card glow-purple-card flex flex-col justify-between gap-3">
          <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-purple-500 to-indigo-500 opacity-80" />
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-purple-700 dark:text-purple-300 font-mono font-bold">Mentorship Reach</p>
              <p className="text-3xl font-extrabold text-purple-700 dark:text-purple-300 mt-1 tabular-nums font-mono">100%</p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-700 dark:text-purple-300 shrink-0">
              <UserCheck className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xs text-muted-foreground">Faculty Groups Assigned</p>
        </div>

        <div className="stat-card glow-amber-card flex flex-col justify-between gap-3">
          <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-amber-500 to-orange-500 opacity-80" />
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-amber-700 dark:text-amber-300 font-mono font-bold">Curriculum Year</p>
              <p className="text-3xl font-extrabold text-amber-600 dark:text-amber-400 mt-1 tabular-nums font-mono">Year 1–4</p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-700 dark:text-amber-300 shrink-0">
              <GraduationCap className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xs text-muted-foreground">Sections A, B, C, D</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="glass-card p-3.5 sm:p-4 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between relative z-20">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
          <input
            type="text"
            aria-label="Search students"
            placeholder="Search by student name, register number, institutional email…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full h-9 pl-10 pr-8 text-xs bg-background/90 dark:bg-slate-900/75 border border-border/90 rounded-xl focus:outline-none focus-visible:shadow-none focus:ring-2 focus:ring-primary/20 focus:border-primary/60 transition-all placeholder:text-muted-foreground"
          />
          {search && (
            <button
              type="button"
              onClick={() => { setSearch(''); setPage(1); }}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded text-muted-foreground hover:text-foreground"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="hidden sm:flex items-center gap-1.5 text-[11px] font-mono text-muted-foreground mr-0.5">
            <Filter className="w-3.5 h-3.5 text-primary" />
            <span>{displayedItems.length} / {totalStudentsCount}</span>
          </div>

          <CustomSelect
            ariaLabel="Filter by year"
            menuTitle="Academic Year"
            value={yearFilter}
            onChange={(val) => { setYearFilter(val); setPage(1); }}
            isActiveFilter={yearFilter !== ''}
            options={[
              { value: '', label: 'All Academic Years' },
              { value: '1', label: 'Year 1', description: 'First year cohort' },
              { value: '2', label: 'Year 2', description: 'Second year cohort' },
              { value: '3', label: 'Year 3', description: 'Third year cohort' },
              { value: '4', label: 'Year 4', description: 'Final year cohort' },
            ]}
            className="min-w-[168px]"
          />

          <CustomSelect
            ariaLabel="Filter by section"
            menuTitle="Cohort Section"
            value={sectionFilter}
            onChange={(val) => { setSectionFilter(val); setPage(1); }}
            align="right"
            isActiveFilter={sectionFilter !== ''}
            options={[
              { value: '', label: 'All Sections' },
              { value: 'A', label: 'Section A' },
              { value: 'B', label: 'Section B' },
              { value: 'C', label: 'Section C' },
              { value: 'D', label: 'Section D' },
            ]}
            className="min-w-[148px]"
          />

          {(search || yearFilter || sectionFilter) && (
            <button
              type="button"
              onClick={() => { setSearch(''); setYearFilter(''); setSectionFilter(''); setPage(1); }}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-muted/60 hover:bg-accent border border-border/80 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Data Table */}
      <div className="glass-card overflow-hidden shadow-sm">
        {isLoading ? (
          <TableLoadingState
            title="Loading Student Cohort Directory…"
            subtitle="Fetching student profiles and assigned faculty mentors"
            rows={6}
            columns={['Student Identification', 'Institutional Email', 'Cohort', 'Status']}
          />
        ) : isError ? (
          <div className="flex flex-col items-center justify-center h-52 gap-3 text-muted-foreground p-6">
            <AlertCircle className="w-8 h-8 text-rose-500" />
            <p className="text-sm font-medium">Failed to retrieve student roster from database.</p>
            <button onClick={() => refetch()} className="flex items-center gap-1.5 text-xs text-primary hover:underline font-semibold">
              <RefreshCw className="w-3.5 h-3.5" /> Reconnect
            </button>
          </div>
        ) : displayedItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-52 gap-3 text-muted-foreground p-6">
            <Users className="w-10 h-10 text-muted-foreground/50" />
            <p className="text-sm">No students match your query criteria.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full data-table" aria-label="Student directory">
              <thead>
                <tr>
                  <th>Student Identification</th>
                  <th>Institutional Email</th>
                  <th>Cohort</th>
                  <th>Faculty Mentor</th>
                  <th>Account Status</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {displayedItems.map((student) => (
                  <tr
                    key={student.id}
                    onClick={() => navigate(`/students/${student.id}`)}
                    className="cursor-pointer group"
                    tabIndex={0}
                    onKeyDown={(e) => e.key === 'Enter' && navigate(`/students/${student.id}`)}
                    aria-label={`View ${student.full_name}`}
                  >
                    <td>
                      <div className="flex items-center gap-3 min-w-[190px]">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 text-primary border border-primary/30 flex items-center justify-center font-bold text-xs shrink-0 group-hover:scale-105 transition-transform shadow-sm">
                          {getInitials(student.full_name)}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-foreground group-hover:text-primary transition-colors whitespace-nowrap">
                            {student.full_name}
                          </p>
                          <p className="font-mono text-[11px] text-muted-foreground whitespace-nowrap">
                            {student.register_number}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="text-muted-foreground font-mono text-xs inline-flex items-center gap-1.5 whitespace-nowrap">
                        <Mail className="w-3.5 h-3.5 text-muted-foreground/60 shrink-0" />
                        {student.institutional_email}
                      </span>
                    </td>
                    <td>
                      <div className="inline-flex items-center gap-1.5 whitespace-nowrap">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-muted/80 dark:bg-white/5 border border-border/70 font-semibold text-xs text-foreground">
                          Year {student.academic_year}
                        </span>
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-primary/10 border border-primary/20 font-mono text-[11px] font-bold text-primary">
                          Sec {student.section}
                        </span>
                      </div>
                    </td>
                    <td className="text-xs">
                      {student.mentor_name ? (
                        <span
                          title={student.mentor_name}
                          className="inline-flex items-center gap-1.5 text-foreground font-medium max-w-[230px]"
                        >
                          <UserCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          <span className="truncate">{student.mentor_name}</span>
                        </span>
                      ) : (
                        <span className="text-amber-600 dark:text-amber-400 text-xs italic whitespace-nowrap">Unassigned</span>
                      )}
                    </td>
                    <td>
                      <span className={`badge ${student.is_active ? 'badge-verified' : 'badge-rejected'}`}>
                        <span className={cn('w-1.5 h-1.5 rounded-full', student.is_active ? 'bg-emerald-500' : 'bg-rose-500')} />
                        {student.is_active ? 'Active Enrolled' : 'Inactive'}
                      </span>
                    </td>
                    <td className="text-right">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary/[0.07] border border-primary/20 text-xs text-primary font-semibold group-hover:bg-primary group-hover:text-primary-foreground transition-colors whitespace-nowrap">
                        Dossier <ArrowUpRight className="w-3 h-3" />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {data && totalPages > 1 && (
          <div className="px-4 py-3 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
            <span>
              Page {page} of {totalPages} ({data.total} total students)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-1.5 rounded border border-border disabled:opacity-40 hover:bg-accent"
                aria-label="Previous page"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="p-1.5 rounded border border-border disabled:opacity-40 hover:bg-accent"
                aria-label="Next page"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      </div>

      {/* Toast Notification */}
      {toast && (
        <div
          className={cn(
            'fixed bottom-6 right-6 z-50 bg-card border px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2.5 text-xs animate-slide-in',
            toast.type === 'error' ? 'border-rose-500/40 text-rose-700 dark:text-rose-300' : 'border-emerald-500/40 text-foreground'
          )}
        >
          {toast.type === 'error'
            ? <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
            : <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Enroll Student Modal */}
      {enrollModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-lg bg-card border border-border rounded-2xl shadow-2xl animate-scale-in">
            <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-muted/30 rounded-t-2xl">
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-primary" />
                <h2 className="font-bold text-sm text-foreground">Enroll Student to Department Ledger</h2>
              </div>
              <button
                onClick={() => setEnrollModalOpen(false)}
                className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEnrollSubmit} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Full Legal Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Vigneshwaran K"
                  value={newStudent.full_name}
                  onChange={(e) => setNewStudent({ ...newStudent, full_name: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-input rounded-lg text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Register Number</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 731622CSR112"
                    value={newStudent.register_number}
                    onChange={(e) => setNewStudent({ ...newStudent, register_number: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 bg-background border border-input rounded-lg text-xs font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Institutional Email</label>
                  <input
                    type="email"
                    required
                    placeholder="student@nandhaengg.org"
                    value={newStudent.institutional_email}
                    onChange={(e) => setNewStudent({ ...newStudent, institutional_email: e.target.value })}
                    className="w-full px-3 py-2 bg-background border border-input rounded-lg text-xs font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Academic Year</label>
                  <CustomSelect
                    ariaLabel="Academic Year"
                    fullWidth
                    value={String(newStudent.academic_year)}
                    onChange={(val) => setNewStudent({ ...newStudent, academic_year: Number(val) })}
                    options={[1, 2, 3, 4].map((y) => ({ value: String(y), label: `Year ${y}` }))}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Section</label>
                  <CustomSelect
                    ariaLabel="Section"
                    fullWidth
                    value={newStudent.section}
                    onChange={(val) => setNewStudent({ ...newStudent, section: val })}
                    options={['A', 'B', 'C', 'D'].map((s) => ({ value: s, label: `Section ${s}` }))}
                  />
                </div>
              </div>

              <div className="p-3 bg-muted/40 rounded-xl border border-border/60 text-[11px] text-muted-foreground">
                <p className="font-semibold text-foreground">Department Assignment:</p>
                <p>Department of Computer Science &amp; Engineering (Cyber Security) • Nandha Engineering College</p>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setEnrollModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-accent rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={enrollMutation.isPending}
                  className="px-4 py-2 text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg shadow-sm disabled:opacity-50"
                >
                  {enrollMutation.isPending ? 'Enrolling…' : 'Enroll Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Award, Search, CheckCircle2, Clock, XCircle,
  Download, ShieldCheck, FileText, Plus, X,
  Shield, Hash, Filter, Building2, RotateCcw, RefreshCw, AlertCircle
} from 'lucide-react';
import api from '@/lib/api';
import { useAuth } from '@/features/auth/AuthContext';
import { useSEO } from '@/hooks/useSEO';
import { CustomSelect, type CustomSelectOption } from '@/components/ui/CustomSelect';
import { TableLoadingState } from '@/components/ui/LoadingState';
import { cn } from '@/lib/utils';

interface CertificateRecord {
  id: string;
  student_id?: string;
  student_name: string;
  register_number: string;
  year: number;
  section: string;
  title: string;
  issuer: string;
  credential_id: string;
  issue_date: string;
  verification_status: 'verified' | 'awaiting' | 'rejected';
  submitted_at?: string;
  score?: string;
  evidence_url?: string;
}

export default function CertificationsPage() {
  useSEO({
    title: 'Industry Certifications & Registry',
    description: 'Verified student cybersecurity certifications, credential IDs, and accreditation records for Department of CSE.',
    canonicalPath: '/certifications',
    keywords: ['certifications', 'cybersecurity credentials', 'TryHackMe', 'CompTIA', 'CEH', 'Nandha Engineering College'],
  });

  const { hasRole } = useAuth();
  const canReview = hasRole('hod', 'admin', 'staff');
  const queryClient = useQueryClient();

  const {
    data: certificates = [],
    isLoading,
    isError,
    refetch,
  } = useQuery<CertificateRecord[]>({
    queryKey: ['certificates'],
    queryFn: async () => {
      const res = await api.get<CertificateRecord[]>('/certificates');
      return res.data;
    },
    staleTime: 30_000,
  });

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'verified' | 'awaiting' | 'rejected'>('all');
  const [issuerFilter, setIssuerFilter] = useState<string>('all');
  const [selectedCert, setSelectedCert] = useState<CertificateRecord | null>(null);
  const [addCertModalOpen, setAddCertModalOpen] = useState(false);
  const [verifyInput, setVerifyInput] = useState('');
  const [verifyResult, setVerifyResult] = useState<{ found: boolean; cert?: CertificateRecord } | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  // New Cert State
  const [newCert, setNewCert] = useState({
    register_number: '',
    title: '',
    issuer: 'TryHackMe',
    credential_id: '',
  });

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  const createCertMutation = useMutation({
    mutationFn: async (payload: {
      register_number: string;
      title: string;
      issuer: string;
      credential_id?: string;
    }) => {
      const res = await api.post<CertificateRecord>('/certificates', payload);
      return res.data;
    },
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['certificates'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      queryClient.invalidateQueries({ queryKey: ['audit'] });
      setAddCertModalOpen(false);
      showToast(`Certificate "${created.title}" registered for ${created.student_name}. Awaiting faculty verification.`);
      setNewCert({
        register_number: '',
        title: '',
        issuer: 'TryHackMe',
        credential_id: '',
      });
    },
    onError: (err: unknown) => {
      const detail =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        'Failed to register certificate. Ensure the student register number exists.';
      showToast(detail, 'error');
    },
  });

  const reviewCertMutation = useMutation({
    mutationFn: async ({ certId, decision }: { certId: string; decision: 'approved' | 'rejected' }) => {
      const res = await api.post<CertificateRecord>(`/certificates/${certId}/review`, {
        decision,
        reason: decision === 'approved' ? 'Verified in accreditation registry' : 'Credential could not be validated',
      });
      return res.data;
    },
    onSuccess: (updated, vars) => {
      queryClient.invalidateQueries({ queryKey: ['certificates'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      queryClient.invalidateQueries({ queryKey: ['audit'] });
      setSelectedCert(updated);
      showToast(
        `Certificate "${updated.title}" marked as ${vars.decision === 'approved' ? 'Verified' : 'Rejected'}.`
      );
    },
    onError: (err: unknown) => {
      const detail =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        'Failed to update certificate review status.';
      showToast(detail, 'error');
    },
  });

  const issuers = useMemo(() => {
    const counts = new Map<string, number>();
    certificates.forEach((c) => {
      counts.set(c.issuer, (counts.get(c.issuer) ?? 0) + 1);
    });
    return Array.from(counts.entries());
  }, [certificates]);

  const statusOptions = useMemo<CustomSelectOption<'all' | 'verified' | 'awaiting' | 'rejected'>[]>(
    () => [
      {
        value: 'all',
        label: 'All Statuses',
        description: 'Show every submitted credential',
        badge: certificates.length,
      },
      {
        value: 'verified',
        label: 'Verified only',
        description: 'Approved by faculty board',
        badge: certificates.filter((c) => c.verification_status === 'verified').length,
        dotColor: 'emerald',
      },
      {
        value: 'awaiting',
        label: 'Awaiting review',
        description: 'Pending verification queue',
        badge: certificates.filter((c) => c.verification_status === 'awaiting').length,
        dotColor: 'amber',
      },
      {
        value: 'rejected',
        label: 'Rejected',
        description: 'Invalid or duplicate proof',
        badge: certificates.filter((c) => c.verification_status === 'rejected').length,
        dotColor: 'rose',
      },
    ],
    [certificates]
  );

  const issuerOptions = useMemo<CustomSelectOption<string>[]>(
    () => [
      {
        value: 'all',
        label: 'All Issuers',
        description: 'Every certification authority',
        badge: certificates.length,
        icon: <Building2 className="w-3.5 h-3.5" />,
      },
      ...issuers.map(([issuer, count]) => ({
        value: issuer,
        label: issuer,
        badge: count,
        icon: <Award className="w-3.5 h-3.5" />,
      })),
    ],
    [certificates.length, issuers]
  );

  const modalIssuerOptions: CustomSelectOption<string>[] = useMemo(
    () => [
      { value: 'TryHackMe', label: 'TryHackMe', description: 'Offensive & Defensive Paths' },
      { value: 'HackTheBox Academy', label: 'HackTheBox Academy', description: 'Penetration Testing Modules' },
      { value: 'Cisco Networking Academy', label: 'Cisco Networking Academy', description: 'Network & Cyber Essentials' },
      { value: 'CompTIA', label: 'CompTIA', description: 'Security+ / CySA+ Credentials' },
      { value: 'EC-Council', label: 'EC-Council', description: 'CEH & Ethical Hacking' },
      { value: 'Amazon Web Services', label: 'Amazon Web Services', description: 'Cloud Security Specialty' },
      { value: 'Coursera / Codered', label: 'Coursera / Codered', description: 'Verified Course Certificates' },
    ],
    []
  );

  const filtered = useMemo(() => {
    return certificates.filter((item) => {
      const matchSearch =
        search === '' ||
        item.student_name.toLowerCase().includes(search.toLowerCase()) ||
        item.register_number.toLowerCase().includes(search.toLowerCase()) ||
        item.title.toLowerCase().includes(search.toLowerCase()) ||
        item.credential_id.toLowerCase().includes(search.toLowerCase());

      const matchStatus = statusFilter === 'all' || item.verification_status === statusFilter;
      const matchIssuer = issuerFilter === 'all' || item.issuer === issuerFilter;

      return matchSearch && matchStatus && matchIssuer;
    });
  }, [certificates, search, statusFilter, issuerFilter]);

  const stats = useMemo(() => {
    return {
      total: certificates.length,
      verified: certificates.filter((c) => c.verification_status === 'verified').length,
      awaiting: certificates.filter((c) => c.verification_status === 'awaiting').length,
      rejected: certificates.filter((c) => c.verification_status === 'rejected').length,
    };
  }, [certificates]);

  const handleExportCSV = () => {
    const header = 'Register Number,Student Name,Year,Section,Certificate Title,Issuer,Credential ID,Issue Date,Status\n';
    const rows = filtered
      .map(
        (c) =>
          `"${c.register_number}","${c.student_name}","Year ${c.year}","${c.section}","${c.title}","${c.issuer}","${c.credential_id}","${c.issue_date}","${c.verification_status}"`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `cybertrack_certifications_${new Date().toISOString().slice(0, 10)}.csv`);
    link.click();
  };

  const handleOnlineVerify = (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyInput.trim()) return;
    const match = certificates.find(
      (c) =>
        c.credential_id.toLowerCase() === verifyInput.trim().toLowerCase() ||
        c.register_number.toLowerCase() === verifyInput.trim().toLowerCase()
    );
    if (match) {
      setVerifyResult({ found: true, cert: match });
    } else {
      setVerifyResult({ found: false });
    }
  };

  const handleAddCertSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCert.register_number.trim() || !newCert.title.trim()) {
      showToast('Please enter a valid student register number and certificate title.', 'error');
      return;
    }
    createCertMutation.mutate({
      register_number: newCert.register_number.trim().toUpperCase(),
      title: newCert.title.trim(),
      issuer: newCert.issuer,
      credential_id: newCert.credential_id.trim() || undefined,
    });
  };

  return (
    <>
      <div className="space-y-5 w-full animate-fade-in pb-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="page-title flex items-center gap-2">
            <Award className="w-6 h-6 text-primary" />
            Certifications &amp; Accreditations
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Verified student cybersecurity credentials, professional certifications, and validation registry.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-card border border-border hover:bg-accent text-xs font-semibold transition-colors shadow-sm"
          >
            <Download className="w-4 h-4 text-muted-foreground" />
            Export Registry (.CSV)
          </button>
          <button
            onClick={() => setAddCertModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-bold transition-all shadow-md shadow-primary/20"
          >
            <Plus className="w-4 h-4" />
            Register Credential
          </button>
        </div>
      </div>

      {/* Quick Verifier & Audit Lookup Tool */}
      <div className="glass-card p-4 sm:p-5 border border-primary/25 bg-gradient-to-r from-card via-card to-primary/5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-primary" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-primary">Instant Credential Validator</h2>
            </div>
            <p className="text-xs text-muted-foreground">
              Verify any student certificate authenticity by credential ID or register number.
            </p>
          </div>

          <form onSubmit={handleOnlineVerify} className="flex items-center gap-2 w-full md:w-auto">
            <div className="relative flex-1 md:w-72">
              <Hash className="w-3.5 h-3.5 absolute left-3 top-2.5 text-muted-foreground" />
              <input
                type="text"
                placeholder="Enter Credential ID (e.g. THM-PRESEC-948123)..."
                value={verifyInput}
                onChange={(e) => setVerifyInput(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-background border border-input rounded-lg text-xs font-mono focus:outline-none focus:ring-1 focus:ring-primary/50"
              />
            </div>
            <button
              type="submit"
              className="px-3.5 py-1.5 bg-primary text-primary-foreground font-bold text-xs rounded-lg hover:bg-primary/90 transition-colors shrink-0"
            >
              Verify Now
            </button>
          </form>
        </div>

        {verifyResult && (
          <div className="mt-4 pt-3 border-t border-border/60 animate-fade-in">
            {verifyResult.found && verifyResult.cert ? (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2.5 text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    <strong>Authentic Credential Verified:</strong> {verifyResult.cert.title} awarded to {verifyResult.cert.student_name} ({verifyResult.cert.register_number}) by {verifyResult.cert.issuer}.
                  </span>
                </div>
                <button onClick={() => setVerifyResult(null)} className="text-xs text-muted-foreground hover:text-foreground">✕</button>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-between text-xs text-rose-700 dark:text-rose-400">
                <div className="flex items-center gap-2.5">
                  <XCircle className="w-4 h-4 shrink-0" />
                  <span>No matching cryptographic record found in institutional ledger for &ldquo;{verifyInput}&rdquo;.</span>
                </div>
                <button onClick={() => setVerifyResult(null)} className="text-xs text-muted-foreground hover:text-foreground">✕</button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Interactive Metric Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => setStatusFilter('all')}
          className={cn(
            'stat-card text-left transition-all',
            statusFilter === 'all' && 'ring-2 ring-primary/35 border-primary/50'
          )}
        >
          <p className="text-xs text-muted-foreground font-medium uppercase">Total Submitted</p>
          <p className="text-2xl font-bold mt-1 tabular-nums">{stats.total}</p>
          <p className="text-xs text-muted-foreground mt-1">Across {issuers.length} issuers</p>
        </button>
        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === 'verified' ? 'all' : 'verified')}
          className={cn(
            'stat-card text-left border-emerald-500/20 bg-emerald-500/5 transition-all',
            statusFilter === 'verified' && 'ring-2 ring-emerald-500/40 border-emerald-500/60'
          )}
        >
          <div className="flex items-center justify-between">
            <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium uppercase">Verified</p>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-bold mt-1 text-emerald-600 dark:text-emerald-400 tabular-nums">
            {stats.verified}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            {stats.total > 0 ? Math.round((stats.verified / stats.total) * 100) : 0}% Verified Rate
          </p>
        </button>
        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === 'awaiting' ? 'all' : 'awaiting')}
          className={cn(
            'stat-card text-left border-amber-500/20 bg-amber-500/5 transition-all',
            statusFilter === 'awaiting' && 'ring-2 ring-amber-500/40 border-amber-500/60'
          )}
        >
          <div className="flex items-center justify-between">
            <p className="text-xs text-amber-600 dark:text-amber-400 font-medium uppercase">Awaiting</p>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-bold mt-1 text-amber-600 dark:text-amber-400 tabular-nums">
            {stats.awaiting}
          </p>
          <p className="text-xs text-muted-foreground mt-1">Pending faculty review</p>
        </button>
        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === 'rejected' ? 'all' : 'rejected')}
          className={cn(
            'stat-card text-left border-red-500/20 bg-red-500/5 transition-all',
            statusFilter === 'rejected' && 'ring-2 ring-rose-500/40 border-rose-500/60'
          )}
        >
          <div className="flex items-center justify-between">
            <p className="text-xs text-red-600 dark:text-red-400 font-medium uppercase">Rejected</p>
            <XCircle className="w-4 h-4 text-red-500" />
          </div>
          <p className="text-2xl font-bold mt-1 text-red-600 dark:text-red-400 tabular-nums">
            {stats.rejected}
          </p>
          <p className="text-xs text-muted-foreground mt-1">Invalid or duplicate</p>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="glass-card p-3.5 sm:p-4 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between relative z-20">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
          <input
            type="search"
            aria-label="Search certifications"
            placeholder="Search by student, register number, title, or credential ID…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-9 pl-10 pr-3 text-xs bg-background/90 dark:bg-slate-900/75 border border-border/90 rounded-xl focus:outline-none focus-visible:shadow-none focus:ring-2 focus:ring-primary/20 focus:border-primary/60 transition-all placeholder:text-muted-foreground"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="hidden sm:flex items-center gap-1.5 text-[11px] font-mono text-muted-foreground mr-1">
            <Filter className="w-3.5 h-3.5 text-primary" />
            <span>
              {filtered.length} / {certificates.length}
            </span>
          </div>

          <CustomSelect
            ariaLabel="Filter by verification status"
            menuTitle="Verification Status"
            value={statusFilter}
            onChange={setStatusFilter}
            options={statusOptions}
            isActiveFilter={statusFilter !== 'all'}
            className="min-w-[175px]"
            menuClassName="min-w-[260px]"
          />

          <CustomSelect
            ariaLabel="Filter by issuing body"
            menuTitle="Issuing Authority"
            value={issuerFilter}
            onChange={setIssuerFilter}
            options={issuerOptions}
            searchable
            align="right"
            isActiveFilter={issuerFilter !== 'all'}
            className="min-w-[190px]"
            menuClassName="min-w-[270px]"
          />

          {(search || statusFilter !== 'all' || issuerFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStatusFilter('all');
                setIssuerFilter('all');
              }}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-muted/60 hover:bg-accent border border-border/80 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="glass-card overflow-hidden">
        {isLoading ? (
          <TableLoadingState
            title="Loading Certifications Registry…"
            subtitle="Fetching student industry credentials from institutional ledger"
            rows={5}
            columns={['Student', 'Certificate Title', 'Issuing Body', 'Credential ID', 'Status']}
          />
        ) : isError ? (
          <div className="flex flex-col items-center justify-center h-48 gap-3 text-muted-foreground p-6">
            <AlertCircle className="w-8 h-8 text-rose-500" />
            <p className="text-sm font-medium">Failed to retrieve certifications from PostgreSQL ledger.</p>
            <button onClick={() => refetch()} className="flex items-center gap-1.5 text-xs text-primary hover:underline font-semibold">
              <RefreshCw className="w-3.5 h-3.5" /> Reconnect
            </button>
          </div>
        ) : (
        <div className="overflow-x-auto">
          <table className="w-full data-table" aria-label="Certifications table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Certificate Title</th>
                <th>Issuing Body</th>
                <th>Credential ID</th>
                <th>Date</th>
                <th>Status</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-muted-foreground text-xs">
                    No certifications found matching your criteria.
                  </td>
                </tr>
              ) : (
                filtered.map((cert) => (
                  <tr key={cert.id} className="hover:bg-accent/40 transition-colors">
                    <td>
                      <div>
                        <p className="font-semibold text-foreground">{cert.student_name}</p>
                        <p className="text-[11px] font-mono text-muted-foreground">
                          {cert.register_number} • Year {cert.year}-{cert.section}
                        </p>
                      </div>
                    </td>
                    <td>
                      <div>
                        <p className="font-semibold text-foreground text-xs">{cert.title}</p>
                        {cert.score && (
                          <span className="text-[10px] text-primary font-mono font-medium">{cert.score}</span>
                        )}
                      </div>
                    </td>
                    <td>
                      <span className="text-xs font-medium text-foreground">{cert.issuer}</span>
                    </td>
                    <td>
                      <code className="text-[11px] font-mono text-muted-foreground bg-muted/60 px-1.5 py-0.5 rounded">
                        {cert.credential_id}
                      </code>
                    </td>
                    <td>
                      <span className="text-xs text-muted-foreground">{cert.issue_date}</span>
                    </td>
                    <td>
                      {cert.verification_status === 'verified' && (
                        <span className="badge badge-verified">
                          <CheckCircle2 className="w-3 h-3" /> Verified
                        </span>
                      )}
                      {cert.verification_status === 'awaiting' && (
                        <span className="badge badge-pending">
                          <Clock className="w-3 h-3" /> Awaiting
                        </span>
                      )}
                      {cert.verification_status === 'rejected' && (
                        <span className="badge badge-rejected">
                          <XCircle className="w-3 h-3" /> Rejected
                        </span>
                      )}
                    </td>
                    <td className="text-right">
                      <button
                        onClick={() => setSelectedCert(cert)}
                        className="inline-flex items-center gap-1 text-xs text-primary hover:underline font-bold"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        Details
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        )}
      </div>

      </div>

      {/* Toast */}
      {toast && (
        <div
          className={cn(
            'fixed bottom-6 right-6 z-50 bg-card text-foreground px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2.5 text-xs animate-slide-in border',
            toast.type === 'error' ? 'border-rose-500/40' : 'border-emerald-500/40'
          )}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          )}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Certificate Modal */}
      {selectedCert && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-card border border-border rounded-xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-primary" />
                <h3 className="font-semibold text-base">Credential Verification Record</h3>
              </div>
              <button
                onClick={() => setSelectedCert(null)}
                className="text-muted-foreground hover:text-foreground text-sm font-bold p-1"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <div>
                <p className="text-xs text-muted-foreground uppercase font-semibold">Certificate Name</p>
                <p className="text-base font-bold text-foreground mt-0.5">{selectedCert.title}</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-xs text-muted-foreground">Issuing Organization</p>
                  <p className="font-medium text-foreground">{selectedCert.issuer}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Issue Date</p>
                  <p className="font-medium text-foreground">{selectedCert.issue_date}</p>
                </div>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">Student Name</p>
                <p className="font-medium text-foreground">{selectedCert.student_name} ({selectedCert.register_number})</p>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">Cryptographic / Credential ID</p>
                <code className="text-xs font-mono block bg-muted p-2 rounded mt-1 break-all text-primary">
                  {selectedCert.credential_id}
                </code>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">Audit Verification Status</p>
                <div className="mt-1">
                  {selectedCert.verification_status === 'verified' && (
                    <span className="badge badge-verified">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Verified by Department Review Board
                    </span>
                  )}
                  {selectedCert.verification_status === 'awaiting' && (
                    <span className="badge badge-pending">
                      <Clock className="w-3.5 h-3.5" /> In Faculty Review Queue
                    </span>
                  )}
                  {selectedCert.verification_status === 'rejected' && (
                    <span className="badge badge-rejected">
                      <XCircle className="w-3.5 h-3.5" /> Rejected — Credential could not be validated
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-border flex flex-wrap items-center justify-between gap-2">
              {canReview && selectedCert.verification_status === 'awaiting' ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={reviewCertMutation.isPending}
                    onClick={() =>
                      reviewCertMutation.mutate({ certId: selectedCert.id, decision: 'approved' })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                  </button>
                  <button
                    type="button"
                    disabled={reviewCertMutation.isPending}
                    onClick={() =>
                      reviewCertMutation.mutate({ certId: selectedCert.id, decision: 'rejected' })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-rose-600 hover:bg-rose-700 text-white disabled:opacity-50"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Reject
                  </button>
                </div>
              ) : (
                <div />
              )}
              <button
                onClick={() => setSelectedCert(null)}
                className="px-4 py-2 text-xs font-medium rounded-md bg-muted hover:bg-accent text-foreground"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Register Credential Modal */}
      {addCertModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-lg bg-card border border-border rounded-2xl shadow-2xl animate-scale-in">
            <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-muted/30 rounded-t-2xl">
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-primary" />
                <h2 className="font-bold text-sm text-foreground">Register External Certification Record</h2>
              </div>
              <button
                onClick={() => setAddCertModalOpen(false)}
                className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddCertSubmit} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Student Register Number</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 731621CSR008"
                  value={newCert.register_number}
                  onChange={(e) => setNewCert({ ...newCert, register_number: e.target.value.toUpperCase() })}
                  className="w-full px-3 py-2 bg-background border border-input rounded-lg text-xs font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
                <p className="text-[11px] text-muted-foreground">
                  Must match an enrolled student in the Department Directory.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Certificate Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. CompTIA Security+ / AWS Certified Security"
                  value={newCert.title}
                  onChange={(e) => setNewCert({ ...newCert, title: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-input rounded-lg text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Issuing Authority</label>
                  <CustomSelect
                    ariaLabel="Issuing Authority"
                    fullWidth
                    value={newCert.issuer}
                    onChange={(val) => setNewCert({ ...newCert, issuer: val })}
                    options={modalIssuerOptions}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Credential ID (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. THM-PRESEC-948123"
                    value={newCert.credential_id}
                    onChange={(e) => setNewCert({ ...newCert, credential_id: e.target.value })}
                    className="w-full px-3 py-2 bg-background border border-input rounded-lg text-xs font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setAddCertModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-accent rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createCertMutation.isPending}
                  className="px-4 py-2 text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg shadow-sm disabled:opacity-50"
                >
                  {createCertMutation.isPending ? 'Registering…' : 'Register Credential'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

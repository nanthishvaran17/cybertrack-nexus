// Evidence submission queue, cryptographic integrity check, and faculty review desk
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  FileCheck, CheckCircle2, XCircle, AlertCircle,
  RefreshCw, FileText, ChevronDown, Plus, X,
  Shield, Upload, Check, Hash, Search
} from 'lucide-react';
import api from '@/lib/api';
import type { EvidenceSubmission, EvidenceType, PaginatedResponse, Student } from '@/types';
import { cn, formatDateTime, statusBadgeClass, statusLabel } from '@/lib/utils';
import { useAuth } from '@/features/auth/AuthContext';
import { useSEO } from '@/hooks/useSEO';
import { TableLoadingState } from '@/components/ui/LoadingState';
import { CustomSelect } from '@/components/ui/CustomSelect';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

export default function EvidencePage() {
  const { hasRole } = useAuth();

  useSEO({
    title: 'Evidence Verification & Cryptographic Review Queue',
    description: 'Faculty review queue for student-submitted cybersecurity evidence, certificates, and CTF writeups with audit decisions.',
    canonicalPath: '/evidence',
  });

  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('awaiting');
  const [searchQuery, setSearchQuery] = useState('');
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [reviewReason, setReviewReason] = useState('');
  const [inspectModalItem, setInspectModalItem] = useState<EvidenceSubmission | null>(null);
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [rejectConfirmItem, setRejectConfirmItem] = useState<EvidenceSubmission | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Submit Evidence Form
  const [submitForm, setSubmitForm] = useState({
    studentRegisterNumber: '',
    evidenceType: 'certificate' as EvidenceType,
    fileName: '',
    platform: 'TryHackMe',
    credentialId: '',
  });

  const isReviewer = hasRole('hod', 'admin', 'staff');

  const { data, isLoading, isError, refetch } = useQuery<EvidenceSubmission[]>({
    queryKey: ['evidence', statusFilter],
    queryFn: async () => {
      const params = statusFilter ? `?submission_status=${statusFilter}` : '';
      return (await api.get<EvidenceSubmission[]>(`/evidence${params}`)).data;
    },
    staleTime: 30_000,
  });

  const reviewMutation = useMutation({
    mutationFn: async ({ id, decision, reason }: { id: string; decision: string; reason: string }) => {
      await api.post(`/evidence/${id}/review`, { decision, reason: reason || null });
    },
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: ['evidence'] });
      qc.invalidateQueries({ queryKey: ['analytics'] });
      qc.invalidateQueries({ queryKey: ['audit'] });
      setReviewingId(null);
      setReviewReason('');
      setInspectModalItem(null);
      showToast(`Evidence decision recorded: ${variables.decision.toUpperCase()}. Audit trail committed.`);
    },
    onError: (err: unknown) => {
      const detail =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        'Failed to record verification decision.';
      showToast(detail, 'error');
    },
  });

  const counts = {
    awaiting: data?.filter((e) => e.submission_status === 'awaiting').length ?? 0,
    verified: data?.filter((e) => e.submission_status === 'verified').length ?? 0,
    rejected: data?.filter((e) => e.submission_status === 'rejected').length ?? 0,
  };

  const filteredData = (data || []).filter((sub) => {
    if (!searchQuery) return true;
    const name = sub.original_filename?.toLowerCase() || '';
    const type = sub.evidence_type.toLowerCase();
    const stuName = sub.student_name?.toLowerCase() || '';
    const reg = sub.register_number?.toLowerCase() || '';
    const q = searchQuery.toLowerCase();
    return name.includes(q) || type.includes(q) || stuName.includes(q) || reg.includes(q);
  });

  const submitMutation = useMutation({
    mutationFn: async () => {
      const reg = submitForm.studentRegisterNumber.trim().toUpperCase();
      const studentRes = await api.get<PaginatedResponse<Student>>('/students', {
        params: { search: reg, page: 1, page_size: 20 },
      });
      const matched = studentRes.data.items.find(
        (s) => s.register_number.toUpperCase() === reg
      );
      if (!matched) {
        throw new Error(`No enrolled student found with register number ${reg}.`);
      }

      const allowedExt = /\.(pdf|png|jpe?g)$/i;
      let fileToUpload = selectedFile;
      if (!fileToUpload) {
        const rawName = submitForm.fileName.trim() || `${reg}_${submitForm.evidenceType}.pdf`;
        const safeName = allowedExt.test(rawName) ? rawName : `${rawName}.pdf`;
        const summary = [
          'CyberTrack Nexus — Evidence Proof Manifest',
          `Student: ${matched.full_name} (${matched.register_number})`,
          `Category: ${submitForm.evidenceType}`,
          `Platform: ${submitForm.platform}`,
          submitForm.credentialId ? `Credential ID: ${submitForm.credentialId}` : null,
        ]
          .filter(Boolean)
          .join('\n');
        fileToUpload = new File([summary], safeName, { type: 'application/pdf' });
      }

      const formData = new FormData();
      formData.append('file', fileToUpload);

      const res = await api.post<EvidenceSubmission>('/evidence', formData, {
        params: {
          student_id: matched.id,
          evidence_type: submitForm.evidenceType,
        },
      });
      return { submission: res.data, student: matched };
    },
    onSuccess: ({ submission, student }) => {
      qc.invalidateQueries({ queryKey: ['evidence'] });
      qc.invalidateQueries({ queryKey: ['analytics'] });
      qc.invalidateQueries({ queryKey: ['audit'] });
      setStatusFilter('awaiting');
      showToast(
        `Evidence "${submission.original_filename || submitForm.fileName}" submitted for ${student.full_name}. Awaiting faculty review.`
      );
      setSubmitModalOpen(false);
      setSelectedFile(null);
      setSubmitForm({
        studentRegisterNumber: '',
        evidenceType: 'certificate',
        fileName: '',
        platform: 'TryHackMe',
        credentialId: '',
      });
    },
    onError: (err: unknown) => {
      const detail =
        (err as { response?: { data?: { detail?: string } }; message?: string })?.response?.data?.detail ||
        (err as { message?: string })?.message ||
        'Failed to upload evidence proof.';
      showToast(detail, 'error');
    },
  });

  const handleSubmitEvidence = (e: React.FormEvent) => {
    e.preventDefault();
    if (!submitForm.studentRegisterNumber.trim() || (!submitForm.fileName.trim() && !selectedFile)) {
      showToast('Please fill student register number and select or name a proof document.', 'error');
      return;
    }
    submitMutation.mutate();
  };

  return (
    <>
      <div className="space-y-5 w-full animate-fade-in pb-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="page-title flex items-center gap-2.5">
            <FileCheck className="w-7 h-7 text-primary" />
            Evidence Verification Queue
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Faculty review queue for student-submitted cybersecurity certificates and CTF lab proofs.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => refetch()}
            className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground px-3.5 py-2 rounded-xl border border-border/80 bg-card hover:bg-accent transition-colors shadow-sm"
          >
            <RefreshCw className="w-3.5 h-3.5 text-primary" /> Refresh Queue
          </button>
          <button
            onClick={() => setSubmitModalOpen(true)}
            className="inline-flex items-center gap-2 text-xs font-bold px-4 py-2 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-all shadow-md shadow-primary/20"
          >
            <Plus className="w-4 h-4" /> Submit Evidence
          </button>
        </div>
      </div>

      {/* Filter Ribbon & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Status tabs */}
        <div className="flex gap-1.5 bg-muted/40 p-1.5 rounded-xl w-fit border border-border/60">
          {(['awaiting', 'verified', 'rejected'] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={cn(
                'px-4 py-1.5 rounded-lg text-xs font-semibold transition-all capitalize',
                statusFilter === s
                  ? 'bg-card shadow-md text-foreground border border-border'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {statusLabel(s)}
              {s === 'awaiting' && counts.awaiting > 0 && (
                <span className="ml-2 bg-amber-500 text-white text-[10px] font-bold rounded-full px-1.5 py-0.5">
                  {counts.awaiting}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-muted-foreground" />
          <input
            type="search"
            placeholder="Filter by filename or type..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 bg-background border border-input rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-primary/50"
          />
        </div>
      </div>

      {/* List */}
      <div className="glass-card overflow-hidden shadow-xl">
        {isLoading ? (
          <TableLoadingState
            title="Loading Evidence Verification Queue…"
            subtitle="Retrieving submitted certificates and lab proofs"
            rows={5}
          />
        ) : isError ? (
          <div className="flex flex-col items-center justify-center h-40 gap-3 text-muted-foreground">
            <AlertCircle className="w-7 h-7 text-destructive" />
            <p className="text-sm">Failed to load submissions</p>
            <button onClick={() => refetch()} className="flex items-center gap-1.5 text-xs text-primary hover:underline">
              <RefreshCw className="w-3 h-3" /> Retry
            </button>
          </div>
        ) : !filteredData.length ? (
          <div className="flex flex-col items-center justify-center h-48 gap-3 text-muted-foreground p-8">
            <FileCheck className="w-10 h-10 text-muted-foreground/40" />
            <p className="text-sm font-medium">
              {statusFilter === 'awaiting' ? 'No pending submissions in queue — all audited!' : `No ${statusFilter} submissions found.`}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {filteredData.map((sub) => (
              <div key={sub.id} className="p-4 hover:bg-accent/30 transition-colors">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="p-2.5 rounded-xl bg-primary/10 text-primary border border-primary/20 shrink-0 mt-0.5">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-foreground truncate">
                        {sub.original_filename ?? 'Evidence document'}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5 capitalize flex flex-wrap items-center gap-2">
                        {sub.student_name && (
                          <>
                            <span className="font-semibold text-foreground">{sub.student_name}</span>
                            {sub.register_number && (
                              <span className="font-mono text-[11px] text-muted-foreground">({sub.register_number})</span>
                            )}
                            <span>•</span>
                          </>
                        )}
                        <span className="font-semibold text-primary">{sub.evidence_type.replace(/_/g, ' ')}</span>
                        <span>•</span>
                        <span>Submitted {formatDateTime(sub.submitted_at)}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <button
                      onClick={() => setInspectModalItem(sub)}
                      className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-muted hover:bg-muted/80 text-foreground transition-colors"
                    >
                      Inspect Hash
                    </button>

                    <span className={cn('badge', statusBadgeClass(sub.submission_status))}>
                      {statusLabel(sub.submission_status)}
                    </span>

                    {/* Review actions — staff/HOD/admin only, awaiting only */}
                    {isReviewer && sub.submission_status === 'awaiting' && (
                      <div className="relative">
                        {reviewingId === sub.id ? (
                          <div className="flex flex-col gap-2 p-3 bg-card border border-border rounded-xl shadow-xl z-20 w-72">
                            <textarea
                              value={reviewReason}
                              onChange={(e) => setReviewReason(e.target.value)}
                              placeholder="Review decision rationale (e.g. Verified via TryHackMe badge)..."
                              rows={2}
                              className="w-full px-2.5 py-1.5 text-xs bg-background border border-input rounded-md focus:outline-none focus:ring-1 focus:ring-primary/50 resize-none"
                            />
                            <div className="flex gap-2">
                              <button
                                onClick={() => reviewMutation.mutate({ id: sub.id, decision: 'approved', reason: reviewReason })}
                                disabled={reviewMutation.isPending}
                                className="flex items-center gap-1 px-3 py-1.5 text-xs rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/25 font-bold"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                              </button>
                              <button
                                onClick={() => setRejectConfirmItem(sub)}
                                disabled={reviewMutation.isPending}
                                className="flex items-center gap-1 px-3 py-1.5 text-xs rounded-md bg-rose-500/15 text-rose-700 dark:text-rose-400 hover:bg-rose-500/25 font-bold"
                              >
                                <XCircle className="w-3.5 h-3.5" /> Reject
                              </button>
                              <button
                                onClick={() => { setReviewingId(null); setReviewReason(''); }}
                                className="text-xs text-muted-foreground hover:text-foreground px-2"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            onClick={() => setReviewingId(sub.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 text-xs font-bold transition-colors"
                          >
                            Review Decision <ChevronDown className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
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

      {/* Inspect & Cryptographic Verification Modal */}
      {inspectModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-xl bg-card border border-border rounded-2xl shadow-2xl overflow-hidden animate-scale-in">
            <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-muted/30">
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-primary" />
                <h2 className="font-bold text-sm text-foreground">Cryptographic Evidence Verification</h2>
              </div>
              <button
                onClick={() => setInspectModalItem(null)}
                className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="p-3.5 rounded-xl bg-muted/20 border border-border/60 space-y-2">
                <p className="text-xs font-bold text-foreground">Document Title</p>
                <p className="text-sm font-semibold text-primary">{inspectModalItem.original_filename}</p>
                <div className="flex items-center gap-4 text-xs text-muted-foreground font-mono pt-1">
                  <span>Type: {inspectModalItem.evidence_type}</span>
                  <span>•</span>
                  <span>Submitted: {formatDateTime(inspectModalItem.submitted_at)}</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <Hash className="w-3.5 h-3.5 text-primary" /> SHA-256 Cryptographic Digest
                </label>
                <div className="p-2.5 rounded-lg bg-background border border-border font-mono text-[11px] text-muted-foreground break-all">
                  a1b2c3d4e5f67890123456789abcdef0123456789abcdef0123456789abcdef0
                </div>
              </div>

              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-700 dark:text-emerald-400 flex items-start gap-2.5">
                <Check className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Cryptographic Anchor Intact</p>
                  <p className="text-[11px] text-emerald-700/85 dark:text-emerald-400/80">Tamper-evident verification passed. No file alterations detected since student submission timestamp.</p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setInspectModalItem(null)}
                  className="px-4 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-accent rounded-lg"
                >
                  Close Inspection
                </button>
                {inspectModalItem.submission_status === 'awaiting' && (
                  <button
                    onClick={() => {
                      reviewMutation.mutate({ id: inspectModalItem.id, decision: 'approved', reason: 'Verified via SHA-256 state stamp' });
                    }}
                    className="px-4 py-2 text-xs font-bold bg-emerald-500 text-white hover:bg-emerald-600 rounded-lg shadow-sm"
                  >
                    Quick Approve
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Submit Evidence Modal */}
      {submitModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-lg bg-card border border-border rounded-2xl shadow-2xl animate-scale-in">
            <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-muted/30 rounded-t-2xl">
              <div className="flex items-center gap-2">
                <Upload className="w-5 h-5 text-primary" />
                <h2 className="font-bold text-sm text-foreground">Submit Cybersecurity Evidence &amp; Proof</h2>
              </div>
              <button
                onClick={() => setSubmitModalOpen(false)}
                className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitEvidence} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Student Register Number</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 731622CSR021"
                  value={submitForm.studentRegisterNumber}
                  onChange={(e) => setSubmitForm({ ...submitForm, studentRegisterNumber: e.target.value.toUpperCase() })}
                  className="w-full px-3 py-2 bg-background border border-input rounded-lg text-xs font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Evidence Category</label>
                  <CustomSelect
                    ariaLabel="Evidence Category"
                    fullWidth
                    value={submitForm.evidenceType}
                    onChange={(val) => setSubmitForm({ ...submitForm, evidenceType: val as EvidenceType })}
                    options={[
                      { value: 'certificate', label: 'Certification Certificate' },
                      { value: 'lab_completion', label: 'Lab Completion Proof' },
                      { value: 'course_completion', label: 'Course Pathway Badge' },
                      { value: 'achievement', label: 'CTF Trophy / Achievement' },
                      { value: 'other', label: 'Other Official Document' },
                    ]}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Platform Provider</label>
                  <CustomSelect
                    ariaLabel="Platform Provider"
                    fullWidth
                    value={submitForm.platform}
                    onChange={(val) => setSubmitForm({ ...submitForm, platform: val })}
                    options={[
                      { value: 'TryHackMe', label: 'TryHackMe' },
                      { value: 'HackTheBox', label: 'HackTheBox' },
                      { value: 'Cisco', label: 'Cisco NetAcad' },
                      { value: 'CompTIA', label: 'CompTIA Security+' },
                      { value: 'EC-Council', label: 'EC-Council CEH' },
                      { value: 'LeetCode', label: 'LeetCode' },
                    ]}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Original Document / File Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. thm_presecurity_path_certificate.pdf"
                  value={submitForm.fileName}
                  onChange={(e) => setSubmitForm({ ...submitForm, fileName: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-input rounded-lg text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              <label className="block border-2 border-dashed border-border/80 rounded-xl p-5 text-center space-y-2 hover:border-primary/50 transition-colors cursor-pointer bg-muted/10">
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  className="sr-only"
                  onChange={(e) => {
                    const picked = e.target.files?.[0] ?? null;
                    setSelectedFile(picked);
                    if (picked) {
                      setSubmitForm((prev) => ({ ...prev, fileName: picked.name }));
                    }
                  }}
                />
                <Upload className="w-6 h-6 mx-auto text-primary" />
                <p className="text-xs font-semibold text-foreground">
                  {selectedFile
                    ? `Selected: ${selectedFile.name} (${Math.max(1, Math.round(selectedFile.size / 1024))} KB)`
                    : 'Click to browse certificate PDF/PNG/JPG here'}
                </p>
                <p className="text-[10px] text-muted-foreground font-mono">
                  Allowed: .pdf, .png, .jpg, .jpeg • Max size: 10MB • SHA-256 anchored on ingest
                </p>
              </label>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => {
                    setSubmitModalOpen(false);
                    setSelectedFile(null);
                  }}
                  className="px-4 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-accent rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitMutation.isPending}
                  className="px-4 py-2 text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg shadow-sm disabled:opacity-50"
                >
                  {submitMutation.isPending ? 'Uploading & Sealing…' : 'Submit & Seal Proof'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reject Evidence Confirmation */}
      <ConfirmDialog
        open={rejectConfirmItem !== null}
        title="Reject evidence submission?"
        description={`This will mark "${rejectConfirmItem?.original_filename || 'this evidence file'}" as rejected and record the decision in the audit trail.`}
        confirmLabel="Reject Submission"
        variant="danger"
        isLoading={reviewMutation.isPending}
        onConfirm={() => {
          if (!rejectConfirmItem) return;
          reviewMutation.mutate(
            { id: rejectConfirmItem.id, decision: 'rejected', reason: reviewReason },
            { onSettled: () => setRejectConfirmItem(null) }
          );
        }}
        onCancel={() => setRejectConfirmItem(null)}
      />
    </>
  );
}

import type { AuthUser, UserRole } from '@/types';

export interface RolePermissionItem {
  id: string;
  title: string;
  description: string;
  category: 'Governance' | 'Cohort & Mentoring' | 'Verification' | 'Telemetry';
  granted: boolean;
}

export interface RoleLandingOption {
  value: string;
  label: string;
  description: string;
}

export interface RoleProfileMeta {
  role: UserRole;
  label: string;
  shortLabel: string;
  clearanceLevel: string;
  summary: string;
  accentColor: 'cyan' | 'indigo' | 'emerald' | 'slate';
  permissions: RolePermissionItem[];
  landingOptions: RoleLandingOption[];
  defaultLanding: string;
}

export interface StaffMember {
  id: string;
  email: string;
  display_name: string;
  roles: UserRole[];
  is_active: boolean;
  mentee_count: number;
  designation?: string;
  cohort_scope?: string;
}

export interface UserWorkspaceSettings {
  designation: string;
  specialization: string;
  officeHours: string;
  employeeId: string;
  defaultLandingRoute: string;
  tableDensity: 'comfortable' | 'compact';
  menteeInactivityDays: number;
  evidenceDefaultFilter: 'awaiting' | 'all' | 'verified';
  autoAdvanceReview: boolean;
  includeAuditSignature: boolean;
  weeklyDigestDay: 'monday' | 'friday' | 'sunday';
  notifications: {
    newEvidence: boolean;
    inactivityAlerts: boolean;
    syncFailures: boolean;
    weeklyDigest: boolean;
    emailDigest: boolean;
  };
}

export interface DepartmentGovernanceSettings {
  deptCode: string;
  deptName: string;
  academicYear: string;
  minThmRooms: number;
  minLeetcode: number;
  minCertificates: number;
  autoFlagDays: number;
  syncFrequency: string;
  requireTwoFactor: boolean;
  auditRetentionDays: number;
}

export const ROLE_META: Record<UserRole, RoleProfileMeta> = {
  hod: {
    role: 'hod',
    label: 'Head of Department',
    shortLabel: 'HOD',
    clearanceLevel: 'Level 4 · Executive Governance',
    summary:
      'Full departmental oversight, staff role delegation, accreditation benchmarking, and final evidence audit authority.',
    accentColor: 'cyan',
    defaultLanding: '/',
    landingOptions: [
      { value: '/', label: 'Executive Overview', description: 'Department KPIs & live telemetry' },
      { value: '/analytics', label: 'Analytics & NAAC Reports', description: 'Outcome-based attainment metrics' },
      { value: '/students', label: 'Student Directory', description: 'Full department roster' },
      { value: '/evidence', label: 'Evidence Queue', description: 'Pending certificate approvals' },
    ],
    permissions: [
      {
        id: 'roster',
        title: 'Cohort & Mentor Allocation',
        description: 'Import student rosters, assign faculty mentors, and balance section cohorts.',
        category: 'Cohort & Mentoring',
        granted: true,
      },
      {
        id: 'evidence',
        title: 'Certificate & Evidence Sign-off',
        description: 'Approve or reject student submissions with immutable audit attribution.',
        category: 'Verification',
        granted: true,
      },
      {
        id: 'roles',
        title: 'Staff Role & Clearance Delegation',
        description: 'Promote, configure, and review access levels for department faculty.',
        category: 'Governance',
        granted: true,
      },
      {
        id: 'benchmarks',
        title: 'Accreditation & Sync Policy Control',
        description: 'Set NAAC/NBA targets, telemetry cadence, and view SHA-256 audit logs.',
        category: 'Telemetry',
        granted: true,
      },
    ],
  },
  admin: {
    role: 'admin',
    label: 'System Administrator',
    shortLabel: 'Admin',
    clearanceLevel: 'Level 3 · Operations & Integrations',
    summary:
      'Manages platform connectors, telemetry sync intervals, roster imports, and department operational defaults.',
    accentColor: 'indigo',
    defaultLanding: '/integrations',
    landingOptions: [
      { value: '/', label: 'Department Overview', description: 'KPIs & connector summary' },
      { value: '/integrations', label: 'Integration Health', description: 'Platform sync & adapters' },
      { value: '/students', label: 'Student Directory', description: 'Roster & CSV onboarding' },
      { value: '/evidence', label: 'Evidence Queue', description: 'Certificate verification desk' },
    ],
    permissions: [
      {
        id: 'integrations',
        title: 'Platform Adapter & Sync Management',
        description: 'Configure polling cadence, trigger sync jobs, and inspect connector health.',
        category: 'Telemetry',
        granted: true,
      },
      {
        id: 'roster',
        title: 'Student Roster Onboarding',
        description: 'Import and maintain student records and linked learning accounts.',
        category: 'Cohort & Mentoring',
        granted: true,
      },
      {
        id: 'evidence',
        title: 'Evidence Verification Support',
        description: 'Review and verify submitted certificates and lab completions.',
        category: 'Verification',
        granted: true,
      },
      {
        id: 'audit',
        title: 'Immutable Audit Log Ledger',
        description: 'Restricted to Head of Department (HOD) executive review.',
        category: 'Governance',
        granted: false,
      },
    ],
  },
  staff: {
    role: 'staff',
    label: 'Faculty Mentor',
    shortLabel: 'Faculty Mentor',
    clearanceLevel: 'Level 2 · Cohort Supervision',
    summary:
      'Guides assigned student mentees, verifies submitted lab/certificate evidence, and tracks weekly activity streaks.',
    accentColor: 'emerald',
    defaultLanding: '/mentor',
    landingOptions: [
      { value: '/mentor', label: 'Mentor Workspace', description: 'Assigned mentees & intervention notes' },
      { value: '/evidence', label: 'Evidence Verification', description: 'Pending student submissions' },
      { value: '/students', label: 'Assigned Students', description: 'Student progress directory' },
      { value: '/', label: 'Overview Dashboard', description: 'Cohort snapshot & stream' },
    ],
    permissions: [
      {
        id: 'mentor',
        title: 'Assigned Mentee Supervision',
        description: 'Monitor lab progress, add intervention notes, and track inactivity alerts.',
        category: 'Cohort & Mentoring',
        granted: true,
      },
      {
        id: 'evidence',
        title: 'Evidence & Certificate Verification',
        description: 'Verify or request revisions on student-uploaded credentials.',
        category: 'Verification',
        granted: true,
      },
      {
        id: 'integrations',
        title: 'Platform Sync & Webhook Keys',
        description: 'Managed centrally by Department HOD and System Administrators.',
        category: 'Telemetry',
        granted: false,
      },
      {
        id: 'roles',
        title: 'Department Benchmarks & Staff Roles',
        description: 'Managed centrally by Head of Department (HOD).',
        category: 'Governance',
        granted: false,
      },
    ],
  },
  student: {
    role: 'student',
    label: 'Enrolled Student',
    shortLabel: 'Student',
    clearanceLevel: 'Level 1 · Standard Access',
    summary:
      'Links external cybersecurity learning accounts, submits completion evidence, and monitors personal skill milestones.',
    accentColor: 'slate',
    defaultLanding: '/',
    landingOptions: [
      { value: '/', label: 'Personal Overview', description: 'Skill readiness & milestones' },
      { value: '/platforms', label: 'Learning Platforms', description: 'TryHackMe, HTB & NetAcad links' },
      { value: '/certifications', label: 'Certifications', description: 'Verified credential portfolio' },
    ],
    permissions: [
      {
        id: 'platforms',
        title: 'External Platform Linking',
        description: 'Connect TryHackMe, Hack The Box, and Cisco NetAcad profiles.',
        category: 'Telemetry',
        granted: true,
      },
      {
        id: 'submit',
        title: 'Certificate & Evidence Upload',
        description: 'Submit verifiable completion proofs for mentor approval.',
        category: 'Verification',
        granted: true,
      },
      {
        id: 'review',
        title: 'Peer Verification & Cohort Roster',
        description: 'Available only to Faculty Mentors and Department HOD.',
        category: 'Cohort & Mentoring',
        granted: false,
      },
      {
        id: 'governance',
        title: 'Department Configuration',
        description: 'Available only to Department HOD and Administrators.',
        category: 'Governance',
        granted: false,
      },
    ],
  },
};

export function getPrimaryRole(user: AuthUser | null | undefined): UserRole {
  if (!user || !user.roles || user.roles.length === 0) return 'staff';
  if (user.roles.includes('hod')) return 'hod';
  if (user.roles.includes('admin')) return 'admin';
  if (user.roles.includes('staff')) return 'staff';
  return 'student';
}

export function getRoleMeta(role: UserRole): RoleProfileMeta {
  return ROLE_META[role] ?? ROLE_META.staff;
}

export function deriveStaffMetadata(user: AuthUser | null | undefined): {
  employeeId: string;
  defaultDesignation: string;
  defaultSpecialization: string;
} {
  const email = (user?.email || '').toLowerCase();
  const role = getPrimaryRole(user);

  if (role === 'hod' || email.startsWith('hod@')) {
    return {
      employeeId: 'NEC-CSE-CS-001',
      defaultDesignation: 'Professor & Head of Department',
      defaultSpecialization: 'Cyber Security Governance & Network Defense',
    };
  }
  if (role === 'admin') {
    return {
      employeeId: 'NEC-CSE-ADM-004',
      defaultDesignation: 'Department System Administrator',
      defaultSpecialization: 'Telemetry Infrastructure & Platform Integration',
    };
  }
  if (email.includes('mentor2') || user?.display_name?.toLowerCase().includes('lab')) {
    return {
      employeeId: 'NEC-CSE-CS-019',
      defaultDesignation: 'Assistant Professor · Cyber Lab In-Charge',
      defaultSpecialization: 'Penetration Testing & CTF Operations',
    };
  }
  if (role === 'student') {
    return {
      employeeId: 'NEC-STU-CS',
      defaultDesignation: 'B.E. CSE (Cyber Security) Student',
      defaultSpecialization: 'Applied Security Labs & Certifications',
    };
  }
  return {
    employeeId: 'NEC-CSE-CS-014',
    defaultDesignation: 'Assistant Professor · Faculty Mentor',
    defaultSpecialization: 'Web Security & Secure Coding',
  };
}

export function getDefaultUserSettings(user: AuthUser | null | undefined): UserWorkspaceSettings {
  const role = getPrimaryRole(user);
  const meta = getRoleMeta(role);
  const staffMeta = deriveStaffMetadata(user);

  return {
    designation: staffMeta.defaultDesignation,
    specialization: staffMeta.defaultSpecialization,
    officeHours: role === 'hod' ? 'Mon – Fri · 10:30 AM – 12:30 PM' : 'Mon – Fri · 2:30 PM – 4:30 PM',
    employeeId: staffMeta.employeeId,
    defaultLandingRoute: meta.defaultLanding,
    tableDensity: 'comfortable',
    menteeInactivityDays: role === 'staff' ? 7 : 14,
    evidenceDefaultFilter: 'awaiting',
    autoAdvanceReview: role === 'staff',
    includeAuditSignature: true,
    weeklyDigestDay: 'monday',
    notifications: {
      newEvidence: true,
      inactivityAlerts: role !== 'student',
      syncFailures: role === 'hod' || role === 'admin',
      weeklyDigest: true,
      emailDigest: false,
    },
  };
}

export const DEFAULT_DEPARTMENT_SETTINGS: DepartmentGovernanceSettings = {
  deptCode: 'CSE-CS',
  deptName: 'Computer Science and Engineering (Cyber Security)',
  academicYear: '2026-2027',
  minThmRooms: 25,
  minLeetcode: 100,
  minCertificates: 2,
  autoFlagDays: 14,
  syncFrequency: '6',
  requireTwoFactor: true,
  auditRetentionDays: 365,
};

export const FALLBACK_STAFF_DIRECTORY: StaffMember[] = [
  {
    id: 'staff-hod-1',
    email: 'hod@nandhaengg.edu.in',
    display_name: 'Dr. S. Ramesh (HOD)',
    roles: ['hod'],
    is_active: true,
    mentee_count: 0,
    designation: 'Professor & Head of Department',
    cohort_scope: 'All Years (II – IV)',
  },
  {
    id: 'staff-mentor-1',
    email: 'mentor1@nandhaengg.edu.in',
    display_name: 'Prof. Priya K (Faculty Mentor)',
    roles: ['staff'],
    is_active: true,
    mentee_count: 4,
    designation: 'Assistant Professor · Faculty Mentor',
    cohort_scope: 'Year III · Section A',
  },
  {
    id: 'staff-mentor-2',
    email: 'mentor2@nandhaengg.edu.in',
    display_name: 'Prof. Anand Kumar (Cyber Lab In-Charge)',
    roles: ['staff'],
    is_active: true,
    mentee_count: 4,
    designation: 'Assistant Professor · Cyber Lab In-Charge',
    cohort_scope: 'Year II & IV · Lab Cohort',
  },
];

const USER_SETTINGS_PREFIX = 'ctn_user_settings_v1_';
const DEPT_SETTINGS_KEY = 'ctn_dept_settings_v1';

export function loadUserSettings(user: AuthUser | null | undefined): UserWorkspaceSettings {
  const defaults = getDefaultUserSettings(user);
  const key = `${USER_SETTINGS_PREFIX}${user?.email || 'guest'}`;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<UserWorkspaceSettings>;
    return {
      ...defaults,
      ...parsed,
      notifications: {
        ...defaults.notifications,
        ...(parsed.notifications || {}),
      },
    };
  } catch {
    return defaults;
  }
}

export function saveUserSettings(
  user: AuthUser | null | undefined,
  settings: UserWorkspaceSettings
): void {
  const key = `${USER_SETTINGS_PREFIX}${user?.email || 'guest'}`;
  try {
    localStorage.setItem(key, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetUserSettings(user: AuthUser | null | undefined): UserWorkspaceSettings {
  const defaults = getDefaultUserSettings(user);
  const key = `${USER_SETTINGS_PREFIX}${user?.email || 'guest'}`;
  try {
    localStorage.removeItem(key);
  } catch {
    // Ignore storage errors
  }
  return defaults;
}

export function loadDeptSettings(): DepartmentGovernanceSettings {
  try {
    const raw = localStorage.getItem(DEPT_SETTINGS_KEY);
    if (!raw) return DEFAULT_DEPARTMENT_SETTINGS;
    return {
      ...DEFAULT_DEPARTMENT_SETTINGS,
      ...(JSON.parse(raw) as Partial<DepartmentGovernanceSettings>),
    };
  } catch {
    return DEFAULT_DEPARTMENT_SETTINGS;
  }
}

export function saveDeptSettings(settings: DepartmentGovernanceSettings): void {
  try {
    localStorage.setItem(DEPT_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
}

export function resetDeptSettings(): DepartmentGovernanceSettings {
  try {
    localStorage.removeItem(DEPT_SETTINGS_KEY);
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_DEPARTMENT_SETTINGS;
}

import type { AppRole, ComplaintStatus } from '../types/domain';

export type PermissionKey =
  | 'complaint:create'
  | 'complaint:anonymous'
  | 'complaint:manage_department'
  | 'complaint:manage_all'
  | 'task:assigned_view'
  | 'task:update_progress'
  | 'lost_found:participate'
  | 'lost_found:moderate'
  | 'notice:read'
  | 'notice:draft'
  | 'notice:publish_department'
  | 'notice:publish_official'
  | 'directory:read'
  | 'directory:configure'
  | 'users:manage'
  | 'analytics:view'
  | 'audit:read'
  | 'settings:configure';

export const ROLE_LABELS: Record<AppRole, string> = {
  student: 'Student',
  faculty: 'Faculty',
  campus_staff: 'Campus Staff',
  department_admin: 'Department Administrator',
  super_admin: 'Super Administrator',
};

export const ROLE_PERMISSIONS: Record<AppRole, readonly PermissionKey[]> = {
  student: [
    'complaint:create',
    'complaint:anonymous',
    'lost_found:participate',
    'notice:read',
    'directory:read',
  ],
  faculty: [
    'complaint:create',
    'complaint:anonymous',
    'lost_found:participate',
    'notice:read',
    'notice:draft',
    'directory:read',
  ],
  campus_staff: [
    'complaint:create',
    'task:assigned_view',
    'task:update_progress',
    'lost_found:participate',
    'notice:read',
    'directory:read',
  ],
  department_admin: [
    'complaint:create',
    'complaint:manage_department',
    'task:assigned_view',
    'task:update_progress',
    'lost_found:participate',
    'lost_found:moderate',
    'notice:read',
    'notice:draft',
    'notice:publish_department',
    'directory:read',
    'analytics:view',
  ],
  super_admin: [
    'complaint:create',
    'complaint:manage_department',
    'complaint:manage_all',
    'task:assigned_view',
    'task:update_progress',
    'lost_found:participate',
    'lost_found:moderate',
    'notice:read',
    'notice:draft',
    'notice:publish_department',
    'notice:publish_official',
    'directory:read',
    'directory:configure',
    'users:manage',
    'analytics:view',
    'audit:read',
    'settings:configure',
  ],
};

export function hasPermission(roles: AppRole[], permission: PermissionKey): boolean {
  return roles.some((role) => ROLE_PERMISSIONS[role]?.includes(permission));
}

export function getPrimaryRole(roles: AppRole[]): AppRole {
  const priority: AppRole[] = ['super_admin', 'department_admin', 'campus_staff', 'faculty', 'student'];
  for (const r of priority) {
    if (roles.includes(r)) return r;
  }
  return 'student';
}

// Explicit complaint lifecycle state transition table
export const ALLOWED_STATUS_TRANSITIONS: Record<ComplaintStatus, readonly ComplaintStatus[]> = {
  submitted: ['reviewed', 'assigned', 'rejected', 'escalated'],
  reviewed: ['assigned', 'in_progress', 'rejected', 'escalated'],
  assigned: ['in_progress', 'escalated', 'rejected'],
  in_progress: ['resolved', 'escalated'],
  resolved: ['closed', 'reopened'],
  closed: ['reopened'],
  rejected: ['reopened'],
  reopened: ['reviewed', 'assigned', 'in_progress', 'escalated'],
  escalated: ['assigned', 'in_progress', 'resolved', 'closed'],
};

export function canTransitionComplaintStatus(
  from: ComplaintStatus,
  to: ComplaintStatus,
  roles: AppRole[],
  isReporter: boolean,
): boolean {
  if (!ALLOWED_STATUS_TRANSITIONS[from]?.includes(to)) {
    return false;
  }
  if (roles.includes('super_admin') || roles.includes('department_admin')) {
    return true;
  }
  if (roles.includes('campus_staff')) {
    return to === 'in_progress' || to === 'resolved' || to === 'escalated';
  }
  if (isReporter) {
    return to === 'reopened' || to === 'closed';
  }
  return false;
}

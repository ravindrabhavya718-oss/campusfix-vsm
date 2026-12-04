import { describe, expect, it } from 'vitest';
import { canTransitionComplaintStatus, getPrimaryRole, hasPermission } from '../lib/rbac';

describe('RBAC permissions and complaint lifecycle', () => {
  it('enforces least-privilege permissions per role', () => {
    expect(hasPermission(['student'], 'complaint:create')).toBe(true);
    expect(hasPermission(['student'], 'complaint:anonymous')).toBe(true);
    expect(hasPermission(['student'], 'users:manage')).toBe(false);
    expect(hasPermission(['student'], 'notice:publish_official')).toBe(false);

    expect(hasPermission(['faculty'], 'notice:draft')).toBe(true);
    expect(hasPermission(['faculty'], 'notice:publish_official')).toBe(false);

    expect(hasPermission(['campus_staff'], 'task:update_progress')).toBe(true);
    expect(hasPermission(['campus_staff'], 'complaint:manage_department')).toBe(false);

    expect(hasPermission(['department_admin'], 'complaint:manage_department')).toBe(true);
    expect(hasPermission(['department_admin'], 'lost_found:moderate')).toBe(true);
    expect(hasPermission(['department_admin'], 'audit:read')).toBe(false);

    expect(hasPermission(['super_admin'], 'settings:configure')).toBe(true);
    expect(hasPermission(['super_admin'], 'users:manage')).toBe(true);
    expect(hasPermission(['super_admin'], 'audit:read')).toBe(true);
  });

  it('resolves highest-precedence primary role', () => {
    expect(getPrimaryRole(['student', 'department_admin'])).toBe('department_admin');
    expect(getPrimaryRole(['faculty', 'super_admin'])).toBe('super_admin');
    expect(getPrimaryRole([])).toBe('student');
  });

  it('enforces allowed status transitions by role', () => {
    // Staff can move assigned -> in_progress -> resolved, but cannot reject or close
    expect(canTransitionComplaintStatus('assigned', 'in_progress', ['campus_staff'], false)).toBe(true);
    expect(canTransitionComplaintStatus('in_progress', 'resolved', ['campus_staff'], false)).toBe(true);
    expect(canTransitionComplaintStatus('submitted', 'rejected', ['campus_staff'], false)).toBe(false);

    // Reporters can reopen or close resolved issues, but cannot mark resolved themselves
    expect(canTransitionComplaintStatus('resolved', 'reopened', ['student'], true)).toBe(true);
    expect(canTransitionComplaintStatus('resolved', 'closed', ['student'], true)).toBe(true);
    expect(canTransitionComplaintStatus('in_progress', 'resolved', ['student'], true)).toBe(false);

    // Department admins can review, assign, reject, and escalate
    expect(canTransitionComplaintStatus('submitted', 'reviewed', ['department_admin'], false)).toBe(true);
    expect(canTransitionComplaintStatus('submitted', 'rejected', ['department_admin'], false)).toBe(true);
  });
});

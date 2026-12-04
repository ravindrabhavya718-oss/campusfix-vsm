import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Building2, FileSpreadsheet, FolderCog, Settings, Shield, Users } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { getSupabaseClient, invokeEdgeFunction } from '../../lib/supabase';
import { validateUserImportCsv, type ParsedCsvRow } from '../../lib/csv';
import { sanitizePlainText } from '../../lib/sanitize';
import { formatDateTime } from '../../lib/format';
import { normalizeError } from '../../lib/errors';
import type {
  AppRole,
  AuditLog,
  CampusLocation,
  ComplaintCategory,
  Department,
  InstitutionSettings,
  LocationType,
  UserProfile,
} from '../../types/domain';
import { ResponsiveTable, type TableColumn } from '../../components/ui/ResponsiveTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { FormField } from '../../components/ui/FormField';
import { useToast } from '../../components/ui/ToastRegion';

type AdminTab = 'users' | 'csv_import' | 'departments' | 'categories' | 'locations' | 'audit' | 'settings';

export function SuperAdminPage() {
  const { settings, refreshProfile } = useAuth();
  const { notify } = useToast();

  const [tab, setTab] = useState<AdminTab>('users');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [categories, setCategories] = useState<ComplaintCategory[]>([]);
  const [locations, setLocations] = useState<CampusLocation[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  // User role assignment state
  const [selectedUserId, setSelectedUserId] = useState('');
  const [assignRole, setAssignRole] = useState<AppRole>('student');
  const [assignDeptId, setAssignDeptId] = useState('');

  // CSV bulk import state
  const [importType, setImportType] = useState<'students' | 'faculty_staff'>('students');
  const [csvText, setCsvText] = useState('');
  const [csvPreview, setCsvPreview] = useState<{ valid: ParsedCsvRow[]; errors: Array<{ line: number; message: string }> } | null>(null);
  const [importing, setImporting] = useState(false);

  // Department form
  const [deptCode, setDeptCode] = useState('');
  const [deptName, setDeptName] = useState('');
  const [deptEmail, setDeptEmail] = useState('');

  // Category form
  const [catName, setCatName] = useState('');
  const [catSla, setCatSla] = useState('48');

  // Location form
  const [locName, setLocName] = useState('');
  const [locBuilding, setLocBuilding] = useState('');
  const [locBlock, setLocBlock] = useState('');
  const [locType, setLocType] = useState<LocationType>('building');

  // Settings form
  const [instName, setInstName] = useState(settings?.institution_name ?? 'VSM College, Ravulapalem');
  const [allowAnon, setAllowAnon] = useState(settings?.allow_anonymous_reporting ?? true);
  const [reopenDays, setReopenDays] = useState(String(settings?.reopen_window_days ?? 7));

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const supabase = getSupabaseClient();
      const [uRes, dRes, cRes, lRes, aRes] = await Promise.all([
        supabase.from('profiles').select('*').order('created_at', { ascending: false }).limit(200),
        supabase.from('departments').select('*').order('name'),
        supabase.from('complaint_categories').select('*').order('sort_order'),
        supabase.from('campus_locations').select('*').order('name'),
        supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(150),
      ]);
      if (uRes.data) setUsers(uRes.data as UserProfile[]);
      if (dRes.data) setDepartments(dRes.data as Department[]);
      if (cRes.data) setCategories(cRes.data as ComplaintCategory[]);
      if (lRes.data) setLocations(lRes.data as CampusLocation[]);
      if (aRes.data) setAuditLogs(aRes.data as AuditLog[]);
    } catch (err) {
      notify(normalizeError(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleSetAccountStatus = async (userId: string, status: UserProfile['account_status']) => {
    try {
      await invokeEdgeFunction<{ ok?: boolean; error?: string }>('admin-user-actions', {
        action: 'set_account_status',
        target_user_id: userId,
        status,
      });
      await loadAll();
      notify(`Account status set to ${status}.`, 'success');
    } catch (err) {
      notify(normalizeError(err), 'error');
    }
  };

  const handleAssignRole = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedUserId) return;
    try {
      await invokeEdgeFunction<{ ok?: boolean; error?: string }>('admin-user-actions', {
        action: 'assign_role',
        target_user_id: selectedUserId,
        role: assignRole,
        department_id: assignDeptId || null,
      });
      notify('Role assigned and audited.', 'success');
    } catch (err) {
      notify(normalizeError(err), 'error');
    }
  };

  const handleValidateCsv = () => {
    const defaultRole = importType === 'students' ? 'student' : 'faculty';
    setCsvPreview(validateUserImportCsv(csvText, defaultRole));
  };

  const handleRunImport = async () => {
    if (!csvPreview || csvPreview.valid.length === 0) return;
    setImporting(true);
    try {
      const data = await invokeEdgeFunction<{
        accepted?: number;
        rejected?: number;
        error?: string;
      }>('bulk-import-users', {
        import_type: importType,
        rows: csvPreview.valid,
      });
      notify(`Imported ${data.accepted ?? 0} users (${data.rejected ?? 0} rejected).`, 'success');
      await loadAll();
    } catch (err) {
      notify(normalizeError(err), 'error');
    } finally {
      setImporting(false);
    }
  };

  const handleCreateDept = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const supabase = getSupabaseClient();
      const { error } = await supabase.from('departments').insert({
        code: sanitizePlainText(deptCode).toUpperCase(),
        name: sanitizePlainText(deptName),
        contact_email: sanitizePlainText(deptEmail) || null,
      });
      if (error) throw error;
      setDeptCode('');
      setDeptName('');
      setDeptEmail('');
      await loadAll();
      notify('Department created.', 'success');
    } catch (err) {
      notify(normalizeError(err), 'error');
    }
  };

  const handleCreateCategory = async (e: FormEvent) => {
    e.preventDefault();
    const clean = sanitizePlainText(catName);
    const slug = clean.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    try {
      const supabase = getSupabaseClient();
      const { error } = await supabase.from('complaint_categories').insert({
        slug,
        name: clean,
        sla_hours: Number(catSla) || 48,
      });
      if (error) throw error;
      setCatName('');
      await loadAll();
      notify('Category created.', 'success');
    } catch (err) {
      notify(normalizeError(err), 'error');
    }
  };

  const handleToggleCategory = async (cat: ComplaintCategory) => {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('complaint_categories')
      .update({ is_active: !cat.is_active })
      .eq('id', cat.id);
    if (!error) await loadAll();
  };

  const handleCreateLocation = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const supabase = getSupabaseClient();
      const { error } = await supabase.from('campus_locations').insert({
        name: sanitizePlainText(locName),
        building: sanitizePlainText(locBuilding) || null,
        block: sanitizePlainText(locBlock) || null,
        location_type: locType,
      });
      if (error) throw error;
      setLocName('');
      setLocBuilding('');
      setLocBlock('');
      await loadAll();
      notify('Campus location added.', 'success');
    } catch (err) {
      notify(normalizeError(err), 'error');
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    try {
      const supabase = getSupabaseClient();
      const { error } = await supabase
        .from('institution_settings')
        .update({
          institution_name: sanitizePlainText(instName),
          allow_anonymous_reporting: allowAnon,
          reopen_window_days: Number(reopenDays) || 7,
        } satisfies Partial<InstitutionSettings>)
        .eq('id', settings.id);
      if (error) throw error;
      await refreshProfile();
      notify('Platform settings saved.', 'success');
    } catch (err) {
      notify(normalizeError(err), 'error');
    }
  };

  const userColumns: TableColumn<UserProfile>[] = [
    { key: 'name', header: 'Name', isRowHeader: true, render: (u) => u.full_name },
    { key: 'email', header: 'Email', render: (u) => <span className="text-xs">{u.email}</span> },
    { key: 'id', header: 'Institutional ID', render: (u) => u.institutional_id ?? '—' },
    { key: 'status', header: 'Status', render: (u) => <StatusBadge value={u.account_status} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (u) => (
        <div className="flex flex-wrap gap-1.5">
          {u.account_status !== 'active' && (
            <button
              type="button"
              onClick={() => handleSetAccountStatus(u.id, 'active')}
              className="cf-btn cf-btn-primary text-xs px-2.5 min-h-9"
            >
              Approve
            </button>
          )}
          {u.account_status === 'active' && (
            <button
              type="button"
              onClick={() => handleSetAccountStatus(u.id, 'suspended')}
              className="cf-btn cf-btn-danger text-xs px-2.5 min-h-9"
            >
              Suspend
            </button>
          )}
        </div>
      ),
    },
  ];

  const auditColumns: TableColumn<AuditLog>[] = [
    { key: 'action', header: 'Action', isRowHeader: true, render: (a) => <span className="font-mono text-xs">{a.action}</span> },
    { key: 'entity', header: 'Entity', render: (a) => a.entity_type },
    { key: 'role', header: 'Actor Role', render: (a) => a.actor_role ?? 'system' },
    { key: 'time', header: 'Timestamp', render: (a) => <span className="text-xs">{formatDateTime(a.created_at)}</span> },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold flex items-center gap-2">
          <Shield aria-hidden="true" className="w-6 h-6 text-[var(--cf-brand)]" />
          <span>Super Administrator Console</span>
        </h1>
        <p className="text-sm text-[var(--cf-text-muted)]">
          Configure VSM College departments, campus locations, user roles, bulk CSV imports, audit logs, and platform rules.
        </p>
      </div>

      <div role="tablist" aria-label="Super Admin sections" className="flex flex-wrap gap-2">
        {(
          [
            { key: 'users', label: 'Users & Roles', icon: Users },
            { key: 'csv_import', label: 'CSV Bulk Import', icon: FileSpreadsheet },
            { key: 'departments', label: 'Departments', icon: Building2 },
            { key: 'categories', label: 'Categories', icon: FolderCog },
            { key: 'locations', label: 'Locations', icon: Building2 },
            { key: 'audit', label: 'Audit Logs', icon: Shield },
            { key: 'settings', label: 'Settings', icon: Settings },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={tab === item.key}
              onClick={() => setTab(item.key)}
              className={`cf-btn ${tab === item.key ? 'cf-btn-primary' : 'cf-btn-secondary'} text-xs`}
            >
              <Icon aria-hidden="true" className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="cf-card p-8 text-center text-sm text-[var(--cf-text-muted)]">Loading administrative data...</div>
      ) : tab === 'users' ? (
        <div className="space-y-6">
          <form onSubmit={handleAssignRole} className="cf-card p-5 grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
            <FormField label="Select User">
              {(p) => (
                <select {...p} required value={selectedUserId} onChange={(e) => setSelectedUserId(e.target.value)} className="cf-select">
                  <option value="">Choose user...</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.full_name} ({u.email})
                    </option>
                  ))}
                </select>
              )}
            </FormField>
            <FormField label="Assign Role">
              {(p) => (
                <select {...p} value={assignRole} onChange={(e) => setAssignRole(e.target.value as AppRole)} className="cf-select">
                  <option value="student">Student</option>
                  <option value="faculty">Faculty</option>
                  <option value="campus_staff">Campus Staff</option>
                  <option value="department_admin">Department Admin</option>
                  <option value="super_admin">Super Admin</option>
                </select>
              )}
            </FormField>
            <FormField label="Department (Optional)">
              {(p) => (
                <select {...p} value={assignDeptId} onChange={(e) => setAssignDeptId(e.target.value)} className="cf-select">
                  <option value="">All / None</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              )}
            </FormField>
            <button type="submit" className="cf-btn cf-btn-primary mb-4">
              Assign Role
            </button>
          </form>

          <ResponsiveTable
            caption={`Registered Users (${users.length})`}
            columns={userColumns}
            rows={users}
            getRowKey={(u) => u.id}
          />
        </div>
      ) : tab === 'csv_import' ? (
        <section className="cf-card p-6 space-y-4">
          <h2 className="text-base font-bold">Validated CSV Bulk User Import</h2>
          <p className="text-xs text-[var(--cf-text-muted)]">
            Required headers: <code>full_name,email,institutional_id,enrollment_number,department_code,role,designation_or_year</code>.
            Every row is validated before invoking the server-side invite endpoint.
          </p>
          <div className="flex gap-3">
            <select
              aria-label="Import user type"
              value={importType}
              onChange={(e) => setImportType(e.target.value as 'students' | 'faculty_staff')}
              className="cf-select max-w-xs"
            >
              <option value="students">Students CSV</option>
              <option value="faculty_staff">Faculty & Staff CSV</option>
            </select>
          </div>
          <textarea
            aria-label="CSV content"
            rows={7}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            placeholder="full_name,email,institutional_id,department_code,role"
            className="cf-textarea font-mono text-xs"
          />
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={handleValidateCsv} className="cf-btn cf-btn-secondary">
              Validate CSV Preview
            </button>
            <button
              type="button"
              onClick={handleRunImport}
              disabled={!csvPreview || csvPreview.valid.length === 0 || importing}
              className="cf-btn cf-btn-primary"
            >
              {importing ? 'Importing...' : `Import ${csvPreview?.valid.length ?? 0} Validated Rows`}
            </button>
          </div>
          {csvPreview && (
            <div className="p-4 rounded-xl bg-[var(--cf-surface-muted)] text-xs space-y-1">
              <p className="font-bold">
                Valid rows: {csvPreview.valid.length} • Validation errors: {csvPreview.errors.length}
              </p>
              {csvPreview.errors.slice(0, 10).map((err) => (
                <p key={err.line} className="text-[var(--cf-danger)]">
                  Line {err.line}: {err.message}
                </p>
              ))}
            </div>
          )}
        </section>
      ) : tab === 'departments' ? (
        <div className="space-y-6">
          <form onSubmit={handleCreateDept} className="cf-card p-5 grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
            <FormField label="Code" required>
              {(p) => <input {...p} required value={deptCode} onChange={(e) => setDeptCode(e.target.value)} className="cf-input" placeholder="e.g., CSE" />}
            </FormField>
            <FormField label="Department Name" required>
              {(p) => <input {...p} required value={deptName} onChange={(e) => setDeptName(e.target.value)} className="cf-input" />}
            </FormField>
            <FormField label="Contact Email">
              {(p) => <input {...p} type="email" value={deptEmail} onChange={(e) => setDeptEmail(e.target.value)} className="cf-input" />}
            </FormField>
            <button type="submit" className="cf-btn cf-btn-primary mb-4">
              Add Department
            </button>
          </form>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {departments.map((d) => (
              <div key={d.id} className="cf-card p-4">
                <span className="font-mono text-xs font-bold text-[var(--cf-brand)]">{d.code}</span>
                <h3 className="font-bold">{d.name}</h3>
                <p className="text-xs text-[var(--cf-text-muted)]">{d.contact_email ?? 'No email set'}</p>
              </div>
            ))}
          </div>
        </div>
      ) : tab === 'categories' ? (
        <div className="space-y-6">
          <form onSubmit={handleCreateCategory} className="cf-card p-5 grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
            <FormField label="Category Name" required>
              {(p) => <input {...p} required value={catName} onChange={(e) => setCatName(e.target.value)} className="cf-input" />}
            </FormField>
            <FormField label="SLA Hours" required>
              {(p) => <input {...p} type="number" min={1} max={720} required value={catSla} onChange={(e) => setCatSla(e.target.value)} className="cf-input" />}
            </FormField>
            <button type="submit" className="cf-btn cf-btn-primary mb-4">
              Add Category
            </button>
          </form>
          <div className="space-y-2">
            {categories.map((cat) => (
              <div key={cat.id} className="cf-card p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="font-bold text-sm">{cat.name}</p>
                  <p className="text-xs text-[var(--cf-text-muted)]">SLA: {cat.sla_hours}h</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleCategory(cat)}
                  className={`cf-btn text-xs ${cat.is_active ? 'cf-btn-secondary' : 'cf-btn-primary'}`}
                >
                  {cat.is_active ? 'Disable' : 'Enable'}
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : tab === 'locations' ? (
        <div className="space-y-6">
          <form onSubmit={handleCreateLocation} className="cf-card p-5 grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
            <FormField label="Location Name" required>
              {(p) => <input {...p} required value={locName} onChange={(e) => setLocName(e.target.value)} className="cf-input" />}
            </FormField>
            <FormField label="Building">
              {(p) => <input {...p} value={locBuilding} onChange={(e) => setLocBuilding(e.target.value)} className="cf-input" />}
            </FormField>
            <FormField label="Block">
              {(p) => <input {...p} value={locBlock} onChange={(e) => setLocBlock(e.target.value)} className="cf-input" />}
            </FormField>
            <FormField label="Type">
              {(p) => (
                <select {...p} value={locType} onChange={(e) => setLocType(e.target.value as LocationType)} className="cf-select">
                  <option value="building">Building</option>
                  <option value="block">Block</option>
                  <option value="classroom">Classroom</option>
                  <option value="laboratory">Laboratory</option>
                  <option value="facility">Facility</option>
                  <option value="office">Office</option>
                </select>
              )}
            </FormField>
            <button type="submit" className="cf-btn cf-btn-primary mb-4">
              Add Location
            </button>
          </form>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {locations.map((l) => (
              <div key={l.id} className="cf-card p-4">
                <span className="text-[11px] uppercase font-bold text-[var(--cf-brand)]">{l.location_type}</span>
                <p className="font-bold text-sm">{l.name}</p>
                <p className="text-xs text-[var(--cf-text-muted)]">{[l.building, l.block].filter(Boolean).join(' • ') || '—'}</p>
              </div>
            ))}
          </div>
        </div>
      ) : tab === 'audit' ? (
        <ResponsiveTable
          caption={`Immutable Audit Logs (${auditLogs.length})`}
          columns={auditColumns}
          rows={auditLogs}
          getRowKey={(a) => a.id}
        />
      ) : (
        <form onSubmit={handleSaveSettings} className="cf-card p-6 max-w-xl space-y-4">
          <h2 className="text-base font-bold">Institution Configuration</h2>
          <FormField label="Institution Display Name" required>
            {(p) => <input {...p} required value={instName} onChange={(e) => setInstName(e.target.value)} className="cf-input" />}
          </FormField>
          <FormField label="Issue Reopen Window (Days)" required>
            {(p) => (
              <input
                {...p}
                type="number"
                min={1}
                max={90}
                required
                value={reopenDays}
                onChange={(e) => setReopenDays(e.target.value)}
                className="cf-input"
              />
            )}
          </FormField>
          <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
            <input type="checkbox" checked={allowAnon} onChange={(e) => setAllowAnon(e.target.checked)} />
            <span>Allow privacy-protected anonymous reporting</span>
          </label>
          <button type="submit" className="cf-btn cf-btn-primary">
            Save Platform Settings
          </button>
        </form>
      )}
    </div>
  );
}

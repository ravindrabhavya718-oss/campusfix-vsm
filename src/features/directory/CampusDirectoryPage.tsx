import { useCallback, useEffect, useState } from 'react';
import { Building2, MapPin, Search } from 'lucide-react';
import { getSupabaseClient } from '../../lib/supabase';
import { normalizeError } from '../../lib/errors';
import type { CampusLocation, Department } from '../../types/domain';
import { EmptyState } from '../../components/ui/EmptyState';
import { useToast } from '../../components/ui/ToastRegion';

export function CampusDirectoryPage() {
  const { notify } = useToast();
  const [locations, setLocations] = useState<CampusLocation[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const loadDirectory = useCallback(async () => {
    setLoading(true);
    try {
      const supabase = getSupabaseClient();
      const [locRes, deptRes] = await Promise.all([
        supabase.from('campus_locations').select('*').eq('is_active', true).order('name'),
        supabase.from('departments').select('*').eq('is_active', true).order('name'),
      ]);
      if (locRes.error) throw locRes.error;
      setLocations((locRes.data ?? []) as CampusLocation[]);
      setDepartments((deptRes.data ?? []) as Department[]);
    } catch (err) {
      notify(normalizeError(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadDirectory();
  }, [loadDirectory]);

  const filteredLocations = locations.filter((l) => {
    if (typeFilter !== 'all' && l.location_type !== typeFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      return (
        l.name.toLowerCase().includes(q) ||
        (l.building ?? '').toLowerCase().includes(q) ||
        (l.block ?? '').toLowerCase().includes(q) ||
        (l.room_number ?? '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const verifiedMapLocations = filteredLocations.filter(
    (l) => l.is_verified && l.latitude != null && l.longitude != null,
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold">Campus Directory & Facilities</h1>
        <p className="text-sm text-[var(--cf-text-muted)]">
          Verified departments, blocks, classrooms, laboratories, and support facilities managed by administrators.
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="text-base font-bold">Configured Departments ({departments.length})</h2>
        {departments.length === 0 ? (
          <p className="text-sm text-[var(--cf-text-muted)] cf-card p-4">
            No departments configured yet. Super Administrators can add VSM College departments in the Admin Console.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {departments.map((d) => (
              <div key={d.id} className="cf-card p-4 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-[var(--cf-brand)]">{d.code}</span>
                </div>
                <h3 className="font-bold text-sm">{d.name}</h3>
                {d.description && <p className="text-xs text-[var(--cf-text-muted)]">{d.description}</p>}
                {d.contact_email && <p className="text-xs text-[var(--cf-text-muted)]">{d.contact_email}</p>}
              </div>
            ))}
          </div>
        )}
      </section>

      <search className="cf-card p-4">
        <form onSubmit={(e) => e.preventDefault()} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2 relative">
            <label htmlFor="dir-search" className="visually-hidden">
              Search locations
            </label>
            <Search
              aria-hidden="true"
              className="w-4 h-4 absolute inset-inline-start-3.5 top-1/2 -translate-y-1/2 text-[var(--cf-text-muted)]"
            />
            <input
              id="dir-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search building, block, lab, or room..."
              className="cf-input pl-10"
            />
          </div>
          <div>
            <label htmlFor="dir-type" className="visually-hidden">
              Location type
            </label>
            <select
              id="dir-type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="cf-select"
            >
              <option value="all">All Facility Types</option>
              <option value="building">Building</option>
              <option value="block">Block</option>
              <option value="classroom">Classroom</option>
              <option value="laboratory">Laboratory</option>
              <option value="facility">Facility</option>
              <option value="office">Office</option>
              <option value="hostel">Hostel</option>
              <option value="canteen">Canteen</option>
              <option value="sports">Sports</option>
            </select>
          </div>
        </form>
      </search>

      {verifiedMapLocations.length > 0 && (
        <section className="cf-card p-4 space-y-2">
          <h2 className="text-sm font-bold flex items-center gap-2">
            <MapPin aria-hidden="true" className="w-4 h-4 text-[var(--cf-brand)]" />
            Verified Campus Coordinate Pins ({verifiedMapLocations.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
            {verifiedMapLocations.map((loc) => (
              <a
                key={loc.id}
                href={`https://www.openstreetmap.org/?mlat=${loc.latitude}&mlon=${loc.longitude}#map=18/${loc.latitude}/${loc.longitude}`}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2.5 rounded-lg bg-[var(--cf-surface-muted)] hover:underline flex items-center justify-between"
              >
                <span className="font-semibold">{loc.name}</span>
                <span className="font-mono text-[var(--cf-text-muted)]">
                  {loc.latitude}, {loc.longitude}
                </span>
              </a>
            ))}
          </div>
        </section>
      )}

      {loading ? (
        <div className="cf-card p-8 text-center text-sm text-[var(--cf-text-muted)]">Loading campus directory...</div>
      ) : filteredLocations.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No campus locations configured"
          description="Administrators can add verified buildings, blocks, classrooms, and labs from the Super Admin Console."
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredLocations.map((loc) => (
            <article key={loc.id} className="cf-card p-4 space-y-1.5">
              <span className="text-[11px] uppercase font-bold tracking-wider text-[var(--cf-brand)]">
                {loc.location_type.replace('_', ' ')}
              </span>
              <h3 className="text-base font-bold">{loc.name}</h3>
              <p className="text-xs text-[var(--cf-text-muted)]">
                {[loc.building, loc.block, loc.floor ? `Floor ${loc.floor}` : null, loc.room_number ? `Room ${loc.room_number}` : null]
                  .filter(Boolean)
                  .join(' • ') || 'Details not specified'}
              </p>
              {loc.description && <p className="text-xs text-[var(--cf-text-muted)] pt-1">{loc.description}</p>}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

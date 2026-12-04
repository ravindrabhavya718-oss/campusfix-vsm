import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Bus, Info, Plus, Route } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { getSupabaseClient } from '../../lib/supabase';
import { sanitizePlainText } from '../../lib/sanitize';
import { normalizeError } from '../../lib/errors';
import type { TransportRoute, TransportStop } from '../../types/domain';
import { EmptyState } from '../../components/ui/EmptyState';
import { ModalDialog } from '../../components/ui/ModalDialog';
import { FormField } from '../../components/ui/FormField';
import { useToast } from '../../components/ui/ToastRegion';

export function TransportPage() {
  const { roles, settings } = useAuth();
  const { notify } = useToast();

  const [routes, setRoutes] = useState<TransportRoute[]>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);

  const [routeCode, setRouteCode] = useState('');
  const [routeName, setRouteName] = useState('');
  const [vehicleReg, setVehicleReg] = useState('');
  const [driverName, setDriverName] = useState('');
  const [scheduleNotes, setScheduleNotes] = useState('');
  const [stopsText, setStopsText] = useState('');
  const [saving, setSaving] = useState(false);

  const isSuperAdmin = roles.includes('super_admin');

  const loadRoutes = useCallback(async () => {
    setLoading(true);
    try {
      const supabase = getSupabaseClient();
      const [routeRes, stopRes] = await Promise.all([
        supabase.from('transport_routes').select('*').order('route_code'),
        supabase.from('transport_stops').select('*').order('stop_order'),
      ]);
      if (routeRes.error) throw routeRes.error;
      const stopMap = new Map<string, TransportStop[]>();
      for (const s of (stopRes.data ?? []) as TransportStop[]) {
        const list = stopMap.get(s.route_id) ?? [];
        list.push(s);
        stopMap.set(s.route_id, list);
      }
      setRoutes(
        ((routeRes.data ?? []) as TransportRoute[]).map((r) => ({
          ...r,
          stops: stopMap.get(r.id) ?? [],
        })),
      );
    } catch (err) {
      notify(normalizeError(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadRoutes();
  }, [loadRoutes]);

  const handleCreateRoute = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const supabase = getSupabaseClient();
      const { data: created, error } = await supabase
        .from('transport_routes')
        .insert({
          route_code: sanitizePlainText(routeCode).toUpperCase(),
          route_name: sanitizePlainText(routeName),
          vehicle_registration: sanitizePlainText(vehicleReg) || null,
          driver_name: sanitizePlainText(driverName) || null,
          schedule_notes: sanitizePlainText(scheduleNotes) || null,
        })
        .select()
        .single<TransportRoute>();
      if (error || !created) throw error ?? new Error('Failed to create route.');

      const lines = stopsText
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length > 0) {
        await supabase.from('transport_stops').insert(
          lines.map((line, idx) => {
            const [stopName, pickup, drop] = line.split('|').map((s) => s.trim());
            return {
              route_id: created.id,
              stop_order: idx + 1,
              stop_name: stopName || `Stop ${idx + 1}`,
              scheduled_pickup_time: pickup || null,
              scheduled_drop_time: drop || null,
            };
          }),
        );
      }

      setAddOpen(false);
      setRouteCode('');
      setRouteName('');
      setVehicleReg('');
      setDriverName('');
      setScheduleNotes('');
      setStopsText('');
      await loadRoutes();
      notify('Transport route configured.', 'success');
    } catch (err) {
      notify(normalizeError(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">Campus Transport & Bus Routes</h1>
          <p className="text-sm text-[var(--cf-text-muted)]">
            Verified bus routes, stops, and schedule notes managed by institution transport administrators.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/complaints/new" className="cf-btn cf-btn-secondary no-underline">
            Report Transport Issue
          </Link>
          {isSuperAdmin && (
            <button type="button" onClick={() => setAddOpen(true)} className="cf-btn cf-btn-primary">
              <Plus aria-hidden="true" className="w-4 h-4" />
              <span>Configure Route</span>
            </button>
          )}
        </div>
      </div>

      <div className="cf-card p-4 flex items-start gap-3 bg-[var(--cf-surface-muted)]/60">
        <Info aria-hidden="true" className="w-5 h-5 text-[var(--cf-brand)] shrink-0 mt-0.5" />
        <div className="text-xs text-[var(--cf-text-muted)] space-y-1">
          <p className="font-semibold text-[var(--cf-text)]">
            Live GPS Telemetry:{' '}
            {settings?.gps_provider_configured
              ? `Connected (${settings.gps_provider_name ?? 'Authorized Provider'})`
              : 'Not Configured (Future Integration)'}
          </p>
          <p>
            CampusFix displays only verified institutional transport data entered by authorized administrators and never
            fabricates vehicle numbers, bus timings, or simulated GPS locations.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="cf-card p-8 text-center text-sm text-[var(--cf-text-muted)]">Loading transport routes...</div>
      ) : routes.length === 0 ? (
        <EmptyState
          icon={Bus}
          title="No transport routes configured yet"
          description="VSM College transport administrators can configure verified bus routes, vehicle numbers, and stop schedules here."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {routes.map((route) => (
            <article key={route.id} className="cf-card p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-xs font-mono font-bold text-[var(--cf-brand)]">{route.route_code}</span>
                  <h2 className="text-lg font-bold">{route.route_name}</h2>
                </div>
                {route.vehicle_registration && (
                  <span className="px-2.5 py-1 rounded-lg bg-[var(--cf-surface-muted)] text-xs font-mono">
                    {route.vehicle_registration}
                  </span>
                )}
              </div>

              {(route.driver_name || route.schedule_notes) && (
                <div className="text-xs text-[var(--cf-text-muted)] space-y-1">
                  {route.driver_name && <p>Driver / Coordinator: {route.driver_name}</p>}
                  {route.schedule_notes && <p>{route.schedule_notes}</p>}
                </div>
              )}

              {route.stops && route.stops.length > 0 && (
                <div className="pt-2 border-t border-[var(--cf-border)]">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--cf-text-muted)] mb-2 flex items-center gap-1.5">
                    <Route aria-hidden="true" className="w-3.5 h-3.5" />
                    Stops ({route.stops.length})
                  </h3>
                  <ol className="space-y-1.5 list-none p-0 m-0 text-sm">
                    {route.stops.map((stop) => (
                      <li key={stop.id} className="flex items-center justify-between gap-2 text-xs">
                        <span>
                          <strong>{stop.stop_order}.</strong> {stop.stop_name}
                        </span>
                        <span className="text-[var(--cf-text-muted)] font-mono">
                          {stop.scheduled_pickup_time || '—'}
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      <ModalDialog open={addOpen} onClose={() => setAddOpen(false)} title="Configure Transport Route">
        <form onSubmit={handleCreateRoute}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Route Code" required>
              {(p) => (
                <input
                  {...p}
                  type="text"
                  required
                  value={routeCode}
                  onChange={(e) => setRouteCode(e.target.value)}
                  className="cf-input"
                  placeholder="e.g., R-01"
                />
              )}
            </FormField>
            <FormField label="Route Name" required>
              {(p) => (
                <input
                  {...p}
                  type="text"
                  required
                  value={routeName}
                  onChange={(e) => setRouteName(e.target.value)}
                  className="cf-input"
                />
              )}
            </FormField>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Vehicle Registration">
              {(p) => (
                <input {...p} type="text" value={vehicleReg} onChange={(e) => setVehicleReg(e.target.value)} className="cf-input" />
              )}
            </FormField>
            <FormField label="Driver / Staff Name">
              {(p) => (
                <input {...p} type="text" value={driverName} onChange={(e) => setDriverName(e.target.value)} className="cf-input" />
              )}
            </FormField>
          </div>
          <FormField label="Schedule Notes">
            {(p) => (
              <input {...p} type="text" value={scheduleNotes} onChange={(e) => setScheduleNotes(e.target.value)} className="cf-input" />
            )}
          </FormField>
          <FormField
            label="Stops (one per line: Stop Name | Pickup | Drop)"
            hint="Example: Main Junction | 07:45 AM | 04:30 PM"
          >
            {(p) => (
              <textarea
                {...p}
                rows={4}
                value={stopsText}
                onChange={(e) => setStopsText(e.target.value)}
                className="cf-textarea font-mono text-xs"
              />
            )}
          </FormField>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAddOpen(false)} className="cf-btn cf-btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="cf-btn cf-btn-primary">
              {saving ? 'Saving...' : 'Save Route'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}

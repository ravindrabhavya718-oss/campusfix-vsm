import { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { getSupabaseClient } from '../../lib/supabase';
import { formatDateTime } from '../../lib/format';
import { normalizeError } from '../../lib/errors';
import type { AppNotification } from '../../types/domain';
import { EmptyState } from '../../components/ui/EmptyState';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useToast } from '../../components/ui/ToastRegion';

export function NotificationsPage() {
  const { user, settings } = useAuth();
  const { notify } = useToast();

  const [items, setItems] = useState<AppNotification[]>([]);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [loading, setLoading] = useState(true);

  const loadNotifications = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const supabase = getSupabaseClient();
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(100);
      if (error) throw error;
      setItems((data ?? []) as AppNotification[]);
    } catch (err) {
      notify(normalizeError(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [user, notify]);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  const markRead = async (id: string) => {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq('id', id);
    if (!error) {
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    }
  };

  const markAllRead = async () => {
    if (!user) return;
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq('user_id', user.id)
      .eq('is_read', false);
    if (!error) {
      setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
      notify('All notifications marked as read.', 'success');
    }
  };

  const visible = filter === 'unread' ? items.filter((n) => !n.is_read) : items;

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">Notification Center</h1>
          <p className="text-sm text-[var(--cf-text-muted)]">
            In-app activity updates. External Email ({settings?.email_provider_configured ? 'Enabled' : 'Not Configured'}),
            Push ({settings?.push_provider_configured ? 'Enabled' : 'Not Configured'}), and SMS ({settings?.sms_provider_configured ? 'Enabled' : 'Not Configured'}).
          </p>
        </div>
        <button type="button" onClick={markAllRead} className="cf-btn cf-btn-secondary">
          <CheckCheck aria-hidden="true" className="w-4 h-4" />
          <span>Mark all read</span>
        </button>
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`cf-btn ${filter === 'all' ? 'cf-btn-primary' : 'cf-btn-secondary'}`}
        >
          All ({items.length})
        </button>
        <button
          type="button"
          onClick={() => setFilter('unread')}
          className={`cf-btn ${filter === 'unread' ? 'cf-btn-primary' : 'cf-btn-secondary'}`}
        >
          Unread ({items.filter((i) => !i.is_read).length})
        </button>
      </div>

      {loading ? (
        <div className="cf-card p-8 text-center text-sm text-[var(--cf-text-muted)]">Loading notifications...</div>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications"
          description="Updates on your complaints, assignments, Lost & Found claims, and announcements appear here."
        />
      ) : (
        <ul className="space-y-2.5 list-none p-0 m-0">
          {visible.map((n) => (
            <li
              key={n.id}
              className={`cf-card p-4 flex flex-wrap items-start justify-between gap-3 ${
                n.is_read ? 'opacity-80' : 'border-l-4 border-l-[var(--cf-brand)]'
              }`}
            >
              <div className="space-y-1 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge value={n.category} />
                  <span className="text-xs text-[var(--cf-text-muted)]">{formatDateTime(n.created_at)}</span>
                </div>
                <h2 className="text-sm font-bold">{n.title}</h2>
                <p className="text-sm text-[var(--cf-text-muted)]">{n.body}</p>
              </div>
              {!n.is_read && (
                <button type="button" onClick={() => markRead(n.id)} className="cf-btn cf-btn-secondary text-xs">
                  Mark read
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

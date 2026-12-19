import { AlertTriangle, Bell, CheckCheck, PackageSearch, Ticket, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatRelativeTime } from '../../utils/format';
import { ModalDialog } from './ModalDialog';

export function NotificationDrawer() {
  const {
    isNotificationsOpen,
    setIsNotificationsOpen,
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    clearNotifications,
    navigate,
  } = useApp();

  const iconFor = (kind: string) => {
    switch (kind) {
      case 'sla':
        return <AlertTriangle className="h-4 w-4 text-rose-400" />;
      case 'lost-found':
        return <PackageSearch className="h-4 w-4 text-fuchsia-400" />;
      case 'ticket':
        return <Ticket className="h-4 w-4 text-cyan-400" />;
      default:
        return <Bell className="h-4 w-4 text-violet-400" />;
    }
  };

  return (
    <ModalDialog
      open={isNotificationsOpen}
      onClose={() => setIsNotificationsOpen(false)}
      title="Notifications"
      subtitle={unreadCount > 0 ? `${unreadCount} unread updates` : 'All caught up'}
      size="drawer"
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          <button
            type="button"
            onClick={clearNotifications}
            disabled={notifications.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--glass-border)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-rose-400/40 hover:text-rose-300 disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear all
          </button>
          <button
            type="button"
            onClick={markAllNotificationsRead}
            disabled={unreadCount === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-[var(--accent-cyan)] transition hover:bg-cyan-500/25 disabled:opacity-40"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            Mark all read
          </button>
        </div>
      }
    >
      {notifications.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <Bell className="mb-3 h-8 w-8 text-[var(--text-muted)]" />
          <p className="text-sm font-medium text-[var(--text-primary)]">No notifications yet</p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Ticket replies, SLA breaches, and Lost & Found matches appear here.
          </p>
        </div>
      ) : (
        <ul className="space-y-2.5">
          {notifications.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => {
                  void markNotificationRead(item.id);
                  navigate(item.targetRoute, item.targetId);
                }}
                className={`flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition ${
                  item.read
                    ? 'border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] opacity-80 hover:opacity-100'
                    : 'border-cyan-400/35 bg-cyan-500/10 hover:border-cyan-400/60'
                }`}
              >
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--glass-border)] bg-black/20">
                  {iconFor(item.kind)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-[var(--text-primary)]">{item.title}</p>
                    {!item.read && (
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-cyan-400 shadow-glow-cyan" />
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{item.message}</p>
                  <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">
                    {formatRelativeTime(item.createdAt)}
                  </p>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </ModalDialog>
  );
}

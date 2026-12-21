import { useCallback, useEffect, useState } from 'react';
import { CheckCheck } from 'lucide-react';
import { AppNotification, AppPage } from '../types';
import { useAuth } from '../context/AuthContext';
import {
  listUserNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../lib/db';
import { formatRelativeDate } from '../lib/validators';
import { AppIcon } from '../components/AppIcon';

interface NotificationsPageProps {
  onNavigate: (page: AppPage) => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

const VALID_LINK_PAGES = new Set<AppPage>([
  'home',
  'browse',
  'seeker-dashboard',
  'employer-dashboard',
  'applications',
  'saved-jobs',
  'messages',
  'notifications',
  'settings',
  'support',
  'post-job',
  'admin-dashboard',
]);

export function NotificationsPage({ onNavigate, onNotify }: NotificationsPageProps) {
  const { user, isSuspended } = useAuth();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [markingAll, setMarkingAll] = useState(false);

  const load = useCallback(async () => {
    if (!user || isSuspended) {
      setNotifications([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const items = await listUserNotifications(user.uid);
      setNotifications(items);
    } catch {
      onNotify('error', 'Could not load notifications right now.');
    } finally {
      setLoading(false);
    }
  }, [user, isSuspended, onNotify]);

  useEffect(() => {
    load();
  }, [load]);

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-12 h-12 rounded-lg bg-[#eef4fc] text-[#1565d8] flex items-center justify-center mx-auto">
          <AppIcon name="notifications" className="w-6 h-6" />
        </div>
        <h1 className="font-display text-2xl font-bold text-[#0a2240]">Notifications</h1>
        <p className="text-sm text-slate-700">
          Sign in to view application updates, employer verification decisions, messages, and job alerts.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('auth-seeker')}
          className="px-5 py-2.5 rounded-md bg-[#1565d8] text-white text-sm font-semibold hover:bg-[#0f52b6] cursor-pointer"
        >
          Sign In
        </button>
      </div>
    );
  }

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const visible =
    filter === 'unread' ? notifications.filter((n) => !n.isRead) : notifications;

  const handleMarkRead = async (item: AppNotification) => {
    if (isSuspended) {
      onNotify('error', 'Your account is suspended.');
      return;
    }
    if (!item.isRead) {
      await markNotificationRead(item.id).catch(() => {});
      setNotifications((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n))
      );
    }
    const target = item.linkPage as AppPage;
    if (target && VALID_LINK_PAGES.has(target)) {
      onNavigate(target);
    }
  };

  const handleMarkAll = async () => {
    if (isSuspended) {
      onNotify('error', 'Your account is suspended.');
      return;
    }
    if (unreadCount === 0) return;
    setMarkingAll(true);
    try {
      await markAllNotificationsRead(user.uid);
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      onNotify('success', 'All notifications marked as read.');
    } catch {
      onNotify('error', 'Could not update notifications.');
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-md bg-[#0a2240] text-white flex items-center justify-center shrink-0">
            <AppIcon name="notifications" className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0a2240] tracking-tight">
              Notifications
            </h1>
            <p className="text-sm text-slate-700 tabular-nums">
              {unreadCount} unread {unreadCount === 1 ? 'alert' : 'alerts'} · {notifications.length} total
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={load}
            disabled={isSuspended}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-white border border-slate-300 text-sm font-semibold text-[#0a2240] hover:border-[#1565d8] disabled:opacity-50 cursor-pointer"
          >
            <AppIcon name="refresh" className="w-5 h-5" decorative />
            Refresh
          </button>
          <button
            type="button"
            onClick={handleMarkAll}
            disabled={unreadCount === 0 || markingAll || isSuspended}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#1565d8] text-white text-sm font-semibold hover:bg-[#0f52b6] disabled:opacity-50 cursor-pointer"
          >
            <CheckCheck className="w-4 h-4" />
            {markingAll ? 'Updating...' : 'Mark All Read'}
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`px-4 py-2 rounded-md text-sm font-semibold cursor-pointer border ${
            filter === 'all'
              ? 'bg-[#0a2240] text-white border-[#0a2240]'
              : 'bg-white text-slate-700 border-slate-300 hover:border-[#0a2240]'
          }`}
        >
          All ({notifications.length})
        </button>
        <button
          type="button"
          onClick={() => setFilter('unread')}
          className={`px-4 py-2 rounded-md text-sm font-semibold cursor-pointer border ${
            filter === 'unread'
              ? 'bg-[#1565d8] text-white border-[#1565d8]'
              : 'bg-white text-slate-700 border-slate-300 hover:border-[#1565d8]'
          }`}
        >
          Unread ({unreadCount})
        </button>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-20 rounded-lg border border-slate-200 bg-slate-50 animate-pulse" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-10 text-center space-y-2">
          <p className="font-display text-base font-bold text-[#0a2240]">
            {filter === 'unread' ? 'You are all caught up' : 'No notifications yet'}
          </p>
          <p className="text-sm text-slate-700">
            Application status updates, employer approvals, and direct messages will appear here.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200 shadow-xs">
          {visible.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleMarkRead(item)}
              className={`w-full text-left p-5 transition-colors cursor-pointer ${
                item.isRead ? 'bg-white hover:bg-slate-50' : 'bg-[#eef4fc] hover:bg-blue-100/70'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    {!item.isRead && (
                      <span className="w-2 h-2 rounded-full bg-[#1565d8] shrink-0" aria-label="Unread" />
                    )}
                    <p className="text-sm font-bold text-[#0a2240]">{item.title}</p>
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">{item.message}</p>
                </div>
                <span className="text-xs font-medium text-slate-600 whitespace-nowrap shrink-0">
                  {formatRelativeDate(item.createdAt)}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, Send } from 'lucide-react';
import { AppPage, DirectMessage, MessageThreadTarget } from '../types';
import { useAuth } from '../context/AuthContext';
import { listUserMessages, markMessageRead, sendDirectMessage } from '../lib/db';
import { formatRelativeDate } from '../lib/validators';
import { AppIcon } from '../components/AppIcon';

interface MessagesPageProps {
  initialTarget: MessageThreadTarget | null;
  onClearTarget: () => void;
  onNavigate: (page: AppPage) => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

interface ThreadSummary {
  key: string;
  partnerId: string;
  partnerName: string;
  applicationId: string | null;
  jobId: string | null;
  jobTitle: string;
  lastMessage: string;
  lastAt: string | null;
  unreadCount: number;
  messages: DirectMessage[];
}

export function MessagesPage({
  initialTarget,
  onClearTarget,
  onNavigate,
  onNotify,
}: MessagesPageProps) {
  const { user, account, isSuspended, employerProfile, seekerProfile } = useAuth();
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [tableMissing, setTableMissing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeKey, setActiveKey] = useState<string>('');
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  const myDisplayName =
    employerProfile?.companyName ||
    seekerProfile?.fullName ||
    account?.displayName ||
    user?.displayName ||
    'Member';

  const loadMessages = useCallback(async () => {
    if (!user || isSuspended) {
      setMessages([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await listUserMessages(user.uid);
      setMessages(res.messages);
      setTableMissing(res.tableMissing);
    } catch {
      onNotify('error', 'Could not load messages.');
    } finally {
      setLoading(false);
    }
  }, [user, isSuspended, onNotify]);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  const threads = useMemo<ThreadSummary[]>(() => {
    if (!user) return [];
    const map = new Map<string, ThreadSummary>();

    for (const msg of messages) {
      const isOutgoing = msg.senderId === user.uid;
      const partnerId = isOutgoing ? msg.recipientId : msg.senderId;
      const partnerName = isOutgoing ? msg.recipientName : msg.senderName;
      const key = `${partnerId}:${msg.applicationId || msg.jobId || 'general'}`;

      const existing = map.get(key);
      const isUnread = !isOutgoing && !msg.isRead;
      if (!existing) {
        map.set(key, {
          key,
          partnerId,
          partnerName,
          applicationId: msg.applicationId,
          jobId: msg.jobId,
          jobTitle: msg.jobTitle,
          lastMessage: msg.body,
          lastAt: msg.createdAt,
          unreadCount: isUnread ? 1 : 0,
          messages: [msg],
        });
      } else {
        existing.messages.push(msg);
        existing.lastMessage = msg.body;
        existing.lastAt = msg.createdAt;
        if (isUnread) existing.unreadCount += 1;
      }
    }

    if (initialTarget && initialTarget.recipientId !== user.uid) {
      const key = `${initialTarget.recipientId}:${initialTarget.applicationId || initialTarget.jobId || 'general'}`;
      if (!map.has(key)) {
        map.set(key, {
          key,
          partnerId: initialTarget.recipientId,
          partnerName: initialTarget.recipientName,
          applicationId: initialTarget.applicationId ?? null,
          jobId: initialTarget.jobId ?? null,
          jobTitle: initialTarget.jobTitle || '',
          lastMessage: 'Start a conversation',
          lastAt: null,
          unreadCount: 0,
          messages: [],
        });
      }
    }

    return Array.from(map.values()).sort((a, b) => {
      if (!a.lastAt && b.lastAt) return -1;
      if (a.lastAt && !b.lastAt) return 1;
      return (b.lastAt || '').localeCompare(a.lastAt || '');
    });
  }, [messages, user, initialTarget]);

  useEffect(() => {
    if (initialTarget && user) {
      setActiveKey(
        `${initialTarget.recipientId}:${initialTarget.applicationId || initialTarget.jobId || 'general'}`
      );
    } else if (!activeKey && threads.length > 0) {
      setActiveKey(threads[0].key);
    }
  }, [initialTarget, threads, activeKey, user]);

  const activeThread = threads.find((t) => t.key === activeKey) || null;

  useEffect(() => {
    if (!activeThread || !user || isSuspended) return;
    const unreadIncoming = activeThread.messages.filter(
      (m) => m.recipientId === user.uid && !m.isRead
    );
    if (unreadIncoming.length > 0) {
      unreadIncoming.forEach((m) => markMessageRead(m.id).catch(() => {}));
      setMessages((prev) =>
        prev.map((m) =>
          unreadIncoming.some((u) => u.id === m.id) ? { ...m, isRead: true } : m
        )
      );
    }
  }, [activeThread, user, isSuspended]);

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-12 h-12 rounded-lg bg-[#eef4fc] text-[#1565d8] flex items-center justify-center mx-auto">
          <AppIcon name="messages" className="w-6 h-6" />
        </div>
        <h1 className="font-display text-2xl font-bold text-[#0a2240]">Messages</h1>
        <p className="text-sm text-slate-700">
          Sign in to communicate securely with employers and applicants about job applications.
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

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || !draft.trim()) return;
    if (isSuspended) {
      onNotify('error', 'Your account is suspended and cannot send messages.');
      return;
    }
    setSending(true);
    try {
      const sent = await sendDirectMessage({
        applicationId: activeThread.applicationId,
        jobId: activeThread.jobId,
        jobTitle: activeThread.jobTitle,
        senderId: user.uid,
        senderName: myDisplayName,
        recipientId: activeThread.partnerId,
        recipientName: activeThread.partnerName,
        body: draft,
      });
      setMessages((prev) => [...prev, sent]);
      setDraft('');
      onClearTarget();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Could not send message.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={loadMessages}
            aria-label="Reload messages inbox"
            className="shrink-0 cursor-pointer transition-transform hover:scale-105"
          >
            <AppIcon name="messages" className="w-11 h-11 shadow-sm" decorative />
          </button>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0a2240] tracking-tight">
              Messages Inbox
            </h1>
            <p className="text-sm text-slate-700">
              Direct, private communication between verified employers and job applicants.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={loadMessages}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-white border border-slate-300 text-sm font-semibold text-[#0a2240] hover:border-[#1565d8] cursor-pointer"
        >
          <AppIcon name="refresh" className="w-5 h-5" decorative />
          Refresh
        </button>
      </div>

      {tableMissing && (
        <div className="bg-amber-50 border border-amber-300 rounded-lg p-4 flex items-start gap-3 text-sm text-amber-950">
          <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Database migration required for Direct Messaging</p>
            <p className="mt-1 text-amber-900">
              Run <code className="font-mono font-semibold">supabase/migrations_v3.sql</code> in
              your Supabase SQL Editor to create the protected <code className="font-mono">messages</code>{' '}
              table and Row Level Security policies.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Conversation list */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50">
            <h2 className="font-display text-sm font-bold text-[#0a2240]">
              Conversations ({threads.length})
            </h2>
          </div>
          {loading ? (
            <div className="p-4 space-y-3">
              <div className="h-14 rounded-md bg-slate-100 animate-pulse" />
              <div className="h-14 rounded-md bg-slate-100 animate-pulse" />
            </div>
          ) : threads.length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-700 space-y-2">
              <p className="font-semibold text-[#0a2240]">No messages yet</p>
              <p className="text-xs text-slate-600">
                Open your Applications or Employer Dashboard and click Message to start a conversation linked to a vacancy.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 max-h-[520px] overflow-y-auto">
              {threads.map((thread) => (
                <button
                  key={thread.key}
                  type="button"
                  onClick={() => setActiveKey(thread.key)}
                  className={`w-full text-left p-4 transition-colors cursor-pointer ${
                    activeKey === thread.key
                      ? 'bg-[#eef4fc] border-l-4 border-[#1565d8]'
                      : 'bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-bold text-[#0a2240] truncate">
                      {thread.partnerName}
                    </p>
                    {thread.unreadCount > 0 && (
                      <span className="px-2 py-0.5 rounded-md bg-[#1565d8] text-white text-xs font-bold tabular-nums shrink-0">
                        {thread.unreadCount}
                      </span>
                    )}
                  </div>
                  {thread.jobTitle && (
                    <p className="text-xs font-medium text-[#1565d8] truncate mt-0.5">
                      {thread.jobTitle}
                    </p>
                  )}
                  <p className="text-xs text-slate-600 truncate mt-1">{thread.lastMessage}</p>
                </button>
              ))}
            </div>
          )}
        </aside>

        {/* Active thread */}
        <section className="lg:col-span-8 bg-white border border-slate-200 rounded-xl shadow-xs flex flex-col min-h-[460px]">
          {activeThread ? (
            <>
              <div className="px-5 py-4 border-b border-slate-200 bg-slate-50">
                <h2 className="font-display text-base font-bold text-[#0a2240]">
                  {activeThread.partnerName}
                </h2>
                {activeThread.jobTitle && (
                  <p className="text-xs text-slate-700 mt-0.5">
                    Regarding: <strong>{activeThread.jobTitle}</strong>
                  </p>
                )}
              </div>

              <div className="flex-1 p-5 space-y-3 overflow-y-auto max-h-[420px]">
                {activeThread.messages.length === 0 ? (
                  <div className="text-center py-10 text-sm text-slate-600">
                    Send the first message below to begin this conversation.
                  </div>
                ) : (
                  activeThread.messages.map((m) => {
                    const isMine = m.senderId === user.uid;
                    return (
                      <div
                        key={m.id}
                        className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[85%] rounded-lg px-4 py-2.5 text-sm leading-relaxed whitespace-pre-line ${
                            isMine
                              ? 'bg-[#0a2240] text-white'
                              : 'bg-slate-100 text-slate-900 border border-slate-200'
                          }`}
                        >
                          {m.body}
                        </div>
                        <span className="text-xs text-slate-600 mt-1">
                          {isMine ? 'You' : m.senderName} · {formatRelativeDate(m.createdAt)}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>

              {!activeThread.applicationId && (
                <div className="px-4 py-2 bg-amber-50 border-t border-amber-200 text-xs text-amber-900">
                  Direct replies require a linked job application. Open a conversation from your
                  Applications or Employer Applicants list to send messages.
                </div>
              )}

              <form
                onSubmit={handleSend}
                className="p-4 border-t border-slate-200 flex items-end gap-2 bg-white"
              >
                <label htmlFor="msg-body" className="sr-only">
                  Write a message
                </label>
                <textarea
                  id="msg-body"
                  rows={2}
                  value={draft}
                  disabled={tableMissing || isSuspended || !activeThread.applicationId}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Type a clear, professional message..."
                  className="flex-1 p-3 rounded-md border border-slate-300 text-sm text-slate-900 focus:border-[#1565d8] focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50 disabled:text-slate-500"
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim() || tableMissing || isSuspended || !activeThread.applicationId}
                  className="inline-flex items-center justify-center gap-1.5 px-5 h-11 rounded-md bg-[#1565d8] text-white text-sm font-semibold hover:bg-[#0f52b6] disabled:opacity-50 cursor-pointer shrink-0"
                >
                  <Send className="w-4 h-4" />
                  {sending ? 'Sending...' : 'Send'}
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-10 text-center space-y-2">
              <AppIcon name="messages" className="w-8 h-8 text-slate-400" />
              <p className="font-display text-base font-bold text-[#0a2240]">
                Select a conversation
              </p>
              <p className="text-sm text-slate-600 max-w-sm">
                Never share bank PINs, mobile money codes, or pay application fees in messages.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

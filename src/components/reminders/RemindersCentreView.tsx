import React, { useState } from 'react';
import {
  Bell,
  BellOff,
  CalendarClock,
  Check,
  Clock,
  Pause,
  Play,
  Plus,
  Shield,
  Trash2,
} from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { addDays, formatDateIN, formatTime12h, toISODate } from '../../lib/utils';
import type {
  QuickAddActionType,
  ReminderRecurrence,
  ReminderRecord,
} from '../../types/models';

interface RemindersCentreViewProps {
  onOpenQuickAdd: (
    action: QuickAddActionType,
    linkedContext?: {
      module?: string;
      linkedEntityType?: string;
      linkedEntityId?: string;
      linkedEntityTitle?: string;
    }
  ) => void;
}

export const RemindersCentreView: React.FC<RemindersCentreViewProps> = ({
  onOpenQuickAdd,
}) => {
  const {
    profile,
    reminders,
    addReminder,
    updateReminder,
    deleteReminder,
    saveProfilePatch,
    showToast,
  } = useAppData();

  const [permissionState, setPermissionState] = useState<string>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'unsupported';
    }
    return Notification.permission;
  });

  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [module, setModule] = useState('general');
  const [date, setDate] = useState(toISODate());
  const [time, setTime] = useState('09:00');
  const [recurrence, setRecurrence] = useState<ReminderRecurrence>('daily');
  const [neutralLockScreen, setNeutralLockScreen] = useState(
    profile?.neutralLockScreenNotifications ?? true
  );
  const [saving, setSaving] = useState(false);

  const handleRequestPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPermissionState('unsupported');
      return;
    }
    try {
      const result = await Notification.requestPermission();
      setPermissionState(result);
      showToast({
        text:
          result === 'granted'
            ? 'Browser notifications enabled while the app is open.'
            : 'Browser notifications remain off. In-app reminders continue working normally.',
        tone: result === 'granted' ? 'success' : 'info',
      });
    } catch {
      showToast({
        text: 'Could not request notification permission in this browser.',
        tone: 'info',
      });
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      await addReminder({
        title: title.trim(),
        description: description.trim() || undefined,
        module,
        date,
        time,
        timezone: profile?.timezone || 'Asia/Kolkata',
        recurrence,
        neutralLockScreen,
        status: 'active',
        deliveryChannel:
          permissionState === 'granted' ? 'browser_notification' : 'in_app',
      });
      setTitle('');
      setDescription('');
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  };

  const handleSnooze = async (rem: ReminderRecord, minutes: number) => {
    const until = new Date(Date.now() + minutes * 60 * 1000).toISOString();
    await updateReminder(rem.id, { status: 'snoozed', snoozedUntil: until });
    showToast({ text: `Snoozed "${rem.title}" for ${minutes} minutes.`, tone: 'info' });
  };

  const handleRescheduleTomorrow = async (rem: ReminderRecord) => {
    const nextDate = addDays(rem.date || toISODate(), 1);
    await updateReminder(rem.id, { date: nextDate, status: 'active' });
    showToast({
      text: `Rescheduled "${rem.title}" to ${formatDateIN(nextDate)}.`,
      tone: 'success',
    });
  };

  const activeList = reminders.filter((r) => r.status !== 'completed');
  const completedList = reminders.filter((r) => r.status === 'completed');

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#334155] dark:text-slate-100">
            Reminders &amp; Notification Centre
          </h1>
          <p className="text-sm text-[#64748B] dark:text-slate-400 mt-0.5">
            Calm, privacy-aware reminders with quiet hours and neutral lock-screen wording.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="min-h-[44px] px-4 rounded-xl bg-[#0D9488] hover:bg-[#0D766E] text-white text-sm font-medium inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Add reminder
          </button>
          <button
            type="button"
            onClick={() => onOpenQuickAdd('reminder', { module: 'general' })}
            className="min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-[#334155] dark:text-slate-200"
          >
            Quick add
          </button>
        </div>
      </div>

      {/* Honest Delivery & Privacy Controls */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h2 className="text-sm font-semibold text-[#334155] dark:text-slate-100 inline-flex items-center gap-1.5">
              <Bell className="w-4 h-4 text-[#0D9488]" /> Notification delivery status
            </h2>
            <p className="text-xs text-[#64748B] dark:text-slate-400">
              {permissionState === 'granted'
                ? 'Browser alerts are enabled while Life Reset 2027 is open, alongside in-app reminders.'
                : permissionState === 'denied'
                  ? 'Browser notifications are blocked in browser settings. In-app reminders still work when you open the app.'
                  : permissionState === 'unsupported'
                    ? 'This browser does not support Web Notifications. In-app reminders are active.'
                    : 'In-app reminders are active. You can optionally allow browser alerts while the app is open.'}
            </p>
          </div>
          {permissionState === 'default' && (
            <button
              type="button"
              onClick={handleRequestPermission}
              className="min-h-[44px] px-4 rounded-xl bg-[#EAF5F2] dark:bg-teal-950/60 text-[#0D766E] dark:text-teal-300 text-xs font-semibold"
            >
              Allow browser alerts
            </button>
          )}
        </div>

        <p className="text-xs text-[#64748B] dark:text-slate-400 bg-[#F8FAFC] dark:bg-slate-950 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-3 leading-relaxed">
          Honest limitation: Reliable background notifications when the browser tab is completely closed require server-scheduled push notifications (planned for Release 4). Until then, reminders alert inside the app and via browser notifications whenever the app is open.
        </p>

        {/* Quiet Hours & Neutral Lock-Screen Privacy */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div>
            <label className="block text-xs font-medium text-[#64748B] mb-1">
              Quiet hours start
            </label>
            <input
              type="time"
              value={profile?.quietHoursStart || '22:00'}
              onChange={(e) => saveProfilePatch({ quietHoursStart: e.target.value })}
              className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#64748B] mb-1">
              Quiet hours end
            </label>
            <input
              type="time"
              value={profile?.quietHoursEnd || '07:00'}
              onChange={(e) => saveProfilePatch({ quietHoursEnd: e.target.value })}
              className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100"
            />
          </div>
          <label className="min-h-[44px] rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-[#E2E8F0] dark:border-slate-800 px-3 py-2 flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={profile?.neutralLockScreenNotifications ?? true}
              onChange={(e) =>
                saveProfilePatch({ neutralLockScreenNotifications: e.target.checked })
              }
              className="w-4 h-4 accent-[#0D9488]"
            />
            <span className="text-xs text-[#334155] dark:text-slate-200 leading-snug">
              Neutral lock-screen text (&ldquo;You have a personal reminder&rdquo;)
            </span>
          </label>
        </div>
      </section>

      {/* Create Reminder Form */}
      {showForm && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 space-y-3"
        >
          <h2 className="text-base font-semibold text-[#334155] dark:text-slate-100">
            Create reminder
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Begin calm wind-down routine"
              className="min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100"
            />
            <select
              value={module}
              onChange={(e) => setModule(e.target.value)}
              className="min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100"
            >
              <option value="general">General</option>
              <option value="sleep">Sleep</option>
              <option value="caffeine">Caffeine</option>
              <option value="nutrition">Nutrition &amp; Hydration</option>
              <option value="menstrual">Menstrual (Private)</option>
              <option value="children">Children</option>
              <option value="wellness">Wellness Reset</option>
            </select>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100"
            />
            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100"
            />
            <select
              value={recurrence}
              onChange={(e) => setRecurrence(e.target.value as ReminderRecurrence)}
              className="min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100"
            >
              <option value="once">One-time</option>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="annual">Annual</option>
            </select>
            <label className="min-h-[44px] flex items-center gap-2 text-xs text-[#334155] dark:text-slate-200 px-1 cursor-pointer">
              <input
                type="checkbox"
                checked={neutralLockScreen}
                onChange={(e) => setNeutralLockScreen(e.target.checked)}
                className="w-4 h-4 accent-[#0D9488]"
              />
              Use neutral wording on lock-screen alerts
            </label>
          </div>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional note"
            className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#334155] dark:text-slate-100"
          />
          <button
            type="submit"
            disabled={saving || !title.trim()}
            className="min-h-[44px] px-5 rounded-xl bg-[#0D9488] hover:bg-[#0D766E] text-white text-sm font-semibold disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Save reminder'}
          </button>
        </form>
      )}

      {/* Active & Snoozed/Paused Reminders */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 space-y-3">
        <h2 className="text-base font-semibold text-[#334155] dark:text-slate-100">
          Scheduled Reminders ({activeList.length})
        </h2>

        {activeList.length === 0 ? (
          <div className="py-6 text-center space-y-1">
            <BellOff className="w-6 h-6 text-[#64748B] mx-auto" />
            <p className="text-sm text-[#64748B] dark:text-slate-400">
              No active reminders scheduled. Add gentle prompts for bedtime wind-down, hydration, caffeine cutoff, or personal reset time.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
            {activeList.map((rem) => (
              <div key={rem.id} className="py-3.5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-[#334155] dark:text-slate-100">
                      {rem.title}
                    </p>
                    <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5 tabular-nums">
                      {formatDateIN(rem.date)} · {formatTime12h(rem.time)} · {rem.recurrence} ·{' '}
                      {rem.module} · {rem.status}
                    </p>
                    {rem.neutralLockScreen && (
                      <p className="text-[11px] text-[#0D766E] dark:text-teal-400 inline-flex items-center gap-1 mt-0.5">
                        <Shield className="w-3 h-3" /> Neutral lock-screen text enabled
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteReminder(rem.id)}
                    className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#64748B] hover:text-[#DC2626]"
                    aria-label="Delete reminder"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateReminder(rem.id, { status: 'completed' })}
                    className="min-h-[36px] px-3 rounded-lg bg-[#EAF5F2] dark:bg-teal-950/60 text-[#0D766E] dark:text-teal-300 text-xs font-medium inline-flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" /> Done
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSnooze(rem, 15)}
                    className="min-h-[36px] px-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 text-xs text-[#334155] dark:text-slate-200 inline-flex items-center gap-1"
                  >
                    <Clock className="w-3.5 h-3.5" /> +15m
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSnooze(rem, 60)}
                    className="min-h-[36px] px-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 text-xs text-[#334155] dark:text-slate-200 inline-flex items-center gap-1"
                  >
                    <Clock className="w-3.5 h-3.5" /> +1h
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRescheduleTomorrow(rem)}
                    className="min-h-[36px] px-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 text-xs text-[#334155] dark:text-slate-200 inline-flex items-center gap-1"
                  >
                    <CalendarClock className="w-3.5 h-3.5" /> Tomorrow
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateReminder(rem.id, {
                        status: rem.status === 'paused' ? 'active' : 'paused',
                      })
                    }
                    className="min-h-[36px] px-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 text-xs text-[#334155] dark:text-slate-200 inline-flex items-center gap-1"
                  >
                    {rem.status === 'paused' ? (
                      <>
                        <Play className="w-3.5 h-3.5" /> Resume
                      </>
                    ) : (
                      <>
                        <Pause className="w-3.5 h-3.5" /> Pause
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {completedList.length > 0 && (
        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 space-y-2">
          <h2 className="text-sm font-semibold text-[#64748B] dark:text-slate-400">
            Completed Reminders ({completedList.length})
          </h2>
          <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
            {completedList.slice(0, 6).map((rem) => (
              <div key={rem.id} className="py-2 flex items-center justify-between gap-2 text-xs text-[#64748B]">
                <span className="line-through">
                  {rem.title} · {formatDateIN(rem.date)}
                </span>
                <button
                  type="button"
                  onClick={() => updateReminder(rem.id, { status: 'active' })}
                  className="text-[#0D766E] dark:text-teal-400 font-medium hover:underline"
                >
                  Reopen
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

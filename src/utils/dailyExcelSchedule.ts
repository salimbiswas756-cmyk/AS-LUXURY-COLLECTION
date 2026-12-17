export type DailyExcelLogAction = 'auto-download' | 'manual-download' | 'gmail-sent';

export interface DailyReportLogEntry {
  id: string;
  timestamp: string;
  action: DailyExcelLogAction;
  filename: string;
  recipientEmail?: string;
  ordersCount: number;
  totalRevenueBDT: number;
  messageId?: string;
}

export interface DailyExcelSchedule {
  recipientEmail: string;
  dailyTime: string; // HH:mm (24h)
  autoDownloadEnabled: boolean;
  gmailReminderEnabled: boolean;
  lastDownloadedDate: string | null; // YYYY-MM-DD (local)
  lastSentDate: string | null; // YYYY-MM-DD (local)
  dismissedReminderDate: string | null; // YYYY-MM-DD (local)
  logs: DailyReportLogEntry[];
}

export const DEFAULT_GMAIL_RECIPIENT = 'salimbiswas756@gmail.com';
const STORAGE_KEY = 'as_luxury_daily_excel_schedule_v1';
export const DAILY_SCHEDULE_EVENT = 'as-luxury-daily-excel-updated';

export function getLocalTodayDateStr(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getDefaultDailyExcelSchedule(): DailyExcelSchedule {
  return {
    recipientEmail: DEFAULT_GMAIL_RECIPIENT,
    dailyTime: '09:00',
    autoDownloadEnabled: true,
    gmailReminderEnabled: true,
    lastDownloadedDate: null,
    lastSentDate: null,
    dismissedReminderDate: null,
    logs: [],
  };
}

export function loadDailyExcelSchedule(): DailyExcelSchedule {
  const defaults = getDefaultDailyExcelSchedule();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<DailyExcelSchedule>;
    return {
      recipientEmail: parsed.recipientEmail?.trim() || defaults.recipientEmail,
      dailyTime: parsed.dailyTime || defaults.dailyTime,
      autoDownloadEnabled:
        typeof parsed.autoDownloadEnabled === 'boolean'
          ? parsed.autoDownloadEnabled
          : defaults.autoDownloadEnabled,
      gmailReminderEnabled:
        typeof parsed.gmailReminderEnabled === 'boolean'
          ? parsed.gmailReminderEnabled
          : defaults.gmailReminderEnabled,
      lastDownloadedDate: parsed.lastDownloadedDate ?? null,
      lastSentDate: parsed.lastSentDate ?? null,
      dismissedReminderDate: parsed.dismissedReminderDate ?? null,
      logs: Array.isArray(parsed.logs) ? parsed.logs.slice(0, 15) : [],
    };
  } catch {
    return defaults;
  }
}

export function saveDailyExcelSchedule(schedule: DailyExcelSchedule): DailyExcelSchedule {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(schedule));
  } catch {
    // Ignore storage quota errors
  }
  window.dispatchEvent(new CustomEvent(DAILY_SCHEDULE_EVENT, { detail: schedule }));
  return schedule;
}

export function hasDailyTimePassed(dailyTime: string, now = new Date()): boolean {
  const [hhStr, mmStr] = (dailyTime || '09:00').split(':');
  const targetH = Number(hhStr);
  const targetM = Number(mmStr);
  if (Number.isNaN(targetH) || Number.isNaN(targetM)) return true;

  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const targetMinutes = targetH * 60 + targetM;
  return nowMinutes >= targetMinutes;
}

export function isAutoDownloadDue(schedule: DailyExcelSchedule, now = new Date()): boolean {
  if (!schedule.autoDownloadEnabled) return false;
  const today = getLocalTodayDateStr(now);
  if (schedule.lastDownloadedDate === today) return false;
  return hasDailyTimePassed(schedule.dailyTime, now);
}

export function isGmailReminderDue(schedule: DailyExcelSchedule, now = new Date()): boolean {
  if (!schedule.gmailReminderEnabled) return false;
  const today = getLocalTodayDateStr(now);
  if (schedule.lastSentDate === today) return false;
  if (schedule.dismissedReminderDate === today) return false;
  return hasDailyTimePassed(schedule.dailyTime, now);
}

export function recordDailyExcelRun(params: {
  action: DailyExcelLogAction;
  filename: string;
  recipientEmail?: string;
  ordersCount: number;
  totalRevenueBDT: number;
  messageId?: string;
}): DailyExcelSchedule {
  const current = loadDailyExcelSchedule();
  const today = getLocalTodayDateStr();
  const entry: DailyReportLogEntry = {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    action: params.action,
    filename: params.filename,
    recipientEmail: params.recipientEmail,
    ordersCount: params.ordersCount,
    totalRevenueBDT: params.totalRevenueBDT,
    messageId: params.messageId,
  };

  const next: DailyExcelSchedule = {
    ...current,
    lastDownloadedDate:
      params.action === 'auto-download' || params.action === 'manual-download'
        ? today
        : current.lastDownloadedDate,
    lastSentDate: params.action === 'gmail-sent' ? today : current.lastSentDate,
    logs: [entry, ...current.logs].slice(0, 15),
  };

  return saveDailyExcelSchedule(next);
}

export function dismissGmailReminderForToday(): DailyExcelSchedule {
  const current = loadDailyExcelSchedule();
  return saveDailyExcelSchedule({
    ...current,
    dismissedReminderDate: getLocalTodayDateStr(),
  });
}

export function clearDailyExcelLogs(): DailyExcelSchedule {
  const current = loadDailyExcelSchedule();
  return saveDailyExcelSchedule({
    ...current,
    logs: [],
  });
}

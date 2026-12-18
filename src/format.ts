import type { Status } from './types';

const LABELS: Record<Status, string> = {
  active: 'Действует',
  expired: 'Истёк срок',
  exhausted: 'Посещения закончились',
  frozen: 'Заморожен',
};

export function statusLabel(status: Status): string {
  return LABELS[status];
}

export function remainingLabel(remaining: number | null): string {
  return remaining === null ? 'Безлимит' : `Осталось: ${remaining}`;
}

export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('ru-RU', { timeZone: 'UTC' });
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (isNaN(date.getTime())) return '—';
  return date.toLocaleString('ru-RU', { timeZone: 'UTC' });
}

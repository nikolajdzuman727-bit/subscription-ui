import { describe, expect, it } from 'vitest';
import { formatDate, remainingLabel, statusLabel } from '../src/format';

describe('format', () => {
  it('переводит статусы', () => {
    expect(statusLabel('active')).toBe('Действует');
    expect(statusLabel('frozen')).toBe('Заморожен');
    expect(statusLabel('expired')).toBe('Истёк срок');
    expect(statusLabel('exhausted')).toBe('Посещения закончились');
  });

  it('показывает остаток и безлимит', () => {
    expect(remainingLabel(null)).toBe('Безлимит');
    expect(remainingLabel(3)).toBe('Осталось: 3');
    expect(remainingLabel(0)).toBe('Осталось: 0');
  });

  it('форматирует дату', () => {
    expect(formatDate('2026-01-05T10:00:00Z')).toBe('05.01.2026');
    expect(formatDate('не дата')).toBe('—');
  });
});

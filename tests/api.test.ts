import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as api from '../src/api';

function mockFetch(status: number, body: unknown) {
  const fn = vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    statusText: 'Status ' + status,
    json: async () => body,
  });
  vi.stubGlobal('fetch', fn);
  return fn;
}

beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

describe('адрес сервера', () => {
  it('добавляет http:// и убирает завершающие слэши', () => {
    expect(api.normalizeUrl('localhost:3000/')).toBe('http://localhost:3000');
    expect(api.normalizeUrl(' https://example.com// ')).toBe('https://example.com');
  });

  it('бросает ошибку для пустого адреса', () => {
    expect(() => api.normalizeUrl('   ')).toThrow('Адрес сервера не указан');
  });

  it('сохраняет адрес в localStorage и читает его', () => {
    expect(api.getServer()).toBeNull();
    api.setServer('localhost:3000');
    expect(localStorage.getItem('serverUrl')).toBe('http://localhost:3000');
    expect(api.getServer()).toBe('http://localhost:3000');
  });

  it('очищает адрес', () => {
    api.setServer('localhost:3000');
    api.clearServer();
    expect(api.getServer()).toBeNull();
  });
});

describe('запросы к серверу', () => {
  it('требует заданный адрес', async () => {
    await expect(api.listClients()).rejects.toThrow('Не задан адрес сервера');
  });

  it('отправляет запрос на сохранённый адрес', async () => {
    api.setServer('localhost:3000');
    const fetchMock = mockFetch(200, [{ id: 1, fullName: 'Иван', phone: '' }]);
    const clients = await api.listClients();
    expect(clients).toHaveLength(1);
    expect(fetchMock.mock.calls[0][0]).toBe('http://localhost:3000/clients');
  });

  it('отправляет JSON при создании клиента', async () => {
    api.setServer('localhost:3000');
    const fetchMock = mockFetch(201, { id: 1, fullName: 'Анна', phone: '1' });
    await api.createClient('Анна', '1');
    const init = fetchMock.mock.calls[0][1];
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body)).toEqual({ fullName: 'Анна', phone: '1' });
  });

  it('показывает сообщение об ошибке сервера', async () => {
    api.setServer('localhost:3000');
    mockFetch(409, { message: 'Посещение невозможно: абонемент expired' });
    await expect(api.registerVisit(1)).rejects.toThrow('Посещение невозможно: абонемент expired');
  });

  it('сообщает о недоступности сервера', async () => {
    api.setServer('localhost:3000');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('fail')));
    await expect(api.listPlans()).rejects.toThrow('Сервер недоступен');
  });
});

describe('проверка доступности', () => {
  it('проходит при ответе 200', async () => {
    const fetchMock = mockFetch(200, { ok: true });
    await expect(api.checkHealth('localhost:3000')).resolves.toBeUndefined();
    expect(fetchMock.mock.calls[0][0]).toBe('http://localhost:3000/health');
  });

  it('падает при ошибке сервера', async () => {
    mockFetch(500, null);
    await expect(api.checkHealth('localhost:3000')).rejects.toThrow('500');
  });
});

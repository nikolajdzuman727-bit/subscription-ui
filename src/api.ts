import type { Client, Plan, Subscription, Visit } from './types';

const KEY = 'serverUrl';

export function normalizeUrl(input: string): string {
  let url = input.trim();
  if (!url) throw new Error('Адрес сервера не указан');
  if (!/^https?:\/\//i.test(url)) url = 'http://' + url;
  return url.replace(/\/+$/, '');
}

export function getServer(): string | null {
  return localStorage.getItem(KEY);
}

export function setServer(input: string): string {
  const url = normalizeUrl(input);
  localStorage.setItem(KEY, url);
  return url;
}

export function clearServer(): void {
  localStorage.removeItem(KEY);
}

export async function checkHealth(input: string): Promise<void> {
  const base = normalizeUrl(input);
  let res: Response;
  try {
    res = await fetch(base + '/health');
  } catch {
    throw new Error('Сервер недоступен: ' + base);
  }
  if (!res.ok) throw new Error('Сервер ответил с ошибкой ' + res.status);
}

export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const base = getServer();
  if (!base) throw new Error('Не задан адрес сервера');
  let res: Response;
  try {
    res = await fetch(base + path, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...(init.headers ?? {}) },
    });
  } catch {
    throw new Error('Сервер недоступен: ' + base);
  }
  const data = (await res.json().catch(() => null)) as { message?: string } | null;
  if (!res.ok) throw new Error(data?.message || res.statusText || 'Ошибка ' + res.status);
  return data as T;
}

const post = <T>(path: string, body?: unknown) =>
  request<T>(path, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) });

export const listClients = () => request<Client[]>('/clients');
export const createClient = (fullName: string, phone: string) =>
  post<Client>('/clients', { fullName, phone });

export const listPlans = () => request<Plan[]>('/plans');
export const createPlan = (plan: Omit<Plan, 'id'>) => post<Plan>('/plans', plan);

export const clientSubscriptions = (clientId: number) =>
  request<Subscription[]>(`/clients/${clientId}/subscriptions`);
export const createSubscription = (clientId: number, planId: number) =>
  post<Subscription>('/subscriptions', { clientId, planId });
export const freezeSubscription = (id: number) => post<Subscription>(`/subscriptions/${id}/freeze`);
export const unfreezeSubscription = (id: number) =>
  post<Subscription>(`/subscriptions/${id}/unfreeze`);
export const registerVisit = (id: number) =>
  post<{ visit: Visit; subscription: Subscription }>(`/subscriptions/${id}/visits`);
export const listVisits = (id: number) => request<Visit[]>(`/subscriptions/${id}/visits`);

import './style.css';
import * as api from './api';
import { formatDate, formatDateTime, remainingLabel, statusLabel } from './format';
import type { Client, Plan, Subscription } from './types';

const root = document.getElementById('app') as HTMLElement;
let selectedClientId: number | null = null;

type Child = Node | string;

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Record<string, string> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) node.setAttribute(key, value);
  node.append(...children);
  return node;
}

const errText = (e: unknown) => (e instanceof Error ? e.message : String(e));

function button(label: string, onClick: () => void | Promise<void>, disabled = false) {
  const b = el('button', { type: 'button' }, label);
  b.disabled = disabled;
  b.addEventListener('click', () => {
    void onClick();
  });
  return b;
}

function field(label: string, input: HTMLElement) {
  return el('label', {}, label, input);
}

function renderConnect(error = ''): void {
  const input = el('input', {
    type: 'text',
    placeholder: 'localhost:3000',
    value: api.getServer() ?? '',
  });
  const msg = el('p', { class: 'status error' }, error);
  const connect = button('Подключиться', async () => {
    try {
      const url = api.normalizeUrl(input.value);
      await api.checkHealth(url);
      api.setServer(url);
      await renderApp('Подключено к ' + url);
    } catch (e) {
      msg.textContent = errText(e);
    }
  });
  root.replaceChildren(
    el('h1', {}, 'Учёт посещений по абонементам'),
    el(
      'section',
      {},
      el('h2', {}, 'Адрес сервера'),
      el('p', {}, 'Укажите адрес запущенного сервера, например localhost:3000.'),
      field('Адрес', input),
      connect,
      msg,
    ),
  );
}

async function act(fn: () => Promise<unknown>, okText: string): Promise<void> {
  try {
    await fn();
    await renderApp(okText);
  } catch (e) {
    await renderApp(errText(e), true);
  }
}

function clientsSection(clients: Client[]): HTMLElement {
  const name = el('input', { type: 'text', placeholder: 'ФИО' });
  const phone = el('input', { type: 'text', placeholder: 'Телефон' });
  const select = el('select');
  select.append(el('option', { value: '' }, '— выберите клиента —'));
  for (const c of clients) {
    const option = el('option', { value: String(c.id) }, `${c.fullName} (№${c.id})`);
    if (c.id === selectedClientId) option.selected = true;
    select.append(option);
  }
  select.addEventListener('change', () => {
    selectedClientId = select.value ? Number(select.value) : null;
    void renderApp();
  });
  return el(
    'section',
    {},
    el('h2', {}, 'Клиенты'),
    el(
      'div',
      { class: 'row' },
      field('ФИО', name),
      field('Телефон', phone),
      button('Добавить клиента', () =>
        act(() => api.createClient(name.value, phone.value), 'Клиент добавлен'),
      ),
    ),
    field('Выбранный клиент', select),
  );
}

function plansSection(plans: Plan[]): HTMLElement {
  const name = el('input', { type: 'text', placeholder: 'Название' });
  const visits = el('input', { type: 'number', min: '1', placeholder: 'пусто = безлимит' });
  const days = el('input', { type: 'number', min: '1', placeholder: '30' });
  const price = el('input', { type: 'number', min: '0', placeholder: '0' });
  const list = el('ul');
  for (const p of plans) {
    const v = p.visits === null ? 'безлимит' : `${p.visits} посещ.`;
    list.append(el('li', {}, `${p.name}: ${v}, ${p.durationDays} дн., ${p.price}`));
  }
  return el(
    'section',
    {},
    el('h2', {}, 'Типы абонементов'),
    el(
      'div',
      { class: 'row' },
      field('Название', name),
      field('Посещений', visits),
      field('Срок, дней', days),
      field('Цена', price),
      button('Добавить тип', () =>
        act(
          () =>
            api.createPlan({
              name: name.value,
              visits: visits.value === '' ? null : Number(visits.value),
              durationDays: Number(days.value),
              price: Number(price.value),
            }),
          'Тип абонемента добавлен',
        ),
      ),
    ),
    list,
  );
}

function issueSection(plans: Plan[]): HTMLElement {
  const select = el('select');
  for (const p of plans) select.append(el('option', { value: String(p.id) }, p.name));
  return el(
    'section',
    {},
    el('h2', {}, 'Оформление абонемента'),
    selectedClientId === null
      ? el('p', {}, 'Сначала выберите клиента.')
      : el(
          'div',
          { class: 'row' },
          field('Тип абонемента', select),
          button(
            'Оформить',
            () =>
              act(
                () => api.createSubscription(selectedClientId as number, Number(select.value)),
                'Абонемент оформлен',
              ),
            plans.length === 0,
          ),
        ),
  );
}

function subscriptionCard(s: Subscription, plans: Plan[]): HTMLElement {
  const plan = plans.find((p) => p.id === s.planId);
  const history = el('ul', { class: 'history' });
  const showHistory = async () => {
    try {
      const visits = await api.listVisits(s.id);
      history.replaceChildren(
        ...(visits.length
          ? visits.map((v) => el('li', {}, formatDateTime(v.at)))
          : [el('li', {}, 'Посещений пока нет')]),
      );
    } catch (e) {
      history.replaceChildren(el('li', { class: 'error' }, errText(e)));
    }
  };
  return el(
    'article',
    { class: 'card' },
    el('h3', {}, `Абонемент №${s.id}: ${plan?.name ?? 'тип #' + s.planId}`),
    el('span', { class: 'badge ' + s.status }, statusLabel(s.status)),
    el(
      'p',
      {},
      `${remainingLabel(s.remaining)}. Срок: ${formatDate(s.startDate)} — ${formatDate(s.endDate)}`,
    ),
    el(
      'div',
      { class: 'row' },
      button(
        'Отметить посещение',
        () => act(() => api.registerVisit(s.id), 'Посещение учтено'),
        s.status !== 'active',
      ),
      s.frozen
        ? button('Разморозить', () =>
            act(() => api.unfreezeSubscription(s.id), 'Абонемент разморожен'),
          )
        : button('Заморозить', () =>
            act(() => api.freezeSubscription(s.id), 'Абонемент заморожен'),
          ),
      button('История', showHistory),
    ),
    history,
  );
}

export async function renderApp(info = '', isError = false): Promise<void> {
  let clients: Client[] = [];
  let plans: Plan[] = [];
  let subs: Subscription[] = [];
  try {
    [clients, plans] = await Promise.all([api.listClients(), api.listPlans()]);
    if (selectedClientId !== null) subs = await api.clientSubscriptions(selectedClientId);
  } catch (e) {
    renderConnect('Не удалось загрузить данные: ' + errText(e));
    return;
  }
  const status = el('p', { class: isError ? 'status error' : 'status' }, info);
  const subsBlock = el('section', {}, el('h2', {}, 'Абонементы клиента'));
  if (selectedClientId === null) subsBlock.append(el('p', {}, 'Клиент не выбран.'));
  else if (subs.length === 0) subsBlock.append(el('p', {}, 'У клиента нет абонементов.'));
  else subsBlock.append(...subs.map((s) => subscriptionCard(s, plans)));

  root.replaceChildren(
    el(
      'header',
      {},
      el('h1', {}, 'Учёт посещений по абонементам'),
      el('span', {}, 'Сервер: ' + (api.getServer() ?? '')),
      button('Сменить сервер', () => renderConnect()),
    ),
    status,
    clientsSection(clients),
    plansSection(plans),
    issueSection(plans),
    subsBlock,
  );
}

if (api.getServer()) void renderApp();
else renderConnect();

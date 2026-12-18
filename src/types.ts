export type Status = 'active' | 'expired' | 'exhausted' | 'frozen';

export interface Client {
  id: number;
  fullName: string;
  phone: string;
}

export interface Plan {
  id: number;
  name: string;
  visits: number | null;
  durationDays: number;
  price: number;
}

export interface Subscription {
  id: number;
  clientId: number;
  planId: number;
  startDate: string;
  endDate: string;
  remaining: number | null;
  frozen: boolean;
  status: Status;
}

export interface Visit {
  id: number;
  subscriptionId: number;
  at: string;
}

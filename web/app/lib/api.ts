'use client';
import { useCallback, useEffect, useState } from 'react';

type Summary = { total: number; filled: number; pending_review: number; average_score: number };
export type DashboardAssignmentItem = {
  id: number;
  kpi_name: string;
  status: string;
  score: number | null;
  note: string | null;
};
export type DashboardTeamRow = {
  employee: { id: number; name: string; position: string; department?: string };
  total_score: number;
  grade: string;
  status: string;
  kpi_count: number;
  assignments?: DashboardAssignmentItem[];
};
export type DashboardFeedback = {
  assignment_id: number;
  employee_id: number;
  employee_name: string;
  kpi_name: string;
  note: string;
  status: string;
  updated_at: string;
};
export type DashboardData = {
  period?: { id?: number; name: string; status: string };
  summary: Summary;
  distribution: Record<string, number>;
  team?: DashboardTeamRow[];
  todos?: { label: string; meta: string; assignment_id: number }[];
  feedbacks?: DashboardFeedback[];
};

const fallback: DashboardData = {
  period: { name: 'Q1 2026', status: 'ACTIVE' },
  summary: { total: 24, filled: 18, pending_review: 6, average_score: 82.6 },
  distribution: { A: 10, B: 7, C: 5, D: 2 },
  feedbacks: [],
};

export function useDashboard() {
  const [data, setData] = useState<DashboardData>(fallback);
  const [connected, setConnected] = useState(false);

  const reload = useCallback(() => {
    const token = localStorage.getItem('kpisys_token');
    if (!token) return;
    fetch(`${process.env.API_BASE}/dashboard`, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' } })
      .then((r) => { if (!r.ok) throw new Error('API unavailable'); return r.json(); })
      .then((payload) => { setData(payload); setConnected(true); })
      .catch(() => setConnected(false));
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return { data, connected, reload };
}

export function apiGet(url: string, token: string) {
  return fetch(url, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' } }).then((r) => {
    if (!r.ok) throw new Error('API error ' + r.status);
    return r.json();
  });
}

export async function apiWrite(url: string, method: 'POST' | 'PUT' | 'PATCH' | 'DELETE', body: unknown, token: string) {
  const response = await fetch(url, {
    method,
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/json', 'Content-Type': 'application/json' },
    body: method === 'DELETE' ? undefined : JSON.stringify(body),
  });
  const payload = response.status === 204 ? null : await response.json();
  if (!response.ok) throw new Error(payload?.message ?? 'Permintaan gagal');
  return payload;
}

export async function login(username: string, password: string) {
  const response = await fetch(`${process.env.API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.message ?? 'Login gagal');
  localStorage.setItem('kpisys_token', payload.token);
  localStorage.setItem('kpisys_user', JSON.stringify(payload.user));
  return payload;
}

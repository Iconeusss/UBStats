import { useCallback, useEffect, useRef, useState } from 'react';
import type { AublDataset, CubalDataset, CubalImportRow, LeagueId } from '../types/basketball';
import { loadInitialDatasets } from './dataService';

type Versions = { aubl: string; cubal: string; shared: string };
export interface ServiceStatus {
  admin: boolean;
  versions: Versions;
  busy: boolean;
  sharedCount: number;
  next: Partial<Record<LeagueId, string>>;
  coverage: { league: LeagueId; season: string; players: number; fixtures: number }[];
  history: { id: number; league: LeagueId; started: string; finished: string | null;
    result: 'running' | 'ok' | 'error'; message: string }[];
}

interface Snapshot {
  aubl: AublDataset;
  cubal: CubalDataset;
  shared: CubalImportRow[];
  versions: Versions;
}

const localService = ['localhost', '127.0.0.1'].includes(location.hostname)
  || /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname);

async function get<T>(path: string): Promise<T> {
  const res = await fetch('/api/v1/' + path, {cache: 'no-store', signal: AbortSignal.timeout(8000)});
  if (!res.ok || !res.headers.get('content-type')?.includes('application/json')) throw Error('数据服务不可用');
  return res.json();
}

export async function manage(path: string, body: object = {}) {
  const res = await fetch('/api/v1/' + path, {
    method: path === 'shared' ? 'PUT' : 'POST',
    headers: { 'Content-Type': 'application/json', 'X-UBStats-Admin': '1' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) {
    const detail = await res.json().catch(() => ({}));
    throw new Error(typeof detail.detail === 'string' ? detail.detail
      : res.status === 422 ? '请检查重复姓名、数字范围和日期格式'
      : res.status === 403 ? '仅限在主机管理页操作' : '操作失败，请检查数据服务');
  }
}

export function useDashboardData() {
  const [aublData, setAublData] = useState<AublDataset | null>(null);
  const [cubalData, setCubalData] = useState<CubalDataset | null>(null);
  const [shared, setShared] = useState<CubalImportRow[]>([]);
  const [service, setService] = useState<ServiceStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const versions = useRef<Versions | null>(null);
  const loaded = useRef(false);
  const sequence = useRef(0);
  const [tick, setTick] = useState(0);
  const refresh = useCallback(() => setTick(n => n + 1), []);

  useEffect(() => {
    let stopped = false;
    let timer: number;
    async function poll() {
      const current = ++sequence.current;
      const stale = () => stopped || current !== sequence.current;
      let wait = 20000;
      try {
        if (!localService) throw new Error('静态模式');
        const status = await get<ServiceStatus>('status');
        if (stale()) return;
        const v = versions.current;
        if (!v || v.aubl !== status.versions.aubl || v.cubal !== status.versions.cubal || v.shared !== status.versions.shared) {
          const payload = await get<Snapshot>('snapshot');
          if (stale()) return;
          if (!payload.aubl?.seasons || !payload.cubal?.teams || !Array.isArray(payload.shared)) throw Error('快照缺失');
          setAublData(payload.aubl);
          setCubalData(payload.cubal);
          setShared(payload.shared);
          versions.current = payload.versions;
          status.versions = payload.versions;
          loaded.current = true;
        }
        setService(status);
        if (status.busy) wait = 1800;
      } catch {
        if (stale()) return;
        setService(null);
        if (!loaded.current) {
          try {
            const {aubl, cubal} = await loadInitialDatasets();
            if (stale()) return;
            setAublData(aubl);
            setCubalData(cubal);
            loaded.current = true;
          } catch (err) {
            if (!stale()) setLoadError(err instanceof Error ? err.message : '数据加载失败');
          }
        }
      } finally {
        if (!stale()) {
          setLoading(false);
          if (loaded.current) setLoadError(null);
          if (localService) timer = window.setTimeout(poll, wait);
        }
      }
    }
    const wake = () => { if (!document.hidden) refresh(); };
    void poll();
    window.addEventListener('online', refresh);
    document.addEventListener('visibilitychange', wake);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      window.removeEventListener('online', refresh);
      document.removeEventListener('visibilitychange', wake);
    };
  }, [tick, refresh]);

  return { aublData, setAublData, cubalData, shared, loading, loadError, service, refresh };
}

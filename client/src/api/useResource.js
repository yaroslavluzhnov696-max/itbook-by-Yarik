import { useEffect, useState } from 'react';
import { useAuth } from '../store/auth.js';
import { api } from './client.js';

export function useResource(path) {
  const token = useAuth((s) => s.token);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState(null);
  const key = `${path}:${revision}`;

  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    api(path, { token, signal: controller.signal }).then(
      (data) => {
        if (!controller.signal.aborted) setResult({ key, token, data });
      },
      (error) => {
        if (!controller.signal.aborted) setResult({ key, token, error: error.message });
      },
    );
    return () => controller.abort();
  }, [path, token, key]);

  const current = path && result?.key === key && result.token === token ? result : null;
  return { data: current?.data, error: current?.error, loading: Boolean(path && !current), reload: () => setRevision((n) => n + 1) };
}

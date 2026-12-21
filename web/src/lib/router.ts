import { useEffect, useState } from 'react';
import type { View } from '../layout/AppShell';

/** Navegación mínima por URL, sin librerías. `replace` no agrega entrada al historial. */
export function navigate(path: string, opts: { replace?: boolean } = {}) {
  if (window.location.pathname !== path) {
    if (opts.replace) window.history.replaceState({}, '', path);
    else window.history.pushState({}, '', path);
  }
  window.dispatchEvent(new Event('popstate'));
}

export function usePath() {
  const [path, setPath] = useState(window.location.pathname);
  useEffect(() => {
    const h = () => setPath(window.location.pathname);
    window.addEventListener('popstate', h);
    return () => window.removeEventListener('popstate', h);
  }, []);
  return path;
}

/** Secciones fijas del espacio de trabajo y su ruta */
const SECTION_PATHS: Record<Exclude<View['kind'], 'vault'>, string> = {
  review: '/revision',
  users: '/usuarios',
  audit: '/auditoria',
  import: '/importar',
  groups: '/grupos',
  settings: '/empresa',
  platform: '/empresas',
};

export function viewToPath(v: View): string {
  if (v.kind === 'vault') return v.clientId === 'all' ? '/' : `/cliente/${encodeURIComponent(v.clientId)}`;
  return SECTION_PATHS[v.kind];
}

/** Vista que corresponde a una ruta; null si la ruta no existe */
export function pathToView(path: string): View | null {
  const p = path.length > 1 ? path.replace(/\/+$/, '') : path;
  if (p === '/') return { kind: 'vault', clientId: 'all' };
  const m = /^\/cliente\/([^/]+)$/.exec(p);
  if (m) return { kind: 'vault', clientId: decodeURIComponent(m[1]) };
  for (const [kind, sp] of Object.entries(SECTION_PATHS)) if (sp === p) return { kind } as View;
  return null;
}

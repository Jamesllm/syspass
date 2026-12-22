import { useCallback, useEffect, useMemo, useState } from 'react';
import { useToast } from './components';
import { useIdle } from './hooks';
import { AppShell, type View } from './layout/AppShell';
import { api, errorText, setUnauthorizedHandler } from './lib/api';
import { applyAccent, applyTitle } from './lib/brand';
import { blockScriptedInput, isAutomatedBrowser } from './lib/automation';
import { navigate, pathToView, usePath, viewToPath } from './lib/router';
import { accountIssues, can, type Account, type AppConfig, type AppMode, type Client, type Org, type Resource, type User, type Vault } from './lib/types';
import { AccountModal } from './views/AccountModal';
import { AddAccountsModal } from './views/AddAccountsModal';
import { AuditView } from './views/AuditView';
import { ExportModal } from './views/ExportModal';
import { GroupsView } from './views/GroupsView';
import { ChangePasswordModal, ForcedPasswordChange, Login, Register, UnsupportedBrowser } from './views/Auth';
import { ClientModal } from './views/ClientModal';
import { ImportView } from './views/ImportView';
import { OrgSettingsView } from './views/OrgSettingsView';
import { OrgsView } from './views/OrgsView';
import { ResourceSheet } from './views/ResourceSheet';
import { ReviewView } from './views/ReviewView';
import { UpdatesModal, type SystemInfo, type UpdatesInfo } from './views/UpdatesModal';
import { UsersView } from './views/UsersView';
import { VaultView, type ExportScope } from './views/VaultView';

/** Última versión cuyas novedades ya vio este navegador */
const SEEN_KEY = 'sp_seen_version';
const readSeen = () => { try { return localStorage.getItem(SEEN_KEY); } catch { return null; } };
const writeSeen = (v: string) => { try { localStorage.setItem(SEEN_KEY, v); } catch { /* sin almacenamiento */ } };
const newer = (a: string, b: string) => {
  const pa = a.split('.').map(Number), pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0);
  return false;
};

type Session = { user: User; org: Org; mode: AppMode; idleMinutes: number };
type AuthState = { status: 'loading' } | { status: 'out' } | ({ status: 'in' } & Session);

export default function App() {
  const [automated] = useState(isAutomatedBrowser);
  return automated ? <UnsupportedBrowser /> : <Main />;
}

function Main() {
  const [auth, setAuth] = useState<AuthState>({ status: 'loading' });
  const [config, setConfig] = useState<AppConfig | null>(null);
  const path = usePath();

  // Modo de la instalación (una empresa o multiempresa) y marca para el login
  useEffect(() => {
    api<AppConfig>('/api/public/config').then(setConfig).catch(() => setConfig({ mode: 'multi', org: null }));
  }, []);

  const refreshMe = useCallback(async () => {
    try {
      const r = await api<Session>('/api/auth/me');
      setAuth({ status: 'in', ...r });
    } catch {
      setAuth({ status: 'out' });
    }
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => setAuth({ status: 'out' }));
    refreshMe();
  }, [refreshMe]);

  // La marca de la empresa (color y título) acompaña a la sesión
  const org = auth.status === 'in' ? auth.org : null;
  useEffect(() => {
    applyAccent(org?.accent ?? null);
    applyTitle(org?.name);
  }, [org]);

  const logout = useCallback(async () => {
    await api('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setAuth({ status: 'out' });
  }, []);

  // Con sesión iniciada, /registro no aplica (las demás rutas son páginas del espacio de trabajo)
  useEffect(() => { if (auth.status === 'in' && path === '/registro') navigate('/', { replace: true }); }, [auth.status, path]);

  if (auth.status === 'loading' || (auth.status === 'out' && !config)) return <div className="loading">Cargando…</div>;
  if (auth.status === 'out') {
    // En modo una sola empresa no hay registro público
    return path === '/registro' && config!.mode === 'multi'
      ? <Register onRegistered={refreshMe} />
      : <Login config={config!} onLogin={refreshMe} />;
  }
  if (auth.user.mustChange) return <ForcedPasswordChange user={auth.user} onDone={refreshMe} onLogout={logout} />;
  return (
    <Workspace
      user={auth.user}
      org={auth.org}
      mode={auth.mode}
      idleMinutes={auth.idleMinutes}
      onLogout={logout}
      onOrgChange={(o) => setAuth({ ...auth, org: o })}
    />
  );
}

function Workspace({ user, org, mode, idleMinutes, onLogout, onOrgChange }: {
  user: User; org: Org; mode: AppMode; idleMinutes: number; onLogout: () => void; onOrgChange: (o: Org) => void;
}) {
  const toast = useToast();
  const [vault, setVault] = useState<Vault | null>(null);
  // La página actual vive en la URL: sobrevive a recargas y funciona con atrás/adelante
  const path = usePath();
  const view: View = pathToView(path) ?? { kind: 'vault', clientId: 'all' };
  const [editing, setEditing] = useState<Resource | 'new' | null>(null);
  const [newGroupId, setNewGroupId] = useState<string | undefined>();
  const [accountModal, setAccountModal] = useState<{ account: Account; resource: Resource } | null>(null);
  const [exportScope, setExportScope] = useState<ExportScope | null>(null);
  const [addingTo, setAddingTo] = useState<Resource | null>(null);
  const [clientModal, setClientModal] = useState<Client | 'new' | null>(null);
  const [pwModal, setPwModal] = useState(false);
  const [sys, setSys] = useState<SystemInfo | null>(null);
  const [updates, setUpdates] = useState<UpdatesInfo | null>(null);
  const [about, setAbout] = useState<'about' | 'whatsnew' | null>(null);
  const isAdmin = user.role === 'admin';

  useIdle(idleMinutes, onLogout);
  // Dentro de la app, lo que un script escriba o pulse se ignora (el login queda libre para los gestores de contraseñas)
  useEffect(() => blockScriptedInput(), []);

  const checkUpdates = useCallback(() => {
    api<UpdatesInfo>('/api/system/updates').then(setUpdates).catch(() => {});
  }, []);

  // Versión instalada; novedades una vez por versión nueva; ¿hay actualización?
  useEffect(() => {
    api<SystemInfo>('/api/system/info').then((info) => {
      setSys(info);
      const seen = readSeen();
      if (seen && newer(info.version, seen)) setAbout('whatsnew');
      else writeSeen(info.version);
      if (info.canUpdate) checkUpdates();
    }).catch(() => {});
  }, [checkUpdates]);

  const load = useCallback(async () => {
    try { setVault(await api<Vault>('/api/vault')); } catch (e) { toast(errorText(e), 'err'); }
  }, [toast]);
  useEffect(() => { load(); }, [load]);

  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of vault?.resources ?? []) m.set(r.clientId, (m.get(r.clientId) ?? 0) + 1);
    return m;
  }, [vault]);
  const issueCount = useMemo(() => {
    const priority = new Set((vault?.labels ?? []).filter((l) => l.priority).map((l) => l.id));
    return (vault?.resources ?? []).reduce(
      (n, r) => n + r.accounts.filter((a) => accountIssues(a).any || (!!a.labelId && priority.has(a.labelId))).length, 0);
  }, [vault]);

  // Ruta inexistente, sin permiso o cliente que ya no existe: volver a la bóveda
  const allowed = (() => {
    switch (view.kind) {
      case 'vault': return view.clientId === 'all' || !vault || vault.clients.some((c) => c.id === view.clientId);
      case 'review': return true;
      case 'users': case 'audit': case 'settings': return isAdmin;
      case 'import': return can(user, 'import');
      case 'groups': return can(user, 'groups.manage');
      case 'platform': return isAdmin && org.isPlatform && mode === 'multi';
    }
  })();
  const valid = !!pathToView(path) && allowed;
  useEffect(() => { if (!valid) navigate('/', { replace: true }); }, [valid]);

  const go = (v: View) => { navigate(viewToPath(v)); window.scrollTo({ top: 0 }); };
  const currentClientId = view.kind === 'vault' && view.clientId !== 'all' ? view.clientId : null;

  return (
    <AppShell
      user={user}
      org={org}
      mode={mode}
      version={sys?.version ?? null}
      updateAvailable={!!updates?.updateAvailable}
      onOpenAbout={() => { if (sys?.canUpdate) checkUpdates(); setAbout('about'); }}
      clients={vault?.clients ?? []}
      counts={counts}
      totalResources={vault?.resources.length ?? 0}
      issueCount={issueCount}
      view={view}
      onNavigate={go}
      onNewClient={() => setClientModal('new')}
      onChangePassword={() => setPwModal(true)}
      onLogout={onLogout}
    >
      {!vault ? <div className="muted">Cargando bóveda…</div> : (
        <>
          {view.kind === 'vault' && (
            <VaultView
              key={view.clientId}
              vault={vault}
              user={user}
              counts={counts}
              clientId={view.clientId}
              onSelectClient={(id) => go({ kind: 'vault', clientId: id })}
              onNewClient={() => setClientModal('new')}
              onEdit={(r, groupId) => { setNewGroupId(groupId); setEditing(r ?? 'new'); }}
              onEditClient={setClientModal}
              onEditAccount={(account, resource) => setAccountModal({ account, resource })}
              onAddAccounts={setAddingTo}
              onExport={setExportScope}
              onChanged={load}
            />
          )}
          {view.kind === 'review' && <ReviewView vault={vault} user={user} onChanged={load} onEditAccount={(account, resource) => setAccountModal({ account, resource })} />}
          {view.kind === 'users' && isAdmin && <UsersView clients={vault.clients} meId={user.id} />}
          {view.kind === 'audit' && isAdmin && <AuditView />}
          {view.kind === 'import' && can(user, 'import') && <ImportView onImported={load} />}
          {view.kind === 'groups' && can(user, 'groups.manage') && <GroupsView vault={vault} onChanged={load} />}
          {view.kind === 'settings' && isAdmin && <OrgSettingsView org={org} mode={mode} onSaved={onOrgChange} />}
          {view.kind === 'platform' && isAdmin && org.isPlatform && mode === 'multi' && <OrgsView />}
        </>
      )}

      {editing && vault && (
        <ResourceSheet
          key={editing === 'new' ? 'new' : editing.id}
          resource={editing === 'new' ? null : editing}
          clients={vault.clients}
          groups={vault.groups}
          defaultClientId={currentClientId}
          defaultGroupId={newGroupId}
          user={user}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); load(); }}
        />
      )}
      {clientModal && (
        <ClientModal
          client={clientModal === 'new' ? null : clientModal}
          resourceCount={clientModal === 'new' ? 0 : counts.get(clientModal.id) ?? 0}
          onClose={() => setClientModal(null)}
          onSaved={(id, deleted) => {
            setClientModal(null);
            load();
            go({ kind: 'vault', clientId: deleted || !id ? 'all' : id });
          }}
        />
      )}
      {pwModal && <ChangePasswordModal onClose={() => setPwModal(false)} />}
      {accountModal && (
        <AccountModal
          key={accountModal.account.id}
          account={accountModal.account}
          resource={accountModal.resource}
          labels={vault?.labels ?? []}
          user={user}
          onClose={() => setAccountModal(null)}
          onSaved={() => { setAccountModal(null); load(); }}
        />
      )}
      {addingTo && (
        <AddAccountsModal key={addingTo.id} resource={addingTo} onClose={() => setAddingTo(null)} onSaved={() => { setAddingTo(null); load(); }} />
      )}
      {exportScope && vault && <ExportModal scope={exportScope} vault={vault} user={user} onClose={() => setExportScope(null)} />}
      {about && sys && (
        <UpdatesModal
          info={sys}
          updates={updates}
          whatsNew={about === 'whatsnew'}
          onClose={() => { writeSeen(sys.version); setAbout(null); }}
        />
      )}
    </AppShell>
  );
}

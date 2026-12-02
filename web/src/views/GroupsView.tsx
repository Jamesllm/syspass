import { useState, type CSSProperties, type FormEvent } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { Button, Checkbox, ColorPicker, Confirm, Field, FormError, IconButton, Input, Modal, PageHeader, Panel, Select, useToast } from '../components';
import { useAction } from '../hooks';
import { api, errorText } from '../lib/api';
import { labelVars } from '../lib/brand';
import { cx, plural } from '../lib/format';
import { GROUP_COLORS, LABEL_COLORS, type Group, type Label, type Vault } from '../lib/types';

/** Grupos para ordenar los recursos (VPN, NAS, AnyDesk…) y etiquetas para marcar las cuentas */
export function GroupsView({ vault, onChanged }: { vault: Vault; onChanged: () => void }) {
  const [editing, setEditing] = useState<Group | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Group | null>(null);
  const [editingLabel, setEditingLabel] = useState<Label | 'new' | null>(null);
  const [deletingLabel, setDeletingLabel] = useState<Label | null>(null);
  const toast = useToast();

  async function removeLabel(l: Label) {
    setDeletingLabel(null);
    try {
      await api(`/api/labels/${l.id}`, { method: 'DELETE' });
      toast('Etiqueta eliminada');
      onChanged();
    } catch (e) {
      toast(errorText(e), 'err');
    }
  }

  return (
    <>
      <PageHeader
        title="Grupos y etiquetas"
        meta="Los grupos ordenan los recursos; las etiquetas marcan cuentas por cambiar o verificar"
        actions={(
          <>
            <Button icon={Plus} onClick={() => setEditingLabel('new')}>Nueva etiqueta</Button>
            <Button variant="primary" icon={Plus} onClick={() => setEditing('new')}>Nuevo grupo</Button>
          </>
        )}
      />
      <div className="groups-grid">
      <Panel title="Grupos" meta="Para los recursos">
        <ul className="group-list">
          {vault.groups.map((g) => (
            <li key={g.id}>
              <span className="led-lg" style={{ background: g.color }} aria-hidden />
              <span className="name">{g.name}</span>
              <span className="muted small">{plural(g.resourceCount, 'recurso', 'recursos')}</span>
              <IconButton icon={Pencil} label={`Editar ${g.name}`} onClick={() => setEditing(g)} />
              <IconButton icon={Trash2} label={`Eliminar ${g.name}`} onClick={() => setDeleting(g)} disabled={vault.groups.length <= 1} />
            </li>
          ))}
        </ul>
      </Panel>
      <Panel title="Etiquetas" meta="Para las cuentas">
        {vault.labels.length === 0 ? <p className="sec panel-pad">Todavía no hay etiquetas</p> : (
          <ul className="group-list labels">
            {vault.labels.map((l) => (
              <li key={l.id}>
                <span className="name">
                  <span className={cx('label-pill', l.priority ? 'solid' : 'soft')} style={labelVars(l.color) as CSSProperties}><span className="txt">{l.name}</span></span>
                </span>
                <span className="muted small">{l.priority ? 'Prioridad · ' : ''}{plural(l.accountCount, 'cuenta', 'cuentas')}</span>
                <IconButton icon={Pencil} label={`Editar ${l.name}`} onClick={() => setEditingLabel(l)} />
                <IconButton icon={Trash2} label={`Eliminar ${l.name}`} onClick={() => setDeletingLabel(l)} />
              </li>
            ))}
          </ul>
        )}
      </Panel>
      </div>
      {editingLabel && (
        <LabelModal label={editingLabel === 'new' ? null : editingLabel} onClose={() => setEditingLabel(null)}
          onSaved={() => { setEditingLabel(null); onChanged(); }} />
      )}
      {deletingLabel && (
        <Confirm title="Eliminar etiqueta" action="Eliminar etiqueta"
          text={<>Se eliminará <strong>{deletingLabel.name}</strong>.{deletingLabel.accountCount > 0 && <> {plural(deletingLabel.accountCount, 'cuenta quedará', 'cuentas quedarán')} sin etiqueta.</>}</>}
          onCancel={() => setDeletingLabel(null)} onConfirm={() => removeLabel(deletingLabel)} />
      )}
      {editing && <GroupModal group={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); onChanged(); }} />}
      {deleting && (
        <DeleteGroupModal group={deleting} groups={vault.groups} onClose={() => setDeleting(null)} onDone={() => { setDeleting(null); onChanged(); }} />
      )}
    </>
  );
}

function GroupModal({ group, onClose, onSaved }: { group: Group | null; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const { run, busy, error } = useAction();
  const [name, setName] = useState(group?.name ?? '');
  const [color, setColor] = useState(group?.color ?? GROUP_COLORS[0]);

  function save(e: FormEvent) {
    e.preventDefault();
    run(async () => {
      if (group) await api(`/api/groups/${group.id}`, { method: 'PUT', body: { name, color } });
      else await api('/api/groups', { body: { name, color } });
      toast(group ? 'Grupo actualizado' : 'Grupo creado');
      onSaved();
    });
  }

  return (
    <Modal title={group ? 'Editar grupo' : 'Nuevo grupo'} onClose={onClose}>
      <form className="stack" onSubmit={save}>
        <Field label="Nombre">
          <Input required maxLength={60} autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="AnyDesk" />
        </Field>
        <ColorPicker label="Color del LED" value={color} colors={GROUP_COLORS} onChange={(c) => c && setColor(c)} />
        <FormError>{error}</FormError>
        <div className="modal-actions">
          <Button onClick={onClose}>Cancelar</Button>
          <Button type="submit" variant="primary" loading={busy}>Guardar</Button>
        </div>
      </form>
    </Modal>
  );
}

function LabelModal({ label, onClose, onSaved }: { label: Label | null; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const { run, busy, error } = useAction();
  const [name, setName] = useState(label?.name ?? '');
  const [color, setColor] = useState(label?.color ?? LABEL_COLORS[0]);
  const [priority, setPriority] = useState(label?.priority ?? true);

  function save(e: FormEvent) {
    e.preventDefault();
    run(async () => {
      const body = { name, color, priority };
      if (label) await api(`/api/labels/${label.id}`, { method: 'PUT', body });
      else await api('/api/labels', { body });
      toast(label ? 'Etiqueta actualizada' : 'Etiqueta creada');
      onSaved();
    });
  }

  return (
    <Modal title={label ? 'Editar etiqueta' : 'Nueva etiqueta'} onClose={onClose}>
      <form className="stack" onSubmit={save}>
        <Field label="Nombre">
          <Input required maxLength={40} autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Contraseña incorrecta" />
        </Field>
        <ColorPicker label="Color" value={color} colors={LABEL_COLORS} onChange={(c) => c && setColor(c)} allowCustom />
        <div className="field">
          <Checkbox label="Es prioridad de cambio o verificación" checked={priority} onChange={(e) => setPriority(e.target.checked)} />
          <small className="hint">La cuenta se resalta y sale primero en Revisión</small>
        </div>
        <FormError>{error}</FormError>
        <div className="modal-actions">
          <Button onClick={onClose}>Cancelar</Button>
          <Button type="submit" variant="primary" loading={busy}>Guardar</Button>
        </div>
      </form>
    </Modal>
  );
}

function DeleteGroupModal({ group, groups, onClose, onDone }: { group: Group; groups: Group[]; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const { run, busy, error } = useAction();
  const others = groups.filter((g) => g.id !== group.id);
  const [moveTo, setMoveTo] = useState(others.find((g) => g.name === 'Otro')?.id ?? others[0]?.id ?? '');

  function remove() {
    run(async () => {
      await api(`/api/groups/${group.id}${group.resourceCount ? `?moveTo=${moveTo}` : ''}`, { method: 'DELETE' });
      toast('Grupo eliminado');
      onDone();
    });
  }

  return (
    <Modal title={`Eliminar ${group.name}`} onClose={onClose}>
      <div className="stack">
        {group.resourceCount > 0 ? (
          <Field label={`Sus ${plural(group.resourceCount, 'recurso', 'recursos')} pasan al grupo`}>
            <Select value={moveTo} onChange={(e) => setMoveTo(e.target.value)} options={others.map((g) => ({ value: g.id, label: g.name }))} />
          </Field>
        ) : <p>El grupo no tiene recursos.</p>}
        <FormError>{error}</FormError>
        <div className="modal-actions">
          <Button onClick={onClose}>Cancelar</Button>
          <Button variant="primary" loading={busy} onClick={remove}>Eliminar grupo</Button>
        </div>
      </div>
    </Modal>
  );
}

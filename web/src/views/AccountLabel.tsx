import { useEffect, useState, type CSSProperties } from 'react';
import { Tag } from 'lucide-react';
import { useToast } from '../components';
import { api, errorText } from '../lib/api';
import { labelVars } from '../lib/brand';
import { cx } from '../lib/format';
import type { Account, Label } from '../lib/types';

/**
 * Etiqueta de una cuenta. Con permiso de editar se cambia ahí mismo:
 * el <select> nativo va transparente encima de la píldora (en el móvil abre el selector del teléfono).
 */
export function AccountLabel({ account: a, labels, canEdit, onChanged }: {
  account: Account;
  labels: Label[];
  canEdit: boolean;
  onChanged: () => void;
}) {
  const toast = useToast();
  const [value, setValue] = useState(a.labelId);
  useEffect(() => setValue(a.labelId), [a.labelId]);
  const current = labels.find((l) => l.id === value);

  async function change(next: string | null) {
    const prev = value;
    setValue(next);
    try {
      await api(`/api/accounts/${a.id}/label`, { method: 'PUT', body: { labelId: next } });
      onChanged();
    } catch (e) {
      setValue(prev);
      toast(errorText(e), 'err');
    }
  }

  if (!current && (!canEdit || labels.length === 0)) return null;
  const className = cx('label-pill', current ? (current.priority ? 'solid' : 'soft') : 'unset');
  const style = labelVars(current?.color) as CSSProperties | undefined;
  if (!canEdit) return <span className={className} style={style}><span className="txt">{current!.name}</span></span>;

  return (
    <label className={cx(className, 'pick')} style={style} title={current ? `${current.name} · clic para cambiar` : 'Poner una etiqueta'}>
      {!current && <Tag size={13} strokeWidth={1.5} />}
      <span className="txt" aria-hidden>{current?.name ?? 'Etiqueta'}</span>
      <select aria-label={`Etiqueta de ${a.username || a.role || 'la cuenta'}`} value={value ?? ''} onChange={(e) => change(e.target.value || null)}>
        <option value="">Sin etiqueta</option>
        {labels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
      </select>
    </label>
  );
}

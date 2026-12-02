import { cx } from '../lib/format';

/** Muestras de color; opcionalmente con "sin color" y con un color a elección. */
export function ColorPicker({ label, value, colors, onChange, allowNone, allowCustom, hint }: {
  label: string;
  value: string | null;
  colors: string[];
  onChange: (color: string | null) => void;
  allowNone?: boolean;
  allowCustom?: boolean;
  hint?: string;
}) {
  const custom = !!value && !colors.includes(value);
  return (
    <div className="field">
      <span>{label}</span>
      <div className="swatches" role="radiogroup" aria-label={label}>
        {allowNone && (
          <button type="button" role="radio" aria-checked={!value} title="Sin color" aria-label="Sin color"
            className={cx('swatch small none', !value && 'on')} onClick={() => onChange(null)} />
        )}
        {colors.map((c) => (
          <button key={c} type="button" role="radio" aria-checked={value === c} aria-label={c}
            className={cx('swatch small', value === c && 'on')} style={{ background: c }} onClick={() => onChange(c)} />
        ))}
        {allowCustom && (
          <label className={cx('swatch small custom', custom && 'on')} title="Otro color" style={custom ? { background: value } : undefined}>
            <input type="color" value={value ?? '#4f86c6'} onChange={(e) => onChange(e.target.value)} aria-label="Elegir otro color" />
          </label>
        )}
      </div>
      {hint && <small className="hint">{hint}</small>}
    </div>
  );
}

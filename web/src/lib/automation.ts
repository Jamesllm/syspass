/**
 * SysPass es para personas. Aquí se detectan los navegadores manejados por
 * automatización y se ignora lo que un script intente escribir o pulsar en la app.
 */

/** Navegador controlado por Selenium, Playwright, Puppeteer o similares */
export function isAutomatedBrowser(): boolean {
  try {
    if (navigator.webdriver) return true;
    if (/HeadlessChrome|PhantomJS/i.test(navigator.userAgent)) return true;
    const w = window as unknown as Record<string, unknown>;
    const markers = ['__playwright__binding__', '__pwInitScripts', '__nightmare', '_phantom', 'callPhantom', 'domAutomation', 'domAutomationController'];
    if (markers.some((k) => k in w)) return true;
    if (document.documentElement.hasAttribute('webdriver')) return true;
    // Rastro que deja chromedriver en document y window
    if ([...Object.keys(window), ...Object.keys(document)].some((k) => /^\$?cdc_|^\$wdc_/.test(k))) return true;
  } catch { /* si algo falla, no se bloquea */ }
  return false;
}

type Field = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
const isField = (el: EventTarget | null): el is Field =>
  el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement;

/** React guarda en cada campo el último valor que conoce */
type Tracked = Field & { _valueTracker?: { getValue(): string } };

const GUARDED = ['beforeinput', 'input', 'change', 'click', 'keydown', 'keypress', 'keyup'] as const;

/**
 * Ignora los eventos generados por scripts (isTrusted = false): un script no
 * puede rellenar campos, marcar casillas ni pulsar botones. Lo que escribe una
 * persona, el autorrellenado del navegador y el pegado siguen funcionando.
 * Devuelve la función para quitar la protección.
 */
export function blockScriptedInput(): () => void {
  // Último valor que puso una persona, para deshacer lo que cambie un script
  const lastHuman = new WeakMap<Field, string>();
  const valueOf = (el: Field) => (el instanceof HTMLInputElement && (el.type === 'checkbox' || el.type === 'radio') ? String(el.checked) : el.value);

  const remember = (e: Event) => {
    if (e.isTrusted && isField(e.target)) lastHuman.set(e.target, valueOf(e.target));
  };

  const restore = (el: Field) => {
    const prev = lastHuman.get(el) ?? (el as Tracked)._valueTracker?.getValue();
    if (prev === undefined) return;
    if (el instanceof HTMLInputElement && (el.type === 'checkbox' || el.type === 'radio')) el.checked = prev === 'true';
    else el.value = prev;
  };

  const guard = (e: Event) => {
    if (e.isTrusted) return;
    e.stopImmediatePropagation();
    if (e.cancelable) e.preventDefault();
    if (isField(e.target) && (e.type === 'input' || e.type === 'change')) restore(e.target);
  };

  window.addEventListener('focusin', remember, true);
  for (const t of GUARDED) window.addEventListener(t, guard, true);
  // Después de que React procese el cambio de una persona
  window.addEventListener('input', remember);
  window.addEventListener('change', remember);
  return () => {
    window.removeEventListener('focusin', remember, true);
    for (const t of GUARDED) window.removeEventListener(t, guard, true);
    window.removeEventListener('input', remember);
    window.removeEventListener('change', remember);
  };
}

import { randomBytes, timingSafeEqual } from 'node:crypto';
import svgCaptcha from 'svg-captcha';
import { HttpError } from './auth.js';

/**
 * CAPTCHA propio para el login y el registro: el servidor dibuja un código
 * (las letras van como trazos, no como texto) y lo guarda en memoria.
 * Cada desafío vale una sola vez y caduca a los 5 minutos.
 */

const TTL_MS = 5 * 60 * 1000;
const MAX_PENDING = 20_000;
/** Sin caracteres que se confunden (0/O, 1/l/I) */
const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

const pending = new Map<string, { answer: string; expires: number }>();

function purge() {
  const now = Date.now();
  for (const [id, c] of pending) if (c.expires < now) pending.delete(id);
  // Si aun así hay demasiados, se descartan los más viejos
  while (pending.size >= MAX_PENDING) pending.delete(pending.keys().next().value!);
}

export function createCaptcha(): { id: string; svg: string } {
  purge();
  const c = svgCaptcha.create({ size: 5, charPreset: ALPHABET, noise: 3, color: false, width: 180, height: 60, fontSize: 56 });
  const id = randomBytes(18).toString('base64url');
  pending.set(id, { answer: c.text.toLowerCase(), expires: Date.now() + TTL_MS });
  return { id, svg: c.data };
}

/** Comprueba la respuesta y consume el desafío (acierte o no). Lanza 400 si no coincide. */
export function verifyCaptcha(id: string | undefined, answer: string | undefined) {
  if (!id || !answer?.trim()) throw new HttpError(400, 'Escribe el código de la imagen', 'captcha');
  const c = pending.get(id);
  pending.delete(id);
  if (!c || c.expires < Date.now()) throw new HttpError(400, 'El código de la imagen caducó, escribe el nuevo', 'captcha');
  const given = Buffer.from((answer ?? '').trim().toLowerCase());
  const want = Buffer.from(c.answer);
  if (given.length !== want.length || !timingSafeEqual(given, want)) throw new HttpError(400, 'El código de la imagen no coincide', 'captcha');
}

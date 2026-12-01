import { CONFIG } from '../config.js';

export function guardarPartida(estado) {
  try {
    const datos = JSON.stringify(estado);
    window.localStorage.setItem(CONFIG.STORAGE_KEY, datos);
    return { ok: true, error: null };
  } catch (err) {
    return { ok: false, error: 'Guardado no disponible en este navegador.' };
  }
}

export function cargarPartida() {
  try {
    const raw = window.localStorage.getItem(CONFIG.STORAGE_KEY);
    if (!raw) return { ok: true, datos: null, error: null };
    return { ok: true, datos: JSON.parse(raw), error: null };
  } catch (err) {
    return { ok: false, datos: null, error: 'No se pudo leer el guardado.' };
  }
}

export function hayPartidaGuardada() {
  try {
    return Boolean(window.localStorage.getItem(CONFIG.STORAGE_KEY));
  } catch (err) {
    return false;
  }
}

export function limpiarPartida() {
  try {
    window.localStorage.removeItem(CONFIG.STORAGE_KEY);
    return { ok: true };
  } catch (err) {
    return { ok: false };
  }
}

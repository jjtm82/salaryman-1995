let ctx = null;
let silenciado = false;

export function initAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return;
  }
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) {
      ctx = new AudioCtx();
    }
  } catch {
    ctx = null;
  }
}

export function setSilenciado(valor) {
  silenciado = Boolean(valor);
}

export function estaSilenciado() {
  return silenciado;
}

function tono(freq, duracion, tipo = 'square', ganancia = 0.05) {
  if (silenciado || !ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = tipo;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(ganancia, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duracion);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duracion);
  } catch {
    // Ignorar errores de audio en entornos restringidos
  }
}

export function playBeep() {
  tono(880, 0.05, 'square', 0.03);
}

export function playKey() {
  tono(520, 0.03, 'square', 0.025);
}

export function playStamp() {
  if (silenciado || !ctx) return;
  tono(120, 0.11, 'triangle', 0.14);
  setTimeout(() => tono(85, 0.08, 'sine', 0.1), 20);
}

export function playFax() {
  tono(1100, 0.08, 'square', 0.03);
  setTimeout(() => tono(1320, 0.1, 'square', 0.03), 90);
}

export function playError() {
  tono(220, 0.14, 'sawtooth', 0.05);
}

export function playSuccess() {
  tono(660, 0.07, 'square', 0.04);
  setTimeout(() => tono(880, 0.1, 'square', 0.04), 80);
}

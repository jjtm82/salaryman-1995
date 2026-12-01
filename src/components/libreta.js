import { TEXTOS } from '../data/textos.js';
import { playBeep } from '../engine/audio.js';

export function abrirLibretaCultural(estado, onCerrar) {
  const existente = document.getElementById('modal-libreta');
  if (existente) existente.remove();

  const overlay = document.createElement('div');
  overlay.id = 'modal-libreta';
  overlay.className = 'pc98-modal-overlay';

  const tarjetas = estado.libreta
    .map((id) => TEXTOS.tarjetasCulturales[id])
    .filter(Boolean);

  overlay.innerHTML = `
    <div class="pc98-modal pc98-panel" role="dialog" aria-modal="true" aria-label="Libreta cultural">
      <div class="pc98-modal-header">
        <span>LIBRETA CULTURAL (${tarjetas.length}/24)</span>
        <button type="button" class="pc98-btn pc98-btn-sm" data-cerrar>Cerrar</button>
      </div>
      <div class="pc98-libreta-grid">
        ${tarjetas
          .map(
            (t) => `
          <article class="pc98-tarjeta-cultural">
            <div class="pc98-tarjeta-top">
              <strong>${t.romaji}</strong>
              <span class="pc98-kanji">${t.kanji}</span>
              <span class="pc98-hora-tag">${t.hora}</span>
            </div>
            <p>${t.texto}</p>
          </article>
        `
          )
          .join('')}
      </div>
    </div>
  `;

  const cerrar = () => {
    playBeep();
    overlay.remove();
    if (onCerrar) onCerrar();
  };

  overlay.querySelector('[data-cerrar]').addEventListener('click', cerrar);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) cerrar();
  });

  document.body.appendChild(overlay);
}

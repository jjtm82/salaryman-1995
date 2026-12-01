import './styles/pc98.css';
import { CONFIG } from './config.js';
import { TEXTOS } from './data/textos.js';
import { ESCENAS } from './data/escenas.js';
import { crearEstadoInicial } from './engine/state.js';
import { guardarPartida, cargarPartida, hayPartidaGuardada } from './engine/storage.js';
import { initAudio, playBeep, setSilenciado, estaSilenciado } from './engine/audio.js';
import { abrirLibretaCultural } from './components/libreta.js';
import { montarMinijuegoFaxes } from './minigames/faxes.js';
import oficina0900Url from './assets/img/oficina_0900.png';

const FONDOS = {
  oficina_0900: oficina0900Url,
};

const RETRATOS_COLOR = {
  kenji: { fondo: '#223355', etiqueta: 'Kenji' },
  suzuki: { fondo: '#332244', etiqueta: 'Suzuki' },
  ishida: { fondo: '#224433', etiqueta: 'Ishida' },
  morita: { fondo: '#443322', etiqueta: 'Kachō' },
};

let estado = crearEstadoInicial();
let limpiarMinijuegoActual = null;
let dialogoCola = [];
let dialogoActual = null;
let typewriterTimer = null;
let textoVisibleCount = 0;
let textoPlanoActual = '';

const root = document.getElementById('app');

function limpiarTimers() {
  if (typewriterTimer) {
    window.clearInterval(typewriterTimer);
    typewriterTimer = null;
  }
  if (limpiarMinijuegoActual) {
    limpiarMinijuegoActual();
    limpiarMinijuegoActual = null;
  }
}

function mostrarErrorFatal(mensaje) {
  limpiarTimers();
  root.innerHTML = `
    <div class="pc98-frame">
      <div class="pc98-panel">
        <h2>${TEXTOS.ui.errorFatalTitulo}</h2>
        <p>${TEXTOS.ui.errorFatalTexto}</p>
        <p><small>${mensaje || ''}</small></p>
        <button type="button" class="pc98-btn pc98-btn-primary" data-volver-titulo>${TEXTOS.ui.volverTitulo}</button>
      </div>
    </div>
  `;
  root.querySelector('[data-volver-titulo]').addEventListener('click', () => {
    estado = crearEstadoInicial();
    render();
  });
}

window.addEventListener('error', (e) => {
  mostrarErrorFatal(e.message);
});

window.addEventListener('unhandledrejection', (e) => {
  mostrarErrorFatal(e.reason ? String(e.reason) : 'Promesa rechazada');
});

function guardarSeguro() {
  const res = guardarPartida(estado);
  estado.notaGuardado = res.ok ? '' : res.error;
}

function stripTags(html) {
  const div = document.createElement('div');
  div.innerHTML = html;
  return div.textContent || div.innerText || '';
}

function iniciarTypewriter(entrada) {
  if (typewriterTimer) {
    window.clearInterval(typewriterTimer);
    typewriterTimer = null;
  }
  dialogoActual = entrada;
  const textoEl = root.querySelector('[data-dialogo-texto]');
  const hablanteEl = root.querySelector('[data-dialogo-hablante]');
  const retratoEl = root.querySelector('[data-retrato-box]');
  if (!textoEl || !hablanteEl || !retratoEl) return;

  hablanteEl.textContent = entrada.hablante;
  const infoRetrato = RETRATOS_COLOR[entrada.retrato] || RETRATOS_COLOR.kenji;
  retratoEl.innerHTML = `<div class="retrato-placeholder" style="background:${infoRetrato.fondo}"><span>${infoRetrato.etiqueta}</span></div>`;

  const reduceMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  textoPlanoActual = stripTags(entrada.texto);

  if (reduceMotion) {
    textoVisibleCount = textoPlanoActual.length;
    textoEl.innerHTML = entrada.texto;
    return;
  }

  textoVisibleCount = 0;
  textoEl.textContent = '';
  typewriterTimer = window.setInterval(() => {
    textoVisibleCount += 2;
    if (textoVisibleCount >= textoPlanoActual.length) {
      window.clearInterval(typewriterTimer);
      typewriterTimer = null;
      textoVisibleCount = textoPlanoActual.length;
      textoEl.innerHTML = entrada.texto;
    } else {
      textoEl.textContent = textoPlanoActual.slice(0, textoVisibleCount);
    }
  }, 22);
}

function avanzarDialogo() {
  if (!dialogoActual) return;
  if (typewriterTimer) {
    window.clearInterval(typewriterTimer);
    typewriterTimer = null;
    textoVisibleCount = textoPlanoActual.length;
    const textoEl = root.querySelector('[data-dialogo-texto]');
    if (textoEl) textoEl.innerHTML = dialogoActual.texto;
    return;
  }
  playBeep();
  if (dialogoCola.length > 0) {
    iniciarTypewriter(dialogoCola.shift());
  } else if (dialogoActual.siguiente === 'minijuego_faxes') {
    irAMinijuegoFaxes();
  }
}

function renderMedidoresHTML() {
  const defs = [
    { clave: 'ventas', nombre: TEXTOS.ui.medidores.ventas, sufijo: '%', rojo: true },
    { clave: 'confianza', nombre: TEXTOS.ui.medidores.confianza, sufijo: '' },
    { clave: 'lazos', nombre: TEXTOS.ui.medidores.lazos, sufijo: '' },
    { clave: 'energia', nombre: TEXTOS.ui.medidores.energia, sufijo: '' },
  ];
  return defs
    .map((d) => {
      const val = estado.medidores[d.clave];
      const llenos = Math.max(0, Math.min(10, Math.round(val / 10)));
      const segs = Array.from({ length: 10 }, (_, idx) => {
        const cls = idx < llenos ? `medidor-seg activo ${d.rojo ? 'rojo' : ''}` : 'medidor-seg';
        return `<div class="${cls}"></div>`;
      }).join('');
      return `
        <div class="medidor-fila">
          <div class="medidor-cabecera">
            <span>${d.nombre}</span>
            <strong>${val}${d.sufijo}</strong>
          </div>
          <div class="medidor-barra">${segs}</div>
        </div>
      `;
    })
    .join('');
}

function renderTitulo() {
  limpiarTimers();
  const tieneGuardado = hayPartidaGuardada();
  root.innerHTML = `
    <div class="pc98-frame">
      <div class="titulo-screen">
        <div class="titulo-badge">PC-9801 · TOKIO · HEISEI 7</div>
        <h1 class="titulo-h1">Salaryman '95: un martes en Tokio</h1>
        <p class="titulo-sub">${TEXTOS.titulo.subtitulo}</p>
        <div class="titulo-acciones">
          <button type="button" class="pc98-btn pc98-btn-primary" data-nueva>${TEXTOS.titulo.nuevaPartida}</button>
          <button type="button" class="pc98-btn" data-continuar ${tieneGuardado ? '' : 'disabled'}>${TEXTOS.titulo.continuar}</button>
        </div>
        <div class="titulo-pie">${TEXTOS.titulo.pie}</div>
      </div>
    </div>
  `;

  root.querySelector('[data-nueva]').addEventListener('click', () => {
    initAudio();
    playBeep();
    estado = crearEstadoInicial(19950905);
    estado.pantalla = 'escena';
    estado.escenaId = 'llegada_0750';
    guardarSeguro();
    render();
  });

  const btnCont = root.querySelector('[data-continuar]');
  if (btnCont && !btnCont.disabled) {
    btnCont.addEventListener('click', () => {
      initAudio();
      playBeep();
      const res = cargarPartida();
      if (res.ok && res.datos) {
        estado = res.datos;
      } else {
        estado = crearEstadoInicial(19950905);
        estado.pantalla = 'escena';
      }
      render();
    });
  }
}

function renderEscena() {
  limpiarTimers();
  const escena = ESCENAS[estado.escenaId] || ESCENAS.llegada_0750;
  estado.hora = escena.hora;
  dialogoCola = [...escena.dialogosIniciales];

  root.innerHTML = `
    <div class="pc98-frame">
      <div class="pc98-grid">
        <div class="escena-ventana" aria-label="Escena actual">
          <img class="escena-img" src="${FONDOS[escena.fondo]}" alt="Oficina de Seguros Hinode a las 07:50" />
          ${escena.hotspots
            .map(
              (h) => `
            <button
              type="button"
              class="hotspot-btn"
              data-hotspot="${h.id}"
              title="${h.etiqueta}"
              aria-label="${h.etiqueta}"
              style="left:${(h.x / 448) * 100}%;top:${(h.y / 280) * 100}%;width:${(h.w / 448) * 100}%;height:${(h.h / 280) * 100}%"
            ></button>
          `
            )
            .join('')}
          <div class="escena-marca-agua">Oficina 07:50 (boceto)</div>
        </div>

        <aside class="columna-derecha">
          <div class="reloj-panel">
            <div>
              <div class="reloj-fecha">5 SEPT 1995</div>
              <div class="reloj-valor">${estado.hora}</div>
            </div>
            <div>Heisei 7</div>
          </div>

          <div class="pc98-panel medidores-panel">
            ${renderMedidoresHTML()}
          </div>

          <div class="pc98-panel comandos-grid">
            <button type="button" class="pc98-btn" data-cmd="mirar">${TEXTOS.ui.comandos.mirar}</button>
            <button type="button" class="pc98-btn" data-cmd="hablar">${TEXTOS.ui.comandos.hablar}</button>
            <button type="button" class="pc98-btn" data-cmd="usar">${TEXTOS.ui.comandos.usar}</button>
            <button type="button" class="pc98-btn pc98-btn-primary" data-cmd="ir">${TEXTOS.ui.comandos.ir}</button>
          </div>

          <div class="utilidades-fila">
            <button type="button" class="pc98-btn pc98-btn-sm" data-libreta>${TEXTOS.ui.libretaBtn}</button>
            <button type="button" class="pc98-btn pc98-btn-sm" data-sonido>${estaSilenciado() ? TEXTOS.ui.sonidoOff : TEXTOS.ui.sonidoOn}</button>
          </div>
        </aside>

        <div class="pc98-panel dialogo-caja" data-dialogo-caja>
          <div class="retrato-box" data-retrato-box></div>
          <div class="dialogo-contenido">
            <div>
              <div class="dialogo-hablante" data-dialogo-hablante></div>
              <p class="dialogo-texto" data-dialogo-texto></p>
            </div>
            <div class="dialogo-hint">${TEXTOS.ui.avanzarHint}</div>
          </div>
        </div>
      </div>
      ${estado.notaGuardado ? `<div class="nota-estado-guardado">${estado.notaGuardado}</div>` : ''}
    </div>
  `;

  iniciarTypewriter(dialogoCola.shift());

  root.querySelector('[data-dialogo-caja]').addEventListener('click', avanzarDialogo);

  root.querySelectorAll('[data-cmd]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playBeep();
      const cmd = btn.getAttribute('data-cmd');
      const respuesta = escena.comandos[cmd];
      if (respuesta) {
        dialogoCola = [];
        iniciarTypewriter(respuesta);
      }
    });
  });

  root.querySelectorAll('[data-hotspot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playBeep();
      const id = btn.getAttribute('data-hotspot');
      const hs = escena.hotspots.find((h) => h.id === id);
      if (hs) {
        dialogoCola = [];
        iniciarTypewriter(hs);
      }
    });
  });

  root.querySelector('[data-libreta]').addEventListener('click', () => {
    playBeep();
    abrirLibretaCultural(estado);
  });

  const btnSonido = root.querySelector('[data-sonido]');
  btnSonido.addEventListener('click', () => {
    setSilenciado(!estaSilenciado());
    btnSonido.textContent = estaSilenciado() ? TEXTOS.ui.sonidoOff : TEXTOS.ui.sonidoOn;
    playBeep();
  });
}

function irAMinijuegoFaxes() {
  estado.pantalla = 'minijuego';
  estado.hora = '09:00';
  guardarSeguro();
  render();
}

function renderMinijuego() {
  limpiarTimers();
  root.innerHTML = `<div class="pc98-frame" data-minijuego-host></div>`;
  const host = root.querySelector('[data-minijuego-host]');
  limpiarMinijuegoActual = montarMinijuegoFaxes(host, estado, () => {
    estado.pantalla = 'resultados';
    guardarSeguro();
    render();
  });
}

function renderResultados() {
  limpiarTimers();
  const res = estado.faxResumen || {
    procesados: 0,
    aciertos: 0,
    errores: 0,
    pendientes: 0,
    easterEgg: false,
    ventasFinales: estado.medidores.ventas,
    confianzaFinal: estado.medidores.confianza,
    flor: false,
  };

  root.innerHTML = `
    <div class="pc98-frame">
      <div class="pc98-panel resultados-panel">
        <div class="fax-barra-superior">
          <h2 style="margin:0">${TEXTOS.resultados.titulo}</h2>
          <button type="button" class="pc98-btn pc98-btn-sm" data-libreta>${TEXTOS.ui.libretaBtn}</button>
        </div>

        <p style="margin:0">
          Faxes procesados: <strong>${res.procesados}</strong> ·
          Aciertos: <strong>${res.aciertos}</strong> ·
          Errores: <strong>${res.errores}</strong> ·
          Pendientes: <strong>${res.pendientes}</strong>
        </p>
        ${res.easterEgg ? '<p style="margin:0"><em>Detalle de oficina: inclinaste el sello hacia el kachō (+1 Confianza).</em></p>' : ''}

        <div class="grafico-pared">
          <div style="margin-bottom:8px"><strong>Gráfico de ventas de la sección (Pared de Seguros Hinode)</strong></div>
          <div class="grafico-fila">
            <span>Ishida</span>
            <div class="grafico-pista"><div class="grafico-barra" style="width:92%"></div></div>
            <span>92 %</span>
          </div>
          <div class="grafico-fila">
            <span>Watanabe</span>
            <div class="grafico-pista"><div class="grafico-barra kenji" style="width:${Math.min(100, res.ventasFinales)}%"></div></div>
            <span>${res.ventasFinales} % ${res.flor ? '<span class="flor-papel" title="Flor de papel">✿</span>' : ''}</span>
          </div>
          <div class="grafico-fila">
            <span>Ono</span>
            <div class="grafico-pista"><div class="grafico-barra" style="width:76%"></div></div>
            <span>76 %</span>
          </div>
        </div>

        <p style="margin:0">${res.flor ? TEXTOS.resultados.florTexto : TEXTOS.resultados.sinFlorTexto}</p>
        <p style="margin:0">Confianza del kachō: <strong>${res.confianzaFinal}</strong></p>

        <div>
          <button type="button" class="pc98-btn pc98-btn-primary" data-continuara>${TEXTOS.resultados.continuarBtn}</button>
        </div>
      </div>
    </div>
  `;

  root.querySelector('[data-libreta]').addEventListener('click', () => {
    playBeep();
    abrirLibretaCultural(estado);
  });

  root.querySelector('[data-continuara]').addEventListener('click', () => {
    playBeep();
    estado.pantalla = 'continuara';
    guardarSeguro();
    render();
  });
}

function renderContinuara() {
  limpiarTimers();
  root.innerHTML = `
    <div class="pc98-frame">
      <div class="titulo-screen">
        <div class="titulo-badge">FIN DE FASE 1</div>
        <h2 class="titulo-h1">${TEXTOS.continuara.titulo}</h2>
        <p class="titulo-sub">${TEXTOS.continuara.mensaje}</p>
        <div class="titulo-acciones">
          <button type="button" class="pc98-btn pc98-btn-primary" data-reiniciar>${TEXTOS.continuara.reiniciar}</button>
          <button type="button" class="pc98-btn" data-titulo>${TEXTOS.continuara.volverTitulo}</button>
        </div>
      </div>
    </div>
  `;

  root.querySelector('[data-reiniciar]').addEventListener('click', () => {
    playBeep();
    estado = crearEstadoInicial(19950905);
    estado.pantalla = 'escena';
    guardarSeguro();
    render();
  });

  root.querySelector('[data-titulo]').addEventListener('click', () => {
    playBeep();
    estado.pantalla = 'titulo';
    render();
  });
}

function render() {
  try {
    if (estado.pantalla === 'titulo') renderTitulo();
    else if (estado.pantalla === 'escena') renderEscena();
    else if (estado.pantalla === 'minijuego') renderMinijuego();
    else if (estado.pantalla === 'resultados') renderResultados();
    else renderContinuara();
  } catch (err) {
    mostrarErrorFatal(err && err.message ? err.message : String(err));
  }
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && estado.pantalla === 'escena') {
    const modal = document.getElementById('modal-libreta');
    if (modal) return;
    if (document.activeElement && document.activeElement.tagName === 'BUTTON') return;
    e.preventDefault();
    avanzarDialogo();
  }
});

render();

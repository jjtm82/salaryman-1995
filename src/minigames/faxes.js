import { CONFIG } from '../config.js';
import { TEXTOS } from '../data/textos.js';
import { crearRng, enteroEnRango } from '../engine/rng.js';
import { ajustarMedidor } from '../engine/state.js';
import { playStamp, playKey, playBeep, playFax, playError, playSuccess } from '../engine/audio.js';

const AGENCIAS = [
  'Agencia Nihonbashi Sur',
  'Agencia Kōtō Central',
  'Agencia Asakusa Norte',
  'Agencia Shinagawa Marítima',
  'Agencia Kanda Este',
  'Agencia Ginza Dos',
];

const FECHA_CORRECTA = {
  jp: '平成7年9月4日',
  es: '4 de sept. de 1995',
};

const FECHAS_ERRONEAS = [
  { jp: '平成7年9月3日', es: '3 de sept. de 1995' },
  { jp: '平成7年9月5日', es: '5 de sept. de 1995' },
  { jp: '平成7年8月28日', es: '28 de ago. de 1995' },
];

const TIPOS_ERROR = [
  'suma_incorrecta',
  'sin_sello',
  'fecha_incorrecta',
  'terremoto_sin_incendio',
];

export function generarLoteFaxes(semilla) {
  const rng = crearRng(semilla);
  const numErrores = enteroEnRango(rng, 2, 3);

  // Elegir índices de faxes con error (0..5)
  const indices = [0, 1, 2, 3, 4, 5];
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  const indicesError = new Set(indices.slice(0, numErrores));

  // Elegir tipos de error sin repetir en lo posible
  const erroresPool = [...TIPOS_ERROR];
  for (let i = erroresPool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [erroresPool[i], erroresPool[j]] = [erroresPool[j], erroresPool[i]];
  }

  let errorCursor = 0;
  const faxes = [];

  for (let i = 0; i < CONFIG.TOTAL_FAXES; i++) {
    const tieneError = indicesError.has(i);
    const tipoError = tieneError ? erroresPool[errorCursor++ % erroresPool.length] : null;

    const autoPolizas = enteroEnRango(rng, 1, 4);
    const autoPrima = autoPolizas * enteroEnRango(rng, 18, 35) * 1000;

    let incendioPolizas = enteroEnRango(rng, 1, 3);
    let incendioPrima = incendioPolizas * enteroEnRango(rng, 12, 26) * 1000;

    let terremotoPolizas = rng() > 0.45 ? enteroEnRango(rng, 1, 2) : 0;
    let terremotoPrima = terremotoPolizas > 0 ? terremotoPolizas * enteroEnRango(rng, 8, 16) * 1000 : 0;

    let fecha = { ...FECHA_CORRECTA };
    let selloAgente = true;

    if (tipoError === 'terremoto_sin_incendio') {
      incendioPolizas = 0;
      incendioPrima = 0;
      if (terremotoPolizas === 0) {
        terremotoPolizas = 1;
        terremotoPrima = enteroEnRango(rng, 9, 15) * 1000;
      }
    } else if (tipoError === 'fecha_incorrecta') {
      fecha = { ...FECHAS_ERRONEAS[Math.floor(rng() * FECHAS_ERRONEAS.length)] };
    } else if (tipoError === 'sin_sello') {
      selloAgente = false;
    }

    const sumaReal = autoPrima + incendioPrima + terremotoPrima;
    let totalMostrado = sumaReal;
    if (tipoError === 'suma_incorrecta') {
      const desvio = (rng() > 0.5 ? 1 : -1) * enteroEnRango(rng, 2, 9) * 1000;
      totalMostrado = Math.max(1000, sumaReal + desvio);
    }

    faxes.push({
      id: i + 1,
      agencia: AGENCIAS[i % AGENCIAS.length],
      fecha,
      filas: [
        { producto: 'Auto', polizas: autoPolizas, prima: autoPrima },
        { producto: 'Incendio', polizas: incendioPolizas, prima: incendioPrima },
        { producto: 'Terremoto', polizas: terremotoPolizas, prima: terremotoPrima },
      ],
      sumaReal,
      totalMostrado,
      selloAgente,
      errorReal: tipoError,
    });
  }

  return faxes;
}

function formatoYenes(n) {
  return '¥' + Number(n).toLocaleString('es-ES');
}

function formatoHora(minutosDesde9) {
  const totalMin = 9 * 60 + minutosDesde9;
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function montarMinijuegoFaxes(contenedor, estado, alTerminar) {
  const faxes = generarLoteFaxes(estado.semilla);
  let indiceActual = 0;
  let minutosTranscurridos = 0; // 0 = 09:00, 90 = 10:30
  let terminado = false;
  let inclinadoKacho = false;
  let easterEggUsado = false;
  let mostrandoMotivos = false;
  let feedbackTexto = TEXTOS.minijuegoFaxes.instruccion;
  let calcPantalla = '0';
  let calcAcumulado = null;
  let calcOperador = null;
  let calcReiniciarPantalla = false;

  const registroAprobados = [];
  const estadisticas = {
    procesados: 0,
    aciertos: 0,
    errores: 0,
    pendientes: 0,
    easterEgg: false,
    detalles: [],
  };

  estado.hora = '09:00';
  playFax();

  const timerId = window.setInterval(() => {
    if (terminado) return;
    minutosTranscurridos += 1;
    estado.hora = formatoHora(minutosTranscurridos);
    const relojEl = contenedor.querySelector('[data-reloj-fax]');
    if (relojEl) relojEl.textContent = estado.hora;
    if (minutosTranscurridos >= 90) {
      finalizarBloque(true);
    }
  }, CONFIG.MINUTO_POR_SEGUNDOS_REALES * 1000);

  function limpiar() {
    window.clearInterval(timerId);
    window.removeEventListener('keydown', manejarTeclado);
  }

  function calcular(op1, op2, op) {
    if (op === '+') return op1 + op2;
    if (op === '-') return op1 - op2;
    return op2;
  }

  function pulsarCalc(tecla) {
    playKey();
    if (/^[0-9]$/.test(tecla)) {
      if (calcPantalla === '0' || calcReiniciarPantalla) {
        calcPantalla = tecla;
        calcReiniciarPantalla = false;
      } else if (calcPantalla.length < 9) {
        calcPantalla += tecla;
      }
    } else if (tecla === 'C') {
      calcPantalla = '0';
      calcAcumulado = null;
      calcOperador = null;
      calcReiniciarPantalla = false;
    } else if (tecla === '⌫') {
      calcPantalla = calcPantalla.length > 1 ? calcPantalla.slice(0, -1) : '0';
    } else if (tecla === '+' || tecla === '-') {
      const val = Number(calcPantalla);
      if (calcAcumulado !== null && calcOperador && !calcReiniciarPantalla) {
        calcAcumulado = calcular(calcAcumulado, val, calcOperador);
        calcPantalla = String(calcAcumulado);
      } else {
        calcAcumulado = val;
      }
      calcOperador = tecla;
      calcReiniciarPantalla = true;
    } else if (tecla === '=') {
      if (calcAcumulado !== null && calcOperador) {
        const val = Number(calcPantalla);
        calcPantalla = String(calcular(calcAcumulado, val, calcOperador));
        calcAcumulado = null;
        calcOperador = null;
        calcReiniciarPantalla = true;
      }
    }
    const disp = contenedor.querySelector('[data-calc-display]');
    if (disp) disp.textContent = Number(calcPantalla).toLocaleString('es-ES');
  }

  function manejarTeclado(e) {
    if (terminado) return;
    if (/^[0-9]$/.test(e.key)) {
      e.preventDefault();
      pulsarCalc(e.key);
    } else if (e.key === '+' || e.key === '-') {
      e.preventDefault();
      pulsarCalc(e.key);
    } else if (e.key === 'Enter' || e.key === '=') {
      if (!mostrandoMotivos) {
        e.preventDefault();
        pulsarCalc('=');
      }
    } else if (e.key === 'Backspace') {
      e.preventDefault();
      pulsarCalc('⌫');
    } else if (e.key === 'Escape' || e.key.toLowerCase() === 'c') {
      e.preventDefault();
      pulsarCalc('C');
    }
  }

  window.addEventListener('keydown', manejarTeclado);

  function avanzarFax() {
    mostrandoMotivos = false;
    indiceActual += 1;
    if (indiceActual >= faxes.length) {
      finalizarBloque(false);
    } else {
      playFax();
      render();
    }
  }

  function aprobarFax() {
    if (terminado) return;
    const fax = faxes[indiceActual];
    playStamp();

    // Efecto físico de sacudida y sello torcido al azar
    const mesa = contenedor.querySelector('.fax-mesa');
    if (mesa) {
      mesa.classList.remove('sacudida-mesa');
      void mesa.offsetWidth;
      mesa.classList.add('sacudida-mesa');
    }

    const selloVisual = contenedor.querySelector('[data-sello-kenji]');
    if (selloVisual) {
      const angulo = inclinadoKacho ? -18 : Math.round((Math.random() - 0.5) * 20);
      selloVisual.style.transform = `rotate(${angulo}deg) scale(1)`;
      selloVisual.classList.add('estampado');
    }

    if (inclinadoKacho && !easterEggUsado) {
      easterEggUsado = true;
      estadisticas.easterEgg = true;
      ajustarMedidor(estado, 'confianza', 1);
    }

    estadisticas.procesados += 1;
    if (!fax.errorReal) {
      estadisticas.aciertos += 1;
      ajustarMedidor(estado, 'ventas', 1);
      registroAprobados.push({ id: fax.id, agencia: fax.agencia, total: fax.totalMostrado });
      feedbackTexto = inclinadoKacho && easterEggUsado
        ? TEXTOS.minijuegoFaxes.easterEggNota
        : TEXTOS.minijuegoFaxes.aprobadoOk;
      playSuccess();
    } else {
      estadisticas.errores += 1;
      ajustarMedidor(estado, 'ventas', -1);
      ajustarMedidor(estado, 'confianza', -4);
      registroAprobados.push({ id: fax.id, agencia: fax.agencia, total: fax.totalMostrado });
      feedbackTexto = TEXTOS.minijuegoFaxes.aprobadoError;
      playError();
    }

    estadisticas.detalles.push({
      id: fax.id,
      agencia: fax.agencia,
      accion: 'aprobado',
      errorReal: fax.errorReal,
      correcto: !fax.errorReal,
    });

    // Breve pausa para ver el sello rojo estampado sobre el papel
    window.setTimeout(() => {
      if (!terminado) avanzarFax();
    }, 520);
  }

  function devolverFax(motivoId) {
    if (terminado) return;
    const fax = faxes[indiceActual];
    estadisticas.procesados += 1;

    if (!fax.errorReal) {
      estadisticas.errores += 1;
      ajustarMedidor(estado, 'confianza', -4);
      feedbackTexto = TEXTOS.minijuegoFaxes.devueltoValido;
      playError();
    } else if (fax.errorReal === motivoId) {
      estadisticas.aciertos += 1;
      ajustarMedidor(estado, 'confianza', 3);
      feedbackTexto = TEXTOS.minijuegoFaxes.devueltoOk;
      playSuccess();
    } else {
      estadisticas.errores += 1;
      ajustarMedidor(estado, 'confianza', -2);
      feedbackTexto = TEXTOS.minijuegoFaxes.devueltoErrorMotivo;
      playError();
    }

    estadisticas.detalles.push({
      id: fax.id,
      agencia: fax.agencia,
      accion: 'devuelto',
      motivo: motivoId,
      errorReal: fax.errorReal,
      correcto: fax.errorReal === motivoId,
    });

    avanzarFax();
  }

  function finalizarBloque(porTiempo) {
    if (terminado) return;
    terminado = true;
    limpiar();

    const pendientes = faxes.length - indiceActual;
    if (porTiempo && pendientes > 0) {
      estadisticas.pendientes = pendientes;
      ajustarMedidor(estado, 'ventas', -pendientes);
      ajustarMedidor(estado, 'confianza', -2 * pendientes);
    }

    estado.hora = '10:30';
    estado.faxResumen = {
      ...estadisticas,
      porTiempo,
      ventasFinales: estado.medidores.ventas,
      confianzaFinal: estado.medidores.confianza,
      flor: estado.medidores.ventas >= CONFIG.META_DIARIA_FLOR,
    };

    alTerminar();
  }

  function render() {
    const fax = faxes[indiceActual];
    if (!fax) return;

    contenedor.innerHTML = `
      <div class="fax-layout">
        <div class="fax-barra-superior pc98-panel">
          <div>
            <strong>${TEXTOS.minijuegoFaxes.titulo}</strong>
            <span class="fax-progreso">Fax ${indiceActual + 1} de ${faxes.length}</span>
          </div>
          <div class="fax-reloj-box">
            <span>Hora:</span>
            <strong data-reloj-fax>${estado.hora}</strong>
            <span class="fax-limite">/ 10:30</span>
          </div>
        </div>

        <div class="fax-mesa">
          <div class="fax-hoja pc98-panel" aria-label="Documento fax">
            <div class="fax-hoja-cabecera">
              <div>
                <div class="fax-agencia">${fax.agencia}</div>
                <div class="fax-fecha">
                  <span>Fecha: ${fax.fecha.jp}</span>
                  <small>(${fax.fecha.es})</small>
                </div>
              </div>
              <div class="fax-sello-agente ${fax.selloAgente ? 'con-sello' : 'sin-sello'}">
                ${fax.selloAgente ? '<span>印</span><small>Agente</small>' : '<small>(Sin sello)</small>'}
              </div>
            </div>

            <table class="fax-tabla">
              <thead>
                <tr>
                  <th>Producto</th>
                  <th>Pólizas</th>
                  <th>Prima</th>
                </tr>
              </thead>
              <tbody>
                ${fax.filas
                  .map(
                    (f) => `
                  <tr>
                    <td>${f.producto}</td>
                    <td>${f.polizas}</td>
                    <td>${formatoYenes(f.prima)}</td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
              <tfoot>
                <tr>
                  <th colspan="2">Total declarado</th>
                  <th>${formatoYenes(fax.totalMostrado)}</th>
                </tr>
              </tfoot>
            </table>

            <div class="fax-pie-hoja">
              <div class="fax-kenji-sello-zona">
                <span>Vo. Bo. Seguros Hinode:</span>
                <div class="fax-sello-kenji" data-sello-kenji>渡辺</div>
              </div>
            </div>
          </div>

          <div class="fax-herramientas">
            <div class="pc98-panel fax-calc">
              <div class="fax-panel-titulo">Calculadora</div>
              <div class="fax-calc-display" data-calc-display>${Number(calcPantalla).toLocaleString('es-ES')}</div>
              <div class="fax-calc-grid">
                ${['7', '8', '9', '+', '4', '5', '6', '-', '1', '2', '3', 'C', '0', '⌫', '=']
                  .map(
                    (k) =>
                      `<button type="button" class="pc98-btn fax-calc-btn ${k === '=' ? 'fax-calc-eq' : ''}" data-calc="${k}">${k}</button>`
                  )
                  .join('')}
              </div>
            </div>

            <div class="pc98-panel fax-acciones">
              <div class="fax-panel-titulo">Sello y bandejas</div>
              <label class="fax-easter-egg">
                <input type="checkbox" data-inclinar-sello ${inclinadoKacho ? 'checked' : ''} />
                <span>${TEXTOS.minijuegoFaxes.easterEggLabel}</span>
              </label>

              ${
                !mostrandoMotivos
                  ? `
                <div class="fax-bandejas">
                  <button type="button" class="pc98-btn pc98-btn-primary" data-aprobar>Aprobar y sellar</button>
                  <button type="button" class="pc98-btn" data-abrir-devolver>Devolver</button>
                </div>
              `
                  : `
                <div class="fax-motivos">
                  <div class="fax-motivos-titulo">Elige el motivo de devolución:</div>
                  ${TEXTOS.minijuegoFaxes.motivosDevolucion
                    .map(
                      (m) =>
                        `<button type="button" class="pc98-btn pc98-btn-sm" data-motivo="${m.id}">${m.etiqueta}</button>`
                    )
                    .join('')}
                  <button type="button" class="pc98-btn pc98-btn-sm" data-cancelar-devolver>Cancelar</button>
                </div>
              `
              }
            </div>

            <div class="pc98-panel fax-registro">
              <div class="fax-panel-titulo">Libro de registro (${registroAprobados.length})</div>
              <ul class="fax-registro-lista">
                ${
                  registroAprobados.length === 0
                    ? '<li class="fax-registro-vacio">Sin faxes anotados todavía.</li>'
                    : registroAprobados
                        .map((r) => `<li>#${r.id} ${r.agencia}: ${formatoYenes(r.total)}</li>`)
                        .join('')
                }
              </ul>
            </div>
          </div>
        </div>

        <div class="pc98-panel fax-feedback">
          <div>${feedbackTexto}</div>
          <details class="fax-reglas-detalles">
            <summary>Reglas de revisión</summary>
            <ul>
              ${TEXTOS.minijuegoFaxes.reglas.map((r) => `<li>${r}</li>`).join('')}
            </ul>
          </details>
        </div>
      </div>
    `;

    contenedor.querySelectorAll('[data-calc]').forEach((btn) => {
      btn.addEventListener('click', () => pulsarCalc(btn.getAttribute('data-calc')));
    });

    const chk = contenedor.querySelector('[data-inclinar-sello]');
    if (chk) {
      chk.addEventListener('change', (e) => {
        playBeep();
        inclinadoKacho = e.target.checked;
      });
    }

    const btnAprobar = contenedor.querySelector('[data-aprobar]');
    if (btnAprobar) btnAprobar.addEventListener('click', aprobarFax);

    const btnAbrirDevolver = contenedor.querySelector('[data-abrir-devolver]');
    if (btnAbrirDevolver) {
      btnAbrirDevolver.addEventListener('click', () => {
        playBeep();
        mostrandoMotivos = true;
        render();
      });
    }

    const btnCancelarDevolver = contenedor.querySelector('[data-cancelar-devolver]');
    if (btnCancelarDevolver) {
      btnCancelarDevolver.addEventListener('click', () => {
        playBeep();
        mostrandoMotivos = false;
        render();
      });
    }

    contenedor.querySelectorAll('[data-motivo]').forEach((btn) => {
      btn.addEventListener('click', () => devolverFax(btn.getAttribute('data-motivo')));
    });
  }

  render();
  return limpiar;
}

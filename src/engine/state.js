import { CONFIG } from '../config.js';

export function crearEstadoInicial(semilla = 19950905) {
  return {
    pantalla: 'titulo', // 'titulo' | 'escena' | 'minijuego' | 'resultados' | 'continuara'
    escenaId: 'llegada_0750',
    hora: '07:50',
    medidores: { ...CONFIG.MEDIDORES_INICIALES },
    libreta: ['hanko', 'chorei', 'fax_termico'],
    semilla,
    faxResumen: null,
    notaGuardado: '',
  };
}

export function ajustarMedidor(estado, clave, delta) {
  if (!(clave in estado.medidores)) return;
  const max = clave === 'ventas' ? 120 : 100;
  estado.medidores[clave] = Math.max(0, Math.min(max, estado.medidores[clave] + delta));
}

export function desbloquearTarjeta(estado, idTarjeta) {
  if (!estado.libreta.includes(idTarjeta)) {
    estado.libreta.push(idTarjeta);
  }
}

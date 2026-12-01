import { TEXTOS } from './textos.js';

export const ESCENAS = {
  llegada_0750: {
    id: 'llegada_0750',
    hora: '07:50',
    fondo: 'oficina_0900',
    dialogosIniciales: TEXTOS.llegada.intro,
    comandos: {
      mirar: {
        hablante: 'Kenji Watanabe',
        retrato: 'kenji',
        texto: TEXTOS.llegada.comandos.mirar,
      },
      hablar: {
        hablante: 'Srta. Suzuki',
        retrato: 'suzuki',
        texto: TEXTOS.llegada.comandos.hablar,
      },
      usar: {
        hablante: 'Kenji Watanabe',
        retrato: 'kenji',
        texto: TEXTOS.llegada.comandos.usar,
      },
      ir: {
        hablante: 'Kenji Watanabe',
        retrato: 'kenji',
        texto: TEXTOS.llegada.comandos.ir,
        siguiente: 'minijuego_faxes',
      },
    },
    // Coordenadas sobre el lienzo nativo de 448x280
    hotspots: [
      {
        id: 'fax',
        etiqueta: 'Fax térmico',
        x: 82,
        y: 120,
        w: 84,
        h: 56,
        hablante: 'Kenji Watanabe',
        retrato: 'kenji',
        texto: TEXTOS.llegada.hotspots.fax,
      },
      {
        id: 'grafico',
        etiqueta: 'Gráfico de ventas',
        x: 274,
        y: 20,
        w: 152,
        h: 102,
        hablante: 'Kenji Watanabe',
        retrato: 'kenji',
        texto: TEXTOS.llegada.hotspots.grafico,
      },
      {
        id: 'morita',
        etiqueta: 'Escritorio del kachō',
        x: 284,
        y: 130,
        w: 92,
        h: 50,
        hablante: 'Kenji Watanabe',
        retrato: 'kenji',
        texto: TEXTOS.llegada.hotspots.morita,
      },
    ],
  },
};

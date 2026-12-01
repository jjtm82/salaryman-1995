import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const VIEWPORTS = [
  { nombre: 'escritorio', width: 1280, height: 800, capturar: true },
  { nombre: 'celular', width: 390, height: 844, capturar: false },
];

for (const vp of VIEWPORTS) {
  test(`recorrido completo en ${vp.nombre} (${vp.width}x${vp.height})`, async ({ page }) => {
    const erroresConsola = [];
    const peticionesExternas = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        erroresConsola.push(msg.text());
      }
    });
    page.on('pageerror', (err) => {
      erroresConsola.push(err.message);
    });
    page.on('request', (req) => {
      const url = req.url();
      if (
        !url.startsWith('http://localhost:4173') &&
        !url.startsWith('http://127.0.0.1:4173') &&
        !url.startsWith('data:') &&
        !url.startsWith('file:')
      ) {
        peticionesExternas.push(url);
      }
    });

    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.goto('http://localhost:4173/');

    if (vp.capturar) {
      fs.mkdirSync(path.resolve('preview'), { recursive: true });
      await page.screenshot({ path: 'preview/01_titulo.png' });
    }

    await expect(page.locator('.titulo-h1')).toContainText("Salaryman '95");
    await page.click('[data-nueva]');

    // Escena de llegada 07:50
    await expect(page.locator('.reloj-valor')).toHaveText('07:50');
    if (vp.capturar) {
      await page.screenshot({ path: 'preview/02_llegada.png' });
    }

    // Probar libreta cultural
    await page.click('[data-libreta]');
    await expect(page.locator('#modal-libreta')).toBeVisible();
    await page.click('[data-cerrar]');

    // Ir al minijuego de faxes (09:00)
    await page.click('[data-cmd="ir"]');
    await page.click('[data-dialogo-caja]');
    await page.click('[data-dialogo-caja]');

    await expect(page.locator('.fax-hoja')).toBeVisible();
    if (vp.capturar) {
      await page.screenshot({ path: 'preview/03_minijuego_fax.png' });
    }

    // Probar calculadora e inclinar sello (Easter egg)
    await page.click('[data-calc="5"]');
    await page.click('[data-calc="+"]');
    await page.click('[data-calc="5"]');
    await page.click('[data-calc="="]');
    await expect(page.locator('[data-calc-display]')).toHaveText('10');

    await page.check('[data-inclinar-sello]');

    // Procesar los 6 faxes
    for (let i = 0; i < 6; i++) {
      await expect(page.locator('.fax-progreso')).toContainText(`Fax ${i + 1} de 6`);
      await page.click('[data-aprobar]');
      if (vp.capturar && i === 0) {
        await page.waitForTimeout(150);
        await page.screenshot({ path: 'preview/04_sello_estampado.png' });
      }
      await page.waitForTimeout(600);
    }

    // Resultados
    await expect(page.locator('.grafico-pared')).toBeVisible();
    if (vp.capturar) {
      await page.screenshot({ path: 'preview/05_resultados.png' });
    }

    await page.click('[data-continuara]');
    await expect(page.locator('.titulo-h1')).toContainText('Continuará (Fase 2)');

    expect(erroresConsola).toEqual([]);
    expect(peticionesExternas).toEqual([]);
  });
}

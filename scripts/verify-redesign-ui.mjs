import { chromium } from "playwright-core";
const base = process.env.PLANEADOC_URL || "http://localhost:3001";
const browser = await chromium.launch({ headless: true, executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" });
const page = await browser.newPage({ viewport: { width: 1365, height: 900 }, acceptDownloads: true });

await page.goto(base);
await page.getByRole("link", { name: "Nueva actividad" }).click();
await page.getByRole("button", { name: "Guardar actividad" }).click();
const nativeError = await page.getByLabel(/Título de la actividad/).evaluate((input) => input.validationMessage);
if (!nativeError) throw new Error("No se mostró validación junto al primer campo obligatorio.");
await page.getByLabel(/Título de la actividad/).fill("Exposición del ciclo del agua");
await page.getByLabel(/Grado/).selectOption("4"); await page.getByLabel(/Grupo/).fill("C");
await page.getByLabel(/Nombre de la escuela/).fill("Escuela Primaria Horizonte"); await page.getByLabel(/Fecha/).fill("2026-12-08");
await page.getByLabel(/Objetivo de aprendizaje/).fill("Explicar las fases del ciclo del agua");
await page.getByLabel(/Tipo de evidencia/).selectOption({ label: "Exposición oral" });
await page.getByLabel(/Evidencia esperada/).fill("Exposición oral con una maqueta");
await page.getByRole("button", { name: "Guardar actividad" }).click(); await page.waitForURL(/\/actividades\/\d+$/);
const id = page.url().match(/actividades\/(\d+)/)[1];
await page.getByRole("button", { name: "Generar lista de cotejo" }).click(); await page.waitForURL(/\/instrumento$/);
await page.locator("tbody textarea").first().fill("Usa la maqueta para explicar con claridad las fases del ciclo del agua");
await page.getByRole("button", { name: "Agregar indicador" }).click(); await page.locator("tbody textarea").last().fill("Relaciona cada fase con el ciclo completo");
await page.getByRole("button", { name: "Guardar borrador" }).click(); await page.getByText("Cambios guardados correctamente.").waitFor();
await page.reload(); if ((await page.locator("tbody textarea").last().inputValue()) !== "Relaciona cada fase con el ciclo completo") throw new Error("No persistió la edición.");
await page.getByRole("button", { name: "Aprobar lista" }).click(); await page.getByText("Lista de cotejo aprobada y guardada.").waitFor(); await page.getByRole("link", { name: "Aplicar lista" }).waitFor();
const downloadEvent = page.waitForEvent("download"); await page.getByRole("link", { name: "Descargar PDF en blanco" }).click(); const download = await downloadEvent; await download.saveAs("/tmp/planeadoc-redesign.pdf");
await page.goto(`${base}/actividades/${id}`); await page.getByRole("link", { name: "Abrir lista aprobada" }).click(); await page.getByRole("link", { name: "Aplicar lista" }).waitFor();

for (const [name, url] of [["inicio", base], ["formulario", `${base}/actividades/nueva`], ["aplicacion", `${base}/actividades/${id}/instrumento/aplicar`]]) {
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto(url);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth); if (overflow) throw new Error(`${name} tiene desplazamiento horizontal.`);
}
await page.keyboard.press("Tab");
const outline = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
if (outline === "none") throw new Error("El foco de teclado no es visible.");
console.log(JSON.stringify({ id, fullFlow: "ok", pdf: download.suggestedFilename(), mobile: "ok", keyboardFocus: "visible", nativeValidation: nativeError }));
await browser.close();

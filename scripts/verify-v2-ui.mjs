import { chromium } from "playwright-core";
import fs from "node:fs";
const base = process.env.PLANEADOC_URL || "http://localhost:3001";
const browser = await chromium.launch({ headless: true, executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });

// Existing migrated record still opens with its approved checklist.
await page.goto(base); await page.getByRole("link", { name: /El ciclo del agua/ }).first().click();
await page.getByRole("link", { name: /Consultar lista aprobada|Continuar borrador/ }).click();
await page.getByRole("heading", { name: "El ciclo del agua" }).waitFor();

// Create a fully identified activity and a deliberately long multi-page checklist.
await page.goto(`${base}/actividades/nueva`);
await page.getByLabel(/Título de la actividad/).fill("Proyecto de ecosistemas");
await page.getByLabel(/Grado/).selectOption("6"); await page.getByLabel(/Grupo/).fill("B");
await page.getByLabel(/Nombre de la escuela/).fill("Escuela Primaria Benito Juárez");
await page.getByLabel(/Nombre del docente/).fill("Profa. Laura Martínez");
await page.getByLabel(/Fecha/).fill("2026-12-03"); await page.getByLabel(/Objetivo de aprendizaje/).fill("Explicar las relaciones entre los seres vivos de un ecosistema");
await page.getByLabel(/Tipo de evidencia/).selectOption({ label: "Trabajo en equipo" });
await page.getByLabel(/Descripción de la evidencia/).fill("Presentación colaborativa de un ecosistema local");
await page.getByRole("button", { name: "Guardar actividad" }).click(); await page.waitForURL(/\/actividades\/\d+$/);
const activityId = page.url().match(/actividades\/(\d+)/)[1];
await page.getByRole("button", { name: "Generar lista de cotejo" }).click(); await page.waitForURL(/\/instrumento$/);
const longText = "Explica con ejemplos observables cómo se relacionan los seres vivos del ecosistema presentado y distingue las aportaciones de cada integrante sin agregar materiales o requisitos que no fueron solicitados en la actividad";
await page.locator("tbody textarea").first().fill(longText);
for (let i = 0; i < 12; i++) { await page.getByRole("button", { name: "Agregar indicador" }).click(); await page.locator("tbody textarea").last().fill(`Indicador adicional ${i + 1}: presenta una acción observable relacionada con el objetivo y la evidencia de la actividad.`); }
await page.getByRole("button", { name: "Aprobar", exact: true }).click(); await page.getByText("Lista de cotejo aprobada y guardada.").waitFor();

const blankDownload = page.waitForEvent("download"); await page.getByRole("link", { name: "Descargar PDF en blanco" }).click(); const blank = await blankDownload; await blank.saveAs("/tmp/planeadoc-lista-blanca.pdf");
if (!blank.suggestedFilename().includes("proyecto-de-ecosistemas-6b")) throw new Error(`Nombre PDF inesperado: ${blank.suggestedFilename()}`);

async function apply(subjectType, name, invert) {
  await page.goto(`${base}/actividades/${activityId}/instrumento/aplicar`);
  await page.getByLabel(subjectType, { exact: true }).check(); await page.getByLabel(/Nombre del alumno o equipo/).fill(name); await page.getByLabel(/Fecha de aplicación/).fill("2026-12-04");
  const cards = page.locator(".response-card"); const count = await cards.count();
  for (let i = 0; i < count; i++) await cards.nth(i).getByText((i % 2 === 0) !== invert ? "Sí" : "No", { exact: true }).click();
  await page.getByLabel(/Observaciones/).fill(`Observación independiente de ${name} con acentos: participación y comprensión.`);
  await page.getByRole("button", { name: "Guardar aplicación" }).click(); await page.waitForURL(/\/aplicaciones\/\d+$/);
  return page.url().match(/aplicaciones\/(\d+)/)[1];
}
const applicationOne = await apply("Alumno", "Ana López", false);
const applicationTwo = await apply("Equipo", "Equipo Águilas", true);
if (applicationOne === applicationTwo) throw new Error("Las aplicaciones no son independientes.");
const filledDownload = page.waitForEvent("download"); await page.getByRole("link", { name: "Descargar PDF" }).click(); await (await filledDownload).saveAs("/tmp/planeadoc-aplicacion-llena.pdf");

await page.goto(`${base}/actividades/${activityId}/instrumento`);
await page.getByText("Ana López", { exact: true }).waitFor(); await page.getByText("Equipo Águilas", { exact: true }).waitFor();
const original = await page.locator("tbody textarea").first().inputValue(); if (original !== longText) throw new Error("La aplicación alteró los indicadores aprobados.");

await page.setViewportSize({ width: 390, height: 844 }); await page.goto(`${base}/actividades/${activityId}/instrumento/aplicar`);
const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth); if (overflow) throw new Error("La vista móvil presenta desplazamiento horizontal.");
await page.screenshot({ path: "/tmp/planeadoc-mobile.png", fullPage: true });
fs.writeFileSync("/tmp/planeadoc-v2-result.json", JSON.stringify({ activityId, applicationOne, applicationTwo, blankPdf: "/tmp/planeadoc-lista-blanca.pdf", filledPdf: "/tmp/planeadoc-aplicacion-llena.pdf" }, null, 2));
console.log(JSON.stringify({ activityId, applicationOne, applicationTwo, indicators: 16, mobileOverflow: overflow }));
await browser.close();

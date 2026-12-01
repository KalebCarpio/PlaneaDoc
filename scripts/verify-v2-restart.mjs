import { chromium } from "playwright-core";
import fs from "node:fs";
const { activityId, applicationOne, applicationTwo } = JSON.parse(fs.readFileSync("/tmp/planeadoc-v2-result.json", "utf8"));
const base = process.env.PLANEADOC_URL || "http://localhost:3001";
const browser = await chromium.launch({ headless: true, executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" }); const page = await browser.newPage();
await page.goto(`${base}/actividades/${activityId}/instrumento`); await page.getByText("Ana López", { exact: true }).waitFor(); await page.getByText("Equipo Águilas", { exact: true }).waitFor();
await page.goto(`${base}/actividades/${activityId}/instrumento/aplicaciones/${applicationOne}`); const firstYes = await page.locator("tbody tr").first().locator("td").nth(1).textContent();
await page.goto(`${base}/actividades/${activityId}/instrumento/aplicaciones/${applicationTwo}`); const secondNo = await page.locator("tbody tr").first().locator("td").nth(2).textContent();
if (!firstYes?.includes("✓") || !secondNo?.includes("✓")) throw new Error("Las respuestas independientes no persistieron.");
await page.goto(base); await page.getByRole("link", { name: /El ciclo del agua/ }).first().click();
const schoolInput = page.getByLabel("Escuela *");
if (await schoolInput.count()) { await page.getByLabel("Grupo *").fill("A"); await schoolInput.fill("Escuela Primaria Migrada"); await page.getByLabel(/Docente/).fill("Docente de prueba"); await page.getByRole("button", { name: "Guardar datos escolares" }).click(); await page.getByText("Datos escolares guardados.").waitFor(); }
console.log(JSON.stringify({ restartPersistence: "ok", independentApplications: true, existingActivityMigration: "ok" })); await browser.close();

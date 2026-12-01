import { chromium } from "playwright-core";
import fs from "node:fs";

const base = process.env.PLANEADOC_URL || "http://localhost:3001";
const browser = await chromium.launch({ headless: true, executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

async function createActivity(data) {
  await page.goto(base);
  await page.getByRole("link", { name: /Nueva actividad|Crear mi primera actividad/ }).first().click();
  await page.getByLabel(/Título de la actividad/).fill(data.title);
  await page.getByLabel(/Grado/).selectOption(String(data.grade));
  await page.getByLabel(/Fecha/).fill(data.date);
  await page.getByLabel(/Objetivo de aprendizaje/).fill(data.objective);
  await page.getByLabel(/Tipo de evidencia/).selectOption({ label: data.type });
  await page.getByLabel(/Descripción de la evidencia/).fill(data.evidence);
  if (data.adjustment) await page.getByLabel(/Ajuste al grupo/).fill(data.adjustment);
  await page.getByRole("button", { name: "Guardar actividad" }).click();
  await page.waitForURL(/\/actividades\/\d+$/);
  await page.getByRole("button", { name: "Generar lista de cotejo" }).click();
  await page.waitForURL(/\/actividades\/\d+\/instrumento$/);
  await page.locator("tbody textarea").first().waitFor();
  return page.locator("tbody textarea").evaluateAll((nodes) => nodes.map((node) => node.value));
}

const oral = await createActivity({ title: "El ciclo del agua", grade: 4, date: "2026-12-01", objective: "Explicar las fases del ciclo del agua", type: "Exposición oral", evidence: "Exposición oral con maqueta", adjustment: "Dar tiempo adicional para preparar la exposición" });
if (!oral.some((x) => x.toLowerCase().includes("maqueta"))) throw new Error("La actividad oral no adaptó el apoyo visual mencionado.");

const fields = page.locator("tbody textarea");
await fields.nth(0).fill("Explica con claridad las fases del ciclo del agua");
await page.getByRole("button", { name: "Eliminar indicador 2" }).click();
await page.getByRole("button", { name: "Agregar indicador" }).click();
await page.locator("tbody textarea").last().fill("Relaciona cada fase con el ciclo completo");
await page.getByRole("button", { name: "Guardar borrador" }).click();
await page.getByText("Cambios guardados correctamente.").waitFor();
await page.reload();
if ((await page.locator("tbody textarea").last().inputValue()) !== "Relaciona cada fase con el ciclo completo") throw new Error("No persistió el borrador.");
await page.locator("tbody textarea").nth(0).fill("Explica con claridad las fases del ciclo del agua usando la maqueta");
await page.getByRole("button", { name: "Aprobar", exact: true }).click();
await page.getByText("Lista de cotejo aprobada y guardada.").waitFor();
await page.screenshot({ path: "/tmp/planeadoc-aprobado.png", fullPage: true });

const written = await createActivity({ title: "Fracciones equivalentes", grade: 5, date: "2026-12-02", objective: "Resolver ejercicios de fracciones equivalentes", type: "Producto escrito", evidence: "Hoja de ejercicios resueltos" });
if (written.some((x) => x.toLowerCase().includes("maqueta"))) throw new Error("El instrumento escrito inventó una maqueta.");
if (JSON.stringify(oral) === JSON.stringify(written)) throw new Error("Los instrumentos no variaron por tipo de evidencia.");

await page.goto(base);
await page.getByRole("link", { name: /El ciclo del agua/ }).first().click();
if (!(await page.getByText("Aprobado", { exact: true }).first().isVisible())) throw new Error("No se recuperó el estado aprobado.");
await page.getByRole("link", { name: "Abrir lista de cotejo" }).click();
if ((await page.locator("tbody textarea").nth(0).inputValue()) !== "Explica con claridad las fases del ciclo del agua usando la maqueta") throw new Error("Aprobar no guardó la edición pendiente.");

const result = { oral, written, approvedIndicators: await page.locator("tbody textarea").evaluateAll((nodes) => nodes.map((node) => node.value)), screenshot: "/tmp/planeadoc-aprobado.png" };
fs.writeFileSync("/tmp/planeadoc-verification.json", JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
await browser.close();

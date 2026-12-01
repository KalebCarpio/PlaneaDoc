import PDFDocument from "pdfkit";
import type { Activity, Checklist, ChecklistApplication } from "./types";

const navy = "#202B25";
const teal = "#245746";
const gray = "#56625B";
const line = "#AAB7AF";

export function fileSlug(text: string) {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

export async function createChecklistPdf(activity: Activity, checklist: Checklist, application: ChecklistApplication | null) {
  const doc = new PDFDocument({ size: "LETTER", margins: { top: 42, right: 42, bottom: 46, left: 42 }, bufferPages: true, info: { Title: `Lista de cotejo - ${activity.title}`, Author: "PlaneaDoc" } });
  const chunks: Buffer[] = []; doc.on("data", chunk => chunks.push(Buffer.from(chunk)));
  const finished = new Promise<Buffer>((resolve, reject) => { doc.on("end", () => resolve(Buffer.concat(chunks))); doc.on("error", reject); });
  const pageWidth = 612; const contentWidth = 528;

  const drawBrand = () => {
    doc.save().rect(0, 0, pageWidth, 792).fill("white").restore();
    doc.roundedRect(42, 42, 28, 28, 5).fill(teal);
    doc.save().strokeColor("white").lineWidth(1.4).rect(49, 47, 13, 17).stroke().moveTo(51, 56).lineTo(54, 59).lineTo(60, 52).stroke().restore();
    doc.fillColor(navy).font("Helvetica-Bold").fontSize(17).text("PlaneaDoc", 78, 47);
    doc.fillColor(gray).font("Helvetica").fontSize(8).text("INSTRUMENTO DE EVALUACIÓN", 430, 51, { width: 140, align: "right" });
    doc.moveTo(42, 80).lineTo(570, 80).strokeColor(teal).lineWidth(1.5).stroke();
  };
  const drawHeader = () => {
    drawBrand(); let y = 94;
    doc.fillColor(navy).font("Helvetica-Bold").fontSize(18).text("Lista de cotejo", 42, y);
    y += 24; doc.fillColor(gray).font("Helvetica").fontSize(9);
    if (activity.schoolName) { doc.text(activity.schoolName, 42, y, { width: contentWidth }); y += 16; }
    const details = [`Grado: ${activity.grade}.º`, `Grupo: ${activity.groupName ?? "________"}`, `Docente: ${activity.teacherName ?? "________________________"}`].join("     ");
    doc.text(details, 42, y, { width: contentWidth }); y += 18;
    doc.fillColor(navy).font("Helvetica-Bold").text(`Actividad: ${activity.title}`, 42, y, { width: contentWidth }); y += 18;
    const label = application?.subjectType ?? "Alumno o equipo";
    doc.fillColor(gray).font("Helvetica").text(`${label}: ${application?.subjectName ?? "____________________________________"}     Fecha de aplicación: ${application?.applicationDate ?? "________________"}`, 42, y, { width: contentWidth }); y += 22;
    const objective = `Objetivo: ${activity.objective}`; const evidence = `Evidencia: ${activity.evidenceDescription}`;
    const objectiveHeight = doc.heightOfString(objective, { width: contentWidth - 20 }); const evidenceHeight = doc.heightOfString(evidence, { width: contentWidth - 20 });
    const contextHeight = objectiveHeight + evidenceHeight + 18;
    doc.roundedRect(42, y, contentWidth, contextHeight, 5).fill("#E7F0EA");
    doc.fillColor(navy).font("Helvetica").fontSize(8.5).text(objective, 52, y + 6, { width: contentWidth - 20 });
    doc.text(evidence, 52, y + 9 + objectiveHeight, { width: contentWidth - 20 });
    return y + contextHeight + 16;
  };
  const tableHeader = (y: number) => {
    doc.rect(42, y, contentWidth, 25).fill(navy);
    doc.fillColor("white").font("Helvetica-Bold").fontSize(8.5).text("INDICADOR", 50, y + 8, { width: 420 });
    doc.text("SÍ", 476, y + 8, { width: 39, align: "center" }); doc.text("NO", 523, y + 8, { width: 39, align: "center" });
    return y + 25;
  };
  let y = tableHeader(drawHeader());
  checklist.indicators.forEach((indicator, index) => {
    doc.font("Helvetica").fontSize(9);
    const textHeight = doc.heightOfString(indicator, { width: 400, lineGap: 2 }); const rowHeight = Math.max(application ? 39 : 48, textHeight + 16);
    if (y + rowHeight > 708) { doc.addPage(); drawBrand(); doc.fillColor(navy).font("Helvetica-Bold").fontSize(10).text(activity.title, 42, 91); y = tableHeader(112); }
    if (index % 2 === 1) doc.rect(42, y, contentWidth, rowHeight).fill("#F6F8F8");
    doc.rect(42, y, contentWidth, rowHeight).strokeColor(line).lineWidth(.5).stroke();
    doc.moveTo(468, y).lineTo(468, y + rowHeight).stroke(); doc.moveTo(515, y).lineTo(515, y + rowHeight).stroke();
    doc.fillColor("#182B35").font("Helvetica").fontSize(9).text(indicator, 50, y + 8, { width: 400, lineGap: 2 });
    const answer = application?.responses[index];
    const boxY = y + rowHeight / 2 - 7;
    doc.rect(484, boxY, 14, 14).strokeColor("#59676E").stroke(); doc.rect(531, boxY, 14, 14).stroke();
    if (answer === true) doc.fillColor(navy).font("Helvetica-Bold").fontSize(12).text("X", 484, boxY + 1, { width: 14, align: "center" });
    if (answer === false) doc.fillColor(navy).font("Helvetica-Bold").fontSize(12).text("X", 531, boxY + 1, { width: 14, align: "center" });
    y += rowHeight;
  });
  const observationHeight = application?.observations ? Math.max(72, doc.heightOfString(application.observations, { width: 508 }) + 35) : 92;
  if (y + observationHeight + 22 > 730) { doc.addPage(); drawBrand(); y = 100; }
  y += 16; doc.fillColor(navy).font("Helvetica-Bold").fontSize(9).text("OBSERVACIONES", 42, y); y += 16;
  doc.roundedRect(42, y, contentWidth, observationHeight, 4).strokeColor(line).stroke();
  if (application?.observations) doc.fillColor("#182B35").font("Helvetica").fontSize(9).text(application.observations, 52, y + 10, { width: 508 });
  const range = doc.bufferedPageRange();
  for (let i = range.start; i < range.start + range.count; i++) { doc.switchToPage(i); doc.fillColor(gray).font("Helvetica").fontSize(7.5).text(`PlaneaDoc · Página ${i + 1} de ${range.count}`, 42, 735, { width: contentWidth, align: "center", lineBreak: false }); }
  doc.end(); return finished;
}

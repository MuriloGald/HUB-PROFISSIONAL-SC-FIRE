"use client";

/**
 * Lista de Presença da turma — nome e CPF de todos os alunos que fizeram
 * check-in, com a mesma identidade visual do Relatório da Turma.
 */

import { jsPDF } from "jspdf";
import { applyPlugin } from "jspdf-autotable";
import { drawCabecalhoInstitucional, desenharTabelaRotulos, MARGIN_LEFT, MARGIN_RIGHT, MARGIN_TOP, PAGE_WIDTH } from "../shared/pdf-branding";
import { formatarDataBR } from "../shared/date-format";
import { formatCPF } from "../shared/formatters";
import type { PresentesTurmaData } from "./relatorio-types";

applyPlugin(jsPDF);

type DocWithAutoTable = jsPDF & {
  autoTable: (options: Record<string, unknown>) => void;
  lastAutoTable: { finalY: number };
};

export function nomeBaseArquivoTurma(data: PresentesTurmaData): string {
  const nome = (data.turma.trainingName || "curso").replace(/\s+/g, "_");
  const dia = (data.turma.data || "").slice(0, 10) || "sem_data";
  return `${nome}_${dia}`;
}

export async function gerarPdfListaPresenca(data: PresentesTurmaData): Promise<string> {
  const doc = new jsPDF() as DocWithAutoTable;
  const contentWidth = PAGE_WIDTH - MARGIN_LEFT - MARGIN_RIGHT;
  const { turma, alunos } = data;

  let y = await drawCabecalhoInstitucional(doc, "Lista de Presença — Alunos Treinados", turma.trainingName || "");

  y = desenharTabelaRotulos(doc, y, [
    [{ label: "Curso", valor: turma.trainingName || "" }],
    [
      { label: "Carga Horária", valor: turma.totalHours != null ? `${turma.totalHours}h` : "" },
      { label: "Data", valor: formatarDataBR(turma.data) || "" },
    ],
    [
      { label: "Cliente", valor: turma.clienteNome || "—" },
      { label: "Instrutor", valor: turma.instrutorNome || "—" },
    ],
    [{ label: "Total de Alunos", valor: String(alunos.length) }],
  ]);

  if (alunos.length === 0) {
    doc.setFontSize(9);
    doc.setFont("helvetica", "italic");
    doc.text("Nenhum check-in registrado nesta turma.", MARGIN_LEFT, y + 10);
  } else {
    doc.autoTable({
      startY: y + 8,
      theme: "grid",
      head: [["Nº", "Nome", "CPF"]],
      body: alunos.map((a, i) => [String(i + 1), a.nome, formatCPF(a.cpf)]),
      headStyles: { fillColor: [220, 220, 220], textColor: 0, fontStyle: "bold", halign: "center", fontSize: 9, cellPadding: 2 },
      styles: { fontSize: 9, cellPadding: 2, textColor: 0, lineColor: 0, lineWidth: 0.2 },
      columnStyles: {
        0: { cellWidth: contentWidth * 0.08, halign: "center" },
        1: { cellWidth: contentWidth * 0.64 },
        2: { cellWidth: contentWidth * 0.28, halign: "center" },
      },
      rowPageBreak: "avoid",
      showHead: "everyPage",
      margin: { left: MARGIN_LEFT, right: MARGIN_RIGHT, top: MARGIN_TOP + 10 },
    });
  }

  const fileName = `Lista_Presenca_${nomeBaseArquivoTurma(data)}.pdf`;
  doc.save(fileName);
  return fileName;
}

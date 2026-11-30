"use client";

/**
 * Planilha (.xlsx) com todos os dados colhidos no check-in da turma: nome, CPF,
 * e-mail, telefone, data/hora, origem e localização (com link do mapa).
 * Mesma lib da mala direta (write-excel-file) — CPF/telefone saem como texto.
 */

import writeXlsxFile from "write-excel-file/browser";
import type { SheetData } from "write-excel-file/browser";
import { formatCPF, formatPhone } from "@/lib/shared/formatters";
import { nomeBaseArquivoTurma } from "./lista-presenca-pdf";
import type { PresentesTurmaData } from "./relatorio-types";

const ORIGEM: Record<string, string> = { qr_code: "QR Code", manual: "Manual" };
const CABECALHO = ["Nº", "Nome", "CPF", "E-mail", "Telefone", "Data/Hora do Check-in", "Origem", "Latitude", "Longitude", "Mapa"];

const fusoSP = { timeZone: "America/Sao_Paulo" } as const;

export async function baixarPlanilhaCheckin(data: PresentesTurmaData): Promise<string> {
  const { turma, alunos } = data;
  const dataTurma = turma.data ? new Date(turma.data).toLocaleDateString("pt-BR", fusoSP) : "";
  const span = CABECALHO.length;

  const sheet: SheetData = [
    [{ value: `Check-in — ${turma.trainingName || "Turma"}`, fontWeight: "bold" as const, fontSize: 14, textColor: "#A81D07", columnSpan: span }],
    [{ value: `Data: ${dataTurma}   |   Cliente: ${turma.clienteNome || "—"}   |   Instrutor: ${turma.instrutorNome || "—"}`, columnSpan: span }],
    [{ value: `Total de alunos: ${alunos.length}`, columnSpan: span }],
    [],
    CABECALHO.map((value) => ({ value, fontWeight: "bold" as const, textColor: "#FFFFFF", backgroundColor: "#A81D07", align: "center" as const })),
    ...alunos.map((a, i) => [
      { value: i + 1, type: Number },
      { value: a.nome, type: String },
      { value: formatCPF(a.cpf), type: String },
      { value: a.email ?? "", type: String },
      { value: a.telefone ? formatPhone(a.telefone) : "", type: String },
      { value: a.checkInEm ? new Date(a.checkInEm).toLocaleString("pt-BR", fusoSP) : "", type: String },
      { value: a.origem ? (ORIGEM[a.origem] ?? a.origem) : "", type: String },
      a.latitude != null ? { value: a.latitude, type: Number } : null,
      a.longitude != null ? { value: a.longitude, type: Number } : null,
      a.latitude != null && a.longitude != null
        ? { value: `HYPERLINK("https://www.google.com/maps?q=${a.latitude},${a.longitude}","Ver no mapa")`, type: "Formula" as const, textColor: "#0563C1" }
        : null,
    ]),
  ];

  const fileName = `Checkin_${nomeBaseArquivoTurma(data)}.xlsx`;
  await writeXlsxFile(sheet, {
    sheet: "Check-in",
    columns: [{ width: 6 }, { width: 38 }, { width: 16 }, { width: 32 }, { width: 18 }, { width: 22 }, { width: 11 }, { width: 12 }, { width: 12 }, { width: 14 }],
    stickyRowsCount: 5,
  }).toFile(fileName);
  return fileName;
}

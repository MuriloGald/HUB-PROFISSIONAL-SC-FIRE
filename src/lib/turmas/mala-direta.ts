/**
 * Planilha de mala direta dos certificados (.xlsx): uma linha por aluno presente
 * na turma. Nome completo e CPF são as colunas que o modelo de certificado usa;
 * e-mail e telefone vão junto para envio. CPF e telefone saem como texto
 * formatado, para o Excel/Word não cortar zeros à esquerda.
 */
import writeXlsxFile from "write-excel-file/browser";
import type { SheetData } from "write-excel-file/browser";
import type { AlunoMalaDireta } from "@/app/actions/turmas";
import { formatCPF, formatPhone } from "@/lib/shared/formatters";

const CABECALHO = ["Nome completo", "CPF", "E-mail", "Telefone"];

function nomeArquivo(turma: string): string {
  const base = (turma || "turma")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "_")
    .slice(0, 80);
  return `Mala_direta_certificados_${base}.xlsx`;
}

export async function baixarPlanilhaMalaDireta(alunos: AlunoMalaDireta[], turma: string): Promise<void> {
  const data: SheetData = [
    CABECALHO.map((value) => ({ value, fontWeight: "bold" as const, backgroundColor: "#FDE7D4" })),
    ...alunos.map((a) => [
      { value: a.nome, type: String },
      { value: formatCPF(a.cpf), type: String },
      { value: a.email ?? "", type: String },
      { value: a.telefone ? formatPhone(a.telefone) : "", type: String },
    ]),
  ];

  await writeXlsxFile(data, {
    sheet: "Certificados",
    columns: [{ width: 42 }, { width: 18 }, { width: 38 }, { width: 18 }],
    stickyRowsCount: 1,
  }).toFile(nomeArquivo(turma));
}

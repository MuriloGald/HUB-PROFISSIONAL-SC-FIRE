import type { Servico } from "./types";
import { diasOrdenados, horasTotais, primeiroDia } from "./helpers";

/** Teto anual do MEI: R$ 81 mil em 2026; R$ 110 mil a partir de 2027 e R$ 140 mil a partir de 2028 (LC 238/2026). */
export const TETO_MEI: Record<number, number> = { 2026: 81000, 2027: 110000, 2028: 140000 };
export const tetoMei = (ano: number) => TETO_MEI[ano] ?? (ano > 2028 ? 140000 : 81000);

/** Dias combinados para o cliente pagar depois da emissão da NF. */
export const PRAZO_PAGAMENTO_DIAS = 30;

export interface Periodo {
  ano: number;
  /** 1–12, ou 0 para o ano todo. */
  mes: number;
}

const doPeriodo = (iso: string | null | undefined, p: Periodo) =>
  Boolean(iso) && Number(iso!.slice(0, 4)) === p.ano && (p.mes === 0 || Number(iso!.slice(5, 7)) === p.mes);

const ativo = (s: Servico) => s.status !== "Cancelado";
const foiFaturado = (s: Servico) => s.status === "Faturado" || s.status === "Pago";

/** Data em que a NF foi emitida (cai para a conclusão se a emissão não foi preenchida). */
export const dataFaturamento = (s: Servico) => s.emissao || s.concluido_em || "";
/** Data em que o dinheiro entrou. */
export const dataRecebimento = (s: Servico) => (s.status === "Pago" ? s.pagamento || s.concluido_em || "" : "");

export interface Soma {
  qtd: number;
  valor: number;
  horas: number;
}
const zero = (): Soma => ({ qtd: 0, valor: 0, horas: 0 });
const somar = (acc: Soma, s: Servico) => {
  acc.qtd += 1;
  acc.valor += Number(s.valor) || 0;
  acc.horas += horasTotais(s);
  return acc;
};

export interface LinhaGrupo extends Soma {
  nome: string;
  faturado: number;
  recebido: number;
}

function agrupar(lista: Servico[], chave: (s: Servico) => string): LinhaGrupo[] {
  const m = new Map<string, LinhaGrupo>();
  for (const s of lista) {
    const k = chave(s) || "—";
    const g = m.get(k) ?? { nome: k, ...zero(), faturado: 0, recebido: 0 };
    somar(g, s);
    if (foiFaturado(s)) g.faturado += Number(s.valor) || 0;
    if (s.status === "Pago") g.recebido += Number(s.valor) || 0;
    m.set(k, g);
  }
  return [...m.values()].sort((a, b) => b.valor - a.valor);
}

export interface MesLinha {
  mes: number; // 1–12
  producao: number;
  faturado: number;
  recebido: number;
}

export interface Pendencia {
  servico: Servico;
  emitidoEm: string;
  diasDesdeEmissao: number;
  atrasado: boolean;
}

export interface RelatorioCarteira {
  producao: Soma;
  faturado: Soma;
  recebido: Soma;
  /** Fotografia de hoje, independe do período escolhido. */
  aFaturar: Soma;
  aReceber: Soma;
  agendado: Soma;
  atrasadoReceber: Soma;
  mei: { ano: number; teto: number; faturado: number; restante: number; pct: number };
  meses: MesLinha[];
  porModalidade: LinhaGrupo[];
  porCliente: LinhaGrupo[];
  recebimentos: Servico[];
  pendentes: Pendencia[];
}

const diasEntre = (deIso: string, ateIso: string) =>
  Math.round((new Date(`${ateIso}T12:00:00`).getTime() - new Date(`${deIso}T12:00:00`).getTime()) / 86_400_000);

export function montarRelatorio(servicos: Servico[], periodo: Periodo, hoje: string): RelatorioCarteira {
  const todos = servicos.filter(ativo);

  const producaoLista = todos.filter((s) => doPeriodo(primeiroDia(s), periodo));
  const faturadosLista = todos.filter((s) => foiFaturado(s) && doPeriodo(dataFaturamento(s), periodo));
  const recebidosLista = todos.filter((s) => s.status === "Pago" && doPeriodo(dataRecebimento(s), periodo));

  const pendentes: Pendencia[] = todos
    .filter((s) => s.status === "Faturado")
    .map((s) => {
      const emitidoEm = dataFaturamento(s);
      const dias = emitidoEm ? diasEntre(emitidoEm, hoje) : 0;
      return { servico: s, emitidoEm, diasDesdeEmissao: dias, atrasado: dias > PRAZO_PAGAMENTO_DIAS };
    })
    .sort((a, b) => b.diasDesdeEmissao - a.diasDesdeEmissao);

  const meses: MesLinha[] = Array.from({ length: 12 }, (_, i) => ({ mes: i + 1, producao: 0, faturado: 0, recebido: 0 }));
  for (const s of todos) {
    const v = Number(s.valor) || 0;
    const pd = primeiroDia(s);
    if (pd && Number(pd.slice(0, 4)) === periodo.ano) meses[Number(pd.slice(5, 7)) - 1].producao += v;
    const df = dataFaturamento(s);
    if (foiFaturado(s) && df && Number(df.slice(0, 4)) === periodo.ano) meses[Number(df.slice(5, 7)) - 1].faturado += v;
    const dr = dataRecebimento(s);
    if (dr && Number(dr.slice(0, 4)) === periodo.ano) meses[Number(dr.slice(5, 7)) - 1].recebido += v;
  }

  const faturadoAno = meses.reduce((t, m) => t + m.faturado, 0);
  const teto = tetoMei(periodo.ano);

  return {
    producao: producaoLista.reduce(somar, zero()),
    faturado: faturadosLista.reduce(somar, zero()),
    recebido: recebidosLista.reduce(somar, zero()),
    aFaturar: todos.filter((s) => s.status === "Concluído aguardando Faturamento").reduce(somar, zero()),
    aReceber: todos.filter((s) => s.status === "Faturado").reduce(somar, zero()),
    agendado: todos
      .filter((s) => s.status === "Cliente Fechado" || s.status === "Serviço Agendado" || s.status === "Em Execução")
      .reduce(somar, zero()),
    atrasadoReceber: pendentes.filter((p) => p.atrasado).map((p) => p.servico).reduce(somar, zero()),
    mei: { ano: periodo.ano, teto, faturado: faturadoAno, restante: Math.max(0, teto - faturadoAno), pct: teto ? Math.min(100, (faturadoAno / teto) * 100) : 0 },
    meses,
    porModalidade: agrupar(producaoLista, (s) => s.modalidade),
    porCliente: agrupar(producaoLista, (s) => s.empresa.trim().toUpperCase()),
    recebimentos: recebidosLista.sort((a, b) => dataRecebimento(b).localeCompare(dataRecebimento(a))),
    pendentes,
  };
}

/** Anos que têm algum serviço, mais o ano de hoje, do mais novo para o mais antigo. */
export function anosDisponiveis(servicos: Servico[], hoje: string): number[] {
  const set = new Set<number>([Number(hoje.slice(0, 4))]);
  for (const s of servicos) {
    for (const d of diasOrdenados(s)) set.add(Number(d.data.slice(0, 4)));
    for (const iso of [s.emissao, s.pagamento]) if (iso) set.add(Number(iso.slice(0, 4)));
  }
  return [...set].sort((a, b) => b - a);
}

const csvCel = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;

/** CSV (separador ;, números com vírgula) dos recebimentos do período, pronto para abrir no Excel em pt-BR. */
export function csvRecebimentos(lista: Servico[]): string {
  const cab = ["Pagamento", "Cliente", "Modalidade", "Dias", "Horas", "NF", "Emissão", "Valor"];
  const linhas = lista.map((s) =>
    [
      dataRecebimento(s),
      s.empresa,
      s.modalidade,
      diasOrdenados(s)
        .map((d) => d.data)
        .join(" "),
      horasTotais(s),
      s.nf ?? "",
      s.emissao ?? "",
      String(Number(s.valor) || 0).replace(".", ","),
    ]
      .map(csvCel)
      .join(";")
  );
  return "﻿" + [cab.map(csvCel).join(";"), ...linhas].join("\r\n");
}

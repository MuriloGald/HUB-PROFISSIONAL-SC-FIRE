import type { DiaServico, Servico, StatusServico } from "./types";
import { STATUS_FLUXO } from "./types";

export const brl = (n: number | null | undefined) =>
  (n ?? 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const hojeISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export const diasOrdenados = (s: Pick<Servico, "dias">): DiaServico[] =>
  [...(s.dias ?? [])].filter((d) => d.data).sort((a, b) => a.data.localeCompare(b.data));

export const horasTotais = (s: Pick<Servico, "dias">) =>
  (s.dias ?? []).reduce((t, d) => t + (Number(d.horas) || 0), 0);

export const primeiroDia = (s: Pick<Servico, "dias">) => diasOrdenados(s)[0]?.data ?? "";
export const ultimoDia = (s: Pick<Servico, "dias">) => {
  const d = diasOrdenados(s);
  return d.length ? d[d.length - 1].data : "";
};

/** "10/12" ou "10/12 e 11/12" ou "10/12 a 15/12 (3 dias)". */
export function resumoDatas(s: Pick<Servico, "dias">): string {
  const d = diasOrdenados(s);
  if (!d.length) return "Sem data";
  const f = (iso: string) => iso.slice(8, 10) + "/" + iso.slice(5, 7);
  if (d.length === 1) return f(d[0].data);
  if (d.length === 2) return `${f(d[0].data)} e ${f(d[1].data)}`;
  return `${f(d[0].data)} a ${f(d[d.length - 1].data)} (${d.length} dias)`;
}

export const proximoStatus = (st: StatusServico): StatusServico | null => {
  const i = STATUS_FLUXO.indexOf(st as (typeof STATUS_FLUXO)[number]);
  return i >= 0 && i < STATUS_FLUXO.length - 1 ? STATUS_FLUXO[i + 1] : null;
};

/** Faturado e ainda não pago. */
export const aReceber = (s: Servico) => s.status === "Faturado";
export const aFaturar = (s: Servico) => s.status === "Concluído aguardando Faturamento";

export function monthKey(iso: string) {
  return iso.slice(0, 7);
}

export function formatarMes(ano: number, mes0: number) {
  const nome = new Date(ano, mes0, 1).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  return nome.charAt(0).toUpperCase() + nome.slice(1);
}

/** Células de um mês (começando no domingo); null = vazio. */
export function celulasDoMes(ano: number, mes0: number): (string | null)[] {
  const primeiro = new Date(ano, mes0, 1).getDay();
  const total = new Date(ano, mes0 + 1, 0).getDate();
  const cel: (string | null)[] = Array(primeiro).fill(null);
  for (let d = 1; d <= total; d++) {
    cel.push(`${ano}-${String(mes0 + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`);
  }
  while (cel.length % 7) cel.push(null);
  return cel;
}

"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Download, Landmark, TrendingUp, Wallet, Hourglass, FileText, CalendarClock } from "lucide-react";
import { anosDisponiveis, csvRecebimentos, dataRecebimento, montarRelatorio, PRAZO_PAGAMENTO_DIAS, type LinhaGrupo } from "@/lib/servicos/carteira";
import { brl, hojeISO, resumoDatas } from "@/lib/servicos/helpers";
import { formatDateBR } from "@/lib/shared/formatters";
import type { Servico } from "@/lib/servicos/types";

const MESES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
const MESES_LONGOS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

const select =
  "px-3 py-2 text-sm text-foreground bg-card border border-border rounded-xl focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/10";

export function CarteiraPainel({ servicos }: { servicos: Servico[] }) {
  const hoje = hojeISO();
  const anos = useMemo(() => anosDisponiveis(servicos, hoje), [servicos, hoje]);
  const [ano, setAno] = useState(anos[0]);
  const [mes, setMes] = useState(0);

  const r = useMemo(() => montarRelatorio(servicos, { ano, mes }, hoje), [servicos, ano, mes, hoje]);
  const rotulo = mes === 0 ? `${ano}` : `${MESES_LONGOS[mes - 1]} de ${ano}`;
  const maxMes = Math.max(1, ...r.meses.map((m) => Math.max(m.faturado, m.recebido)));

  function baixarCsv() {
    const blob = new Blob([csvRecebimentos(r.recebimentos)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `carteira-recebimentos-${ano}${mes ? "-" + String(mes).padStart(2, "0") : ""}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground font-display">Carteira</h1>
          <p className="text-sm text-muted-foreground mt-1">Relatório financeiro da sua participação nos serviços. Só você vê.</p>
        </div>
        <div className="flex gap-2">
          <select className={select} value={ano} onChange={(e) => setAno(Number(e.target.value))} aria-label="Ano">
            {anos.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
          <select className={select} value={mes} onChange={(e) => setMes(Number(e.target.value))} aria-label="Mês">
            <option value={0}>Ano todo</option>
            {MESES_LONGOS.map((m, i) => (
              <option key={m} value={i + 1}>
                {m.charAt(0).toUpperCase() + m.slice(1)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Período escolhido */}
      <section className="space-y-2">
        <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground">Em {rotulo}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Card icon={Wallet} titulo="Recebido" valor={brl(r.recebido.valor)} nota={`${r.recebido.qtd} serviço(s) pagos neste período`} destaque />
          <Card icon={FileText} titulo="Faturado" valor={brl(r.faturado.valor)} nota={`${r.faturado.qtd} NF(s) emitida(s)`} />
          <Card icon={TrendingUp} titulo="Produção" valor={brl(r.producao.valor)} nota={`${r.producao.qtd} serviço(s) · ${r.producao.horas}h realizadas ou agendadas`} />
        </div>
      </section>

      {/* Hoje */}
      <section className="space-y-2">
        <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground">Em aberto hoje</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Card icon={Hourglass} titulo="A faturar" valor={brl(r.aFaturar.valor)} nota={`${r.aFaturar.qtd} concluído(s), falta emitir a NF`} />
          <Card icon={Wallet} titulo="A receber" valor={brl(r.aReceber.valor)} nota={`${r.aReceber.qtd} NF(s) emitida(s), aguardando pagamento`} />
          <Card icon={CalendarClock} titulo="Agendado" valor={brl(r.agendado.valor)} nota={`${r.agendado.qtd} serviço(s) a realizar`} />
        </div>
        {r.atrasadoReceber.qtd > 0 && (
          <p className="flex items-center gap-2 text-xs font-semibold text-red-600 dark:text-red-400">
            <AlertTriangle className="w-4 h-4" /> {brl(r.atrasadoReceber.valor)} em {r.atrasadoReceber.qtd} NF(s) com mais de {PRAZO_PAGAMENTO_DIAS} dias sem pagamento.
          </p>
        )}
      </section>

      {/* Teto MEI */}
      <section className="rounded-2xl bg-card border border-border p-5 space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
            <Landmark className="w-4 h-4 text-red-600" /> Teto do MEI em {r.mei.ano}
          </h2>
          <span className="text-xs text-muted-foreground">Faturado no ano: {brl(r.mei.faturado)} de {brl(r.mei.teto)}</span>
        </div>
        <div className="h-3 rounded-full bg-muted overflow-hidden" role="progressbar" aria-valuenow={Math.round(r.mei.pct)} aria-valuemin={0} aria-valuemax={100} aria-label="Uso do teto do MEI">
          <div
            className={`h-full rounded-full ${r.mei.pct >= 90 ? "bg-red-600" : r.mei.pct >= 70 ? "bg-amber-500" : "bg-gradient-to-r from-red-600 to-orange-500"}`}
            style={{ width: `${r.mei.pct}%` }}
          />
        </div>
        <p className="text-xs text-muted-foreground">
          {r.mei.pct.toFixed(0)}% usado · restam {brl(r.mei.restante)}. Conta as NFs emitidas no ano (faturado + pago). Teto: R$ 81 mil em 2026, R$ 110 mil em 2027 e R$ 140 mil a partir de 2028.
        </p>
      </section>

      {/* Mês a mês */}
      <section className="rounded-2xl bg-card border border-border p-5 space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="text-sm font-bold text-foreground">Mês a mês em {ano}</h2>
          <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
            <Legenda cor="bg-violet-500" texto="Faturado" />
            <Legenda cor="bg-emerald-500" texto="Recebido" />
          </div>
        </div>
        <div className="grid grid-cols-12 gap-1.5 items-end h-40">
          {r.meses.map((m) => (
            <button
              key={m.mes}
              type="button"
              onClick={() => setMes(mes === m.mes ? 0 : m.mes)}
              className={`h-full flex flex-col justify-end gap-1 rounded-lg px-0.5 ${mes === m.mes ? "bg-muted" : "hover:bg-muted/60"}`}
              title={`${MESES[m.mes - 1]}: faturado ${brl(m.faturado)} · recebido ${brl(m.recebido)}`}
              aria-label={`${MESES[m.mes - 1]}: faturado ${brl(m.faturado)}, recebido ${brl(m.recebido)}`}
            >
              <div className="flex items-end justify-center gap-0.5 flex-1">
                <div className="w-1/2 max-w-3 rounded-t bg-violet-500" style={{ height: `${(m.faturado / maxMes) * 100}%` }} />
                <div className="w-1/2 max-w-3 rounded-t bg-emerald-500" style={{ height: `${(m.recebido / maxMes) * 100}%` }} />
              </div>
              <span className="text-[10px] text-center text-muted-foreground">{MESES[m.mes - 1]}</span>
            </button>
          ))}
        </div>
        <p className="text-[11px] text-muted-foreground">Clique num mês para filtrar o relatório.</p>
      </section>

      <div className="grid lg:grid-cols-2 gap-6">
        <Tabela titulo={`Por modalidade em ${rotulo}`} linhas={r.porModalidade} vazio="Nenhum serviço no período." />
        <Tabela titulo={`Por cliente em ${rotulo}`} linhas={r.porCliente.slice(0, 10)} vazio="Nenhum serviço no período." />
      </div>

      {/* A receber */}
      <section className="rounded-2xl bg-card border border-border p-5 space-y-3">
        <h2 className="text-sm font-bold text-foreground">Notas a receber</h2>
        {r.pendentes.length === 0 ? (
          <p className="text-xs text-muted-foreground">Nenhuma NF aguardando pagamento.</p>
        ) : (
          <ul className="divide-y divide-border">
            {r.pendentes.map((p) => (
              <li key={p.servico.id} className="py-2.5 flex items-center justify-between gap-3 flex-wrap">
                <Link href={`/servicos/${p.servico.id}`} className="min-w-0 hover:text-red-600 transition-colors">
                  <span className="text-sm font-semibold text-foreground">{p.servico.empresa}</span>
                  <span className="block text-xs text-muted-foreground">
                    NF {p.servico.nf || "—"} · emitida em {formatDateBR(p.emitidoEm) || "—"} · {p.diasDesdeEmissao} dia(s)
                  </span>
                </Link>
                <div className="flex items-center gap-2">
                  {p.atrasado && <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-500/10 text-red-600">Atrasada</span>}
                  <span className="text-sm font-bold tabular-nums text-foreground">{brl(p.servico.valor)}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Recebimentos */}
      <section className="rounded-2xl bg-card border border-border p-5 space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="text-sm font-bold text-foreground">Recebimentos em {rotulo}</h2>
          <button
            type="button"
            onClick={baixarCsv}
            disabled={r.recebimentos.length === 0}
            className="px-3 py-1.5 text-[11px] font-semibold rounded-full border border-border bg-muted hover:bg-card text-foreground flex items-center gap-1.5 disabled:opacity-40"
          >
            <Download className="w-3.5 h-3.5" /> Baixar CSV
          </button>
        </div>
        {r.recebimentos.length === 0 ? (
          <p className="text-xs text-muted-foreground">Nenhum pagamento neste período.</p>
        ) : (
          <>
            <ul className="divide-y divide-border">
              {r.recebimentos.map((s) => (
                <li key={s.id} className="py-2.5 flex items-center justify-between gap-3 flex-wrap">
                  <Link href={`/servicos/${s.id}`} className="min-w-0 hover:text-red-600 transition-colors">
                    <span className="text-sm font-semibold text-foreground">{s.empresa}</span>
                    <span className="block text-xs text-muted-foreground">
                      {s.modalidade} · {resumoDatas(s)} · NF {s.nf || "—"} · pago em {formatDateBR(dataRecebimento(s))}
                    </span>
                  </Link>
                  <span className="text-sm font-bold tabular-nums text-foreground">{brl(s.valor)}</span>
                </li>
              ))}
            </ul>
            <div className="flex justify-between border-t border-border pt-3 text-sm font-bold text-foreground">
              <span>Total recebido</span>
              <span className="tabular-nums">{brl(r.recebido.valor)}</span>
            </div>
          </>
        )}
      </section>
    </div>
  );
}

function Card({ icon: Icon, titulo, valor, nota, destaque }: { icon: React.ElementType; titulo: string; valor: string; nota: string; destaque?: boolean }) {
  return (
    <div className={`rounded-2xl border p-4 ${destaque ? "bg-gradient-to-br from-red-600/10 to-orange-500/10 border-orange-500/30" : "bg-card border-border"}`}>
      <div className="flex items-center gap-2 text-muted-foreground text-xs font-semibold uppercase tracking-wide">
        <Icon className="w-4 h-4" /> {titulo}
      </div>
      <div className="mt-2 text-2xl font-extrabold text-foreground tabular-nums">{valor}</div>
      <div className="text-[11px] text-muted-foreground mt-0.5">{nota}</div>
    </div>
  );
}

function Legenda({ cor, texto }: { cor: string; texto: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`inline-block w-2.5 h-2.5 rounded-sm ${cor}`} /> {texto}
    </span>
  );
}

function Tabela({ titulo, linhas, vazio }: { titulo: string; linhas: LinhaGrupo[]; vazio: string }) {
  return (
    <section className="rounded-2xl bg-card border border-border p-5 space-y-3">
      <h2 className="text-sm font-bold text-foreground">{titulo}</h2>
      {linhas.length === 0 ? (
        <p className="text-xs text-muted-foreground">{vazio}</p>
      ) : (
        <table className="w-full text-sm">
          <thead className="text-left text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
            <tr>
              <th className="pb-2">Nome</th>
              <th className="pb-2 text-right">Serv.</th>
              <th className="pb-2 text-right">Horas</th>
              <th className="pb-2 text-right">Valor</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {linhas.map((l) => (
              <tr key={l.nome}>
                <td className="py-2 text-foreground font-medium">{l.nome}</td>
                <td className="py-2 text-right tabular-nums text-muted-foreground">{l.qtd}</td>
                <td className="py-2 text-right tabular-nums text-muted-foreground">{l.horas || "—"}</td>
                <td className="py-2 text-right tabular-nums font-semibold text-foreground">{brl(l.valor)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Lock } from "lucide-react";
import { alternarBloqueio, listarOcupacao } from "@/app/actions/servicos";
import { celulasDoMes, formatarMes, hojeISO } from "@/lib/servicos/helpers";
import type { Designacao, OcupacaoDia, Servico } from "@/lib/servicos/types";

interface Props {
  /** gestor = coordenador (vê os próprios serviços e "ocupado" dos demais); instrutor = só a própria agenda. */
  modo: "gestor" | "instrutor";
  euId: string;
  servicos?: Servico[];
  designacoes: Designacao[];
  nomes?: Record<string, string>;
}

const SEMANA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

export function AgendaMes({ modo, euId, servicos = [], designacoes, nomes = {} }: Props) {
  const hoje = hojeISO();
  const [ano, setAno] = useState(Number(hoje.slice(0, 4)));
  const [mes0, setMes0] = useState(Number(hoje.slice(5, 7)) - 1);
  const [ocupacao, setOcupacao] = useState<OcupacaoDia[]>([]);
  const [erro, setErro] = useState("");

  const celulas = useMemo(() => celulasDoMes(ano, mes0), [ano, mes0]);
  const inicio = celulas.find(Boolean) as string;
  const fim = [...celulas].reverse().find(Boolean) as string;

  const [recarga, setRecarga] = useState(0);

  useEffect(() => {
    let vivo = true;
    listarOcupacao(inicio, fim).then((r) => {
      if (!vivo) return;
      if (r.error) setErro(r.error);
      else setOcupacao(r.data);
    });
    return () => {
      vivo = false;
    };
  }, [inicio, fim, recarga]);

  function mudarMes(delta: number) {
    const d = new Date(ano, mes0 + delta, 1);
    setAno(d.getFullYear());
    setMes0(d.getMonth());
  }

  async function bloquear(dia: string) {
    if (modo !== "instrutor") return;
    setErro("");
    const r = await alternarBloqueio(dia);
    if (r.error) setErro(r.error);
    else setRecarga((n) => n + 1);
  }

  const porDia = useMemo(() => {
    const m = new Map<string, React.ReactNode[]>();
    const add = (dia: string, el: React.ReactNode) => m.set(dia, [...(m.get(dia) ?? []), el]);

    if (modo === "gestor") {
      servicos
        .filter((s) => s.status !== "Cancelado")
        .forEach((s) =>
          s.dias.forEach((d) =>
            add(
              d.data,
              <span key={`s${s.id}${d.data}`} className="block truncate rounded px-1.5 py-0.5 text-[10.5px] font-semibold bg-red-500/10 text-red-700 dark:text-orange-300">
                {s.empresa}
              </span>
            )
          )
        );
    }

    designacoes.forEach((g) =>
      g.dias.forEach((dia) =>
        add(
          dia,
          <span key={`g${g.id}${dia}`} className="block truncate rounded px-1.5 py-0.5 text-[10.5px] font-semibold bg-sky-500/10 text-sky-700 dark:text-sky-300">
            {modo === "gestor" ? `${g.instrutor_id ? nomes[g.instrutor_id] ?? "Instrutor" : g.instrutor_nome} · ` : ""}
            {g.empresa}
          </span>
        )
      )
    );

    ocupacao.forEach((o) => {
      const proprio = o.user_id === euId;
      if (modo === "gestor") {
        if (proprio || o.origem === "designacao") return; // meus serviços e designações já aparecem acima com detalhe
        add(
          o.data,
          <span key={`o${o.user_id}${o.data}${o.origem}`} className="block truncate rounded px-1.5 py-0.5 text-[10.5px] font-medium bg-muted text-muted-foreground flex items-center gap-1">
            <Lock className="w-2.5 h-2.5 inline flex-shrink-0" /> {nomes[o.user_id] ?? "Instrutor"} ocupado
          </span>
        );
      } else if (proprio && o.origem === "bloqueio") {
        add(
          o.data,
          <span key={`b${o.data}`} className="block truncate rounded px-1.5 py-0.5 text-[10.5px] font-medium bg-muted text-muted-foreground flex items-center gap-1">
            <Lock className="w-2.5 h-2.5 inline flex-shrink-0" /> Bloqueado
          </span>
        );
      }
    });
    return m;
  }, [modo, servicos, designacoes, ocupacao, euId, nomes]);

  return (
    <div className="rounded-2xl bg-card border border-border p-4">
      <div className="flex items-center justify-between mb-3">
        <button type="button" onClick={() => mudarMes(-1)} className="p-2 rounded-lg hover:bg-muted" aria-label="Mês anterior">
          <ChevronLeft className="w-4 h-4" />
        </button>
        <h2 className="text-base font-bold text-foreground">{formatarMes(ano, mes0)}</h2>
        <button type="button" onClick={() => mudarMes(1)} className="p-2 rounded-lg hover:bg-muted" aria-label="Próximo mês">
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-px text-[10px] font-bold uppercase tracking-wide text-muted-foreground mb-1">
        {SEMANA.map((d) => (
          <div key={d} className="text-center py-1">
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {celulas.map((dia, i) =>
          dia ? (
            <button
              key={dia}
              type="button"
              onClick={() => bloquear(dia)}
              disabled={modo !== "instrutor"}
              className={`min-h-[84px] rounded-lg border p-1 text-left align-top flex flex-col gap-0.5 ${
                dia === hoje ? "border-red-500" : "border-border"
              } ${modo === "instrutor" ? "hover:bg-muted cursor-pointer" : "cursor-default"}`}
              title={modo === "instrutor" ? "Clique para marcar ou desmarcar como ocupado" : undefined}
            >
              <span className={`text-[11px] font-bold ${dia === hoje ? "text-red-600" : "text-muted-foreground"}`}>{Number(dia.slice(8))}</span>
              {porDia.get(dia)}
            </button>
          ) : (
            <div key={`v${i}`} />
          )
        )}
      </div>

      {modo === "instrutor" && <p className="text-[11px] text-muted-foreground mt-3">Clique num dia para marcar ou desmarcar &ldquo;ocupado&rdquo;. O coordenador vê só que você está indisponível, sem detalhes.</p>}
      {erro && <p className="text-sm text-red-600 mt-2">{erro}</p>}
    </div>
  );
}

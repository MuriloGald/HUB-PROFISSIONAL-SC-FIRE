"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { ChevronLeft, ChevronRight, Lock, LockOpen } from "lucide-react";
import { fecharAgenda, listarOcupacao, meusBloqueios, reabrirDia } from "@/app/actions/servicos";
import { celulasDoMes, formatarMes, hojeISO } from "@/lib/servicos/helpers";
import { formatDateBR } from "@/lib/shared/formatters";
import {
  MOTIVOS_BLOQUEIO,
  rotuloMotivo,
  type BloqueioProprio,
  type Designacao,
  type MotivoBloqueio,
  type OcupacaoDia,
  type Servico,
} from "@/lib/servicos/types";

interface Props {
  /** gestor = coordenador (vê os próprios serviços e "ocupado" dos demais); instrutor = só a própria agenda. */
  modo: "gestor" | "instrutor";
  euId: string;
  servicos?: Servico[];
  designacoes: Designacao[];
  nomes?: Record<string, string>;
}

const SEMANA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const input =
  "w-full px-3 py-2 text-sm text-foreground bg-card border border-border rounded-xl focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/10";
const label = "block text-xs font-semibold text-muted-foreground mb-1";

export function AgendaMes({ modo, euId, servicos = [], designacoes, nomes = {} }: Props) {
  const hoje = hojeISO();
  const [ano, setAno] = useState(Number(hoje.slice(0, 4)));
  const [mes0, setMes0] = useState(Number(hoje.slice(5, 7)) - 1);
  const [ocupacao, setOcupacao] = useState<OcupacaoDia[]>([]);
  const [meus, setMeus] = useState<BloqueioProprio[]>([]);
  const [erro, setErro] = useState("");
  const [recarga, setRecarga] = useState(0);
  const [pendente, iniciar] = useTransition();

  // formulário "Fechar agenda"
  const [de, setDe] = useState(hoje);
  const [ate, setAte] = useState("");
  const [motivo, setMotivo] = useState<MotivoBloqueio>("compromisso_pessoal");
  const [nota, setNota] = useState("");
  const [aviso, setAviso] = useState("");

  const celulas = useMemo(() => celulasDoMes(ano, mes0), [ano, mes0]);
  const inicio = celulas.find(Boolean) as string;
  const fim = [...celulas].reverse().find(Boolean) as string;

  useEffect(() => {
    let vivo = true;
    Promise.all([listarOcupacao(inicio, fim), meusBloqueios(inicio, fim)]).then(([o, b]) => {
      if (!vivo) return;
      if (o.error) setErro(o.error);
      else setOcupacao(o.data);
      if (!b.error) setMeus(b.data);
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

  function fechar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setAviso("");
    iniciar(async () => {
      const r = await fecharAgenda({ de, ate: ate || undefined, motivo, nota });
      if (r.error) return setErro(r.error);
      setAviso(`${r.fechados} dia(s) fechado(s).`);
      setNota("");
      setRecarga((n) => n + 1);
    });
  }

  function reabrir(id: string) {
    setErro("");
    iniciar(async () => {
      const r = await reabrirDia(id);
      if (r.error) setErro(r.error);
      else setRecarga((n) => n + 1);
    });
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

    // Meus dias fechados: aqui o motivo aparece, porque é a minha agenda.
    meus.forEach((b) =>
      add(
        b.data,
        <span key={`m${b.id}`} className="block truncate rounded px-1.5 py-0.5 text-[10.5px] font-medium bg-muted text-foreground flex items-center gap-1">
          <Lock className="w-2.5 h-2.5 inline flex-shrink-0" /> {rotuloMotivo(b.motivo)}
        </span>
      )
    );

    // Dos outros logins o coordenador vê só "ocupado", sem motivo.
    if (modo === "gestor") {
      ocupacao.forEach((o) => {
        if (o.user_id === euId || o.origem === "designacao") return; // minhas coisas e designações já aparecem acima, com detalhe
        add(
          o.data,
          <span key={`o${o.user_id}${o.data}${o.origem}`} className="block truncate rounded px-1.5 py-0.5 text-[10.5px] font-medium bg-muted text-muted-foreground flex items-center gap-1">
            <Lock className="w-2.5 h-2.5 inline flex-shrink-0" /> {nomes[o.user_id] ?? "Instrutor"} ocupado
          </span>
        );
      });
    }
    return m;
  }, [modo, servicos, designacoes, ocupacao, meus, euId, nomes]);

  return (
    <div className="space-y-6">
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
                onClick={() => {
                  setDe(dia);
                  setAte("");
                  setAviso("");
                }}
                className={`min-h-[84px] rounded-lg border p-1 text-left align-top flex flex-col gap-0.5 hover:bg-muted ${
                  dia === hoje ? "border-red-500" : dia === de ? "border-foreground/40" : "border-border"
                }`}
                title="Clique para preencher a data em Fechar agenda"
              >
                <span className={`text-[11px] font-bold ${dia === hoje ? "text-red-600" : "text-muted-foreground"}`}>{Number(dia.slice(8))}</span>
                {porDia.get(dia)}
              </button>
            ) : (
              <div key={`v${i}`} />
            )
          )}
        </div>
      </div>

      <form onSubmit={fechar} className="rounded-2xl bg-card border border-border p-5 space-y-4">
        <div>
          <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
            <Lock className="w-4 h-4 text-red-600" /> Fechar agenda
          </h2>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            {modo === "gestor"
              ? "Marque dias em que você não pode atender. Fica só na sua agenda; os motivos aparecem só para você."
              : "Marque os dias em que você está indisponível. O coordenador vê só \"ocupado\", nunca o motivo."}
          </p>
        </div>
        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className={label}>De *</label>
            <input className={input} type="date" value={de} onChange={(e) => setDe(e.target.value)} required />
          </div>
          <div>
            <label className={label}>Até (opcional)</label>
            <input className={input} type="date" value={ate} min={de} onChange={(e) => setAte(e.target.value)} />
          </div>
          <div>
            <label className={label}>Motivo *</label>
            <select className={input} value={motivo} onChange={(e) => setMotivo(e.target.value as MotivoBloqueio)}>
              {MOTIVOS_BLOQUEIO.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className={label}>Anotação (só você vê)</label>
          <input className={input} value={nota} onChange={(e) => setNota(e.target.value)} maxLength={200} placeholder="Ex.: consulta médica; vistoria no Edifício X" />
        </div>
        {erro && <p className="text-sm text-red-600">{erro}</p>}
        {aviso && <p className="text-sm text-emerald-600">{aviso}</p>}
        <button
          type="submit"
          disabled={pendente}
          className="px-5 py-2 bg-gradient-to-r from-red-600 to-orange-500 text-white text-xs font-semibold rounded-full shadow-lg shadow-orange-500/20 disabled:opacity-50"
        >
          Fechar agenda
        </button>
      </form>

      <div className="rounded-2xl bg-card border border-border p-5 space-y-3">
        <h2 className="text-sm font-bold text-foreground">Meus dias fechados em {formatarMes(ano, mes0)}</h2>
        {meus.length === 0 ? (
          <p className="text-xs text-muted-foreground">Nenhum dia fechado neste mês.</p>
        ) : (
          <ul className="divide-y divide-border">
            {meus.map((b) => (
              <li key={b.id} className="py-2 flex items-center justify-between gap-3">
                <span className="text-sm text-foreground">
                  <strong className="tabular-nums">{formatDateBR(b.data).slice(0, 5)}</strong> · {rotuloMotivo(b.motivo)}
                  {b.nota ? <span className="text-muted-foreground"> · {b.nota}</span> : null}
                </span>
                <button
                  type="button"
                  onClick={() => reabrir(b.id)}
                  disabled={pendente}
                  className="p-1.5 rounded-md text-muted-foreground hover:text-red-600 hover:bg-muted flex items-center gap-1 text-[11px] font-semibold"
                  title="Reabrir este dia"
                >
                  <LockOpen className="w-3.5 h-3.5" /> Reabrir
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

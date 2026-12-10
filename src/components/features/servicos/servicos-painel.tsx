"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CalendarDays, Plus, Search, Wallet, FileText, Briefcase } from "lucide-react";
import { mudarStatusServico } from "@/app/actions/servicos";
import { aFaturar, aReceber, brl, proximoStatus, resumoDatas, horasTotais, primeiroDia } from "@/lib/servicos/helpers";
import { STATUS_COR, STATUS_CURTO, STATUS_FLUXO, type Servico, type StatusServico } from "@/lib/servicos/types";

type Filtro = "todos" | "abertos" | StatusServico;

export function ServicosPainel({ servicos }: { servicos: Servico[] }) {
  const router = useRouter();
  const [pendente, iniciar] = useTransition();
  const [filtro, setFiltro] = useState<Filtro>("abertos");
  const [termo, setTermo] = useState("");
  const [erro, setErro] = useState("");

  const resumo = useMemo(() => {
    const receber = servicos.filter(aReceber).reduce((t, s) => t + s.valor, 0);
    const faturar = servicos.filter(aFaturar).reduce((t, s) => t + s.valor, 0);
    const agendados = servicos.filter((s) => s.status === "Serviço Agendado" || s.status === "Cliente Fechado");
    return { receber, faturar, agendados: agendados.length, previsto: agendados.reduce((t, s) => t + s.valor, 0) };
  }, [servicos]);

  const contagem = useMemo(() => {
    const m = new Map<string, number>();
    servicos.forEach((s) => m.set(s.status, (m.get(s.status) ?? 0) + 1));
    return m;
  }, [servicos]);

  const lista = useMemo(() => {
    const t = termo.trim().toLowerCase();
    return servicos
      .filter((s) => {
        if (filtro === "todos") return true;
        if (filtro === "abertos") return s.status !== "Pago" && s.status !== "Cancelado";
        return s.status === filtro;
      })
      .filter((s) => !t || `${s.empresa} ${s.cidade ?? ""} ${s.modalidade} ${s.nf ?? ""}`.toLowerCase().includes(t))
      .sort((a, b) => primeiroDia(b).localeCompare(primeiroDia(a)));
  }, [servicos, filtro, termo]);

  function avancar(s: Servico) {
    const prox = proximoStatus(s.status);
    if (!prox) return;
    if (prox === "Faturado") {
      router.push(`/servicos/${s.id}?faturar=1`);
      return;
    }
    setErro("");
    iniciar(async () => {
      const r = await mudarStatusServico(s.id, prox);
      if (r.error) setErro(r.error);
      else router.refresh();
    });
  }

  const chips: { id: Filtro; label: string; n?: number }[] = [
    { id: "abertos", label: "Em aberto" },
    ...STATUS_FLUXO.map((st) => ({ id: st as Filtro, label: STATUS_CURTO[st], n: contagem.get(st) ?? 0 })),
    { id: "todos", label: "Todos", n: servicos.length },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground font-display">Meus Serviços</h1>
          <p className="text-sm text-muted-foreground mt-1">Treinamentos e vistorias com valores, faturamento e pagamento. Só você vê.</p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/servicos/calendario"
            className="px-4 py-2 border border-border bg-card text-foreground text-xs font-semibold rounded-full hover:bg-muted transition-colors flex items-center gap-2"
          >
            <CalendarDays className="w-4 h-4" /> Calendário
          </Link>
          <Link
            href="/servicos/novo"
            className="px-4 py-2 bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-500 hover:to-orange-400 text-white text-xs font-semibold rounded-full shadow-lg shadow-orange-500/20 hover:scale-[1.02] transition-all flex items-center gap-2"
          >
            <Plus className="w-4 h-4" /> Novo serviço
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Resumo icon={Wallet} titulo="A receber" valor={brl(resumo.receber)} nota="Faturado, aguardando pagamento" />
        <Resumo icon={FileText} titulo="A faturar" valor={brl(resumo.faturar)} nota="Concluído, falta emitir a NF" />
        <Resumo icon={Briefcase} titulo="Agendado" valor={brl(resumo.previsto)} nota={`${resumo.agendados} serviço(s) a realizar`} />
      </div>

      <div className="relative">
        <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          value={termo}
          onChange={(e) => setTermo(e.target.value)}
          placeholder="Buscar por cliente, cidade, modalidade ou NF..."
          className="w-full pl-10 pr-3 py-2.5 text-sm text-foreground bg-card border border-border rounded-xl focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/10 transition-all"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {chips.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setFiltro(c.id)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
              filtro === c.id
                ? "bg-gradient-to-r from-red-600 to-orange-500 text-white border-transparent"
                : "bg-card text-muted-foreground border-border hover:text-foreground"
            }`}
          >
            {c.label}
            {c.n !== undefined && <span className="ml-1.5 opacity-70">{c.n}</span>}
          </button>
        ))}
      </div>

      {erro && <p className="text-sm text-red-600">{erro}</p>}

      <div className="grid gap-3">
        {lista.length === 0 && (
          <div className="rounded-2xl bg-card border border-border text-center py-12">
            <Briefcase className="w-10 h-10 text-muted-foreground/70 mx-auto mb-3" />
            <h3 className="text-muted-foreground font-semibold">Nenhum serviço neste filtro</h3>
            <p className="text-xs text-muted-foreground mt-1">Use &ldquo;Novo serviço&rdquo; para lançar o primeiro.</p>
          </div>
        )}
        {lista.map((s) => {
          const prox = proximoStatus(s.status);
          const h = horasTotais(s);
          return (
            <div key={s.id} className="rounded-xl bg-card border border-border p-4 flex items-center justify-between flex-wrap gap-4">
              <Link href={`/servicos/${s.id}`} className="min-w-0 flex-1 group">
                <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                  <h3 className="text-foreground font-bold truncate group-hover:text-red-600 transition-colors">{s.empresa}</h3>
                  <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full ${STATUS_COR[s.status]}`}>{STATUS_CURTO[s.status]}</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  {s.modalidade} · {resumoDatas(s)}
                  {h > 0 ? ` · ${h}h` : ""}
                  {s.cidade ? ` · ${s.cidade}` : ""}
                  {s.outro_instrutor ? ` · com ${s.outro_instrutor}` : ""}
                  {s.nf ? ` · NF ${s.nf}` : ""}
                </p>
              </Link>
              <div className="flex items-center gap-3">
                <span className="text-sm font-bold text-foreground tabular-nums">{brl(s.valor)}</span>
                {prox && (
                  <button
                    type="button"
                    disabled={pendente}
                    onClick={() => avancar(s)}
                    className="px-3 py-1.5 text-[11px] font-semibold rounded-full border border-border bg-muted hover:bg-card text-foreground flex items-center gap-1.5 disabled:opacity-50"
                    title={`Mover para: ${prox}`}
                  >
                    {STATUS_CURTO[prox]} <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Resumo({ icon: Icon, titulo, valor, nota }: { icon: React.ElementType; titulo: string; valor: string; nota: string }) {
  return (
    <div className="rounded-2xl bg-card border border-border p-4">
      <div className="flex items-center gap-2 text-muted-foreground text-xs font-semibold uppercase tracking-wide">
        <Icon className="w-4 h-4" /> {titulo}
      </div>
      <div className="mt-2 text-2xl font-extrabold text-foreground tabular-nums">{valor}</div>
      <div className="text-[11px] text-muted-foreground mt-0.5">{nota}</div>
    </div>
  );
}

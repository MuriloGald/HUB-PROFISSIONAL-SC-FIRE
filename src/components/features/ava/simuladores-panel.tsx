"use client";

import { useState } from "react";
import { Activity, ChevronLeft, ChevronRight, Maximize2 } from "lucide-react";
import { SIMULADORES, urlSimulador, type Simulador } from "@/lib/ava/simuladores";

/** Lista de simuladores interativos; ao escolher um, abre a página dele dentro do AVA. */
export function SimuladoresPanel() {
  const [aberto, setAberto] = useState<Simulador | null>(null);

  if (aberto) {
    const url = urlSimulador(aberto.id);
    return (
      <div className="flex flex-col h-full">
        <div className="flex items-center justify-between gap-2 pb-3">
          <button
            onClick={() => setAberto(null)}
            className="px-3 py-2 rounded-lg bg-muted border border-border text-foreground text-xs font-semibold flex items-center gap-1.5"
          >
            <ChevronLeft className="w-4 h-4" /> Simuladores
          </button>
          <a
            href={url}
            target="_blank"
            rel="noopener"
            className="px-3 py-2 rounded-lg bg-muted border border-border text-foreground text-xs font-semibold flex items-center gap-1.5"
          >
            <Maximize2 className="w-3.5 h-3.5" /> Tela cheia
          </a>
        </div>
        <iframe
          key={aberto.id}
          src={url}
          title={aberto.titulo}
          className="flex-1 min-h-[70dvh] w-full rounded-xl border border-border bg-card"
        />
      </div>
    );
  }

  if (SIMULADORES.length === 0) {
    return (
      <div className="rounded-2xl bg-card border border-border p-6 text-center text-sm text-muted-foreground">
        Nenhum simulador disponível ainda.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {SIMULADORES.map((s) => (
        <button
          key={s.id}
          onClick={() => setAberto(s)}
          className="w-full text-left rounded-2xl bg-card border border-border p-4 flex items-start gap-3 hover:border-red-500 transition-colors"
        >
          <span className="flex-shrink-0 w-10 h-10 rounded-xl bg-red-500/10 text-red-500 flex items-center justify-center">
            <Activity className="w-5 h-5" />
          </span>
          <span className="flex-1 min-w-0">
            <span className="block text-[10px] uppercase tracking-wider text-muted-foreground">{s.tema}</span>
            <span className="block text-sm font-bold text-foreground">{s.titulo}</span>
            <span className="block text-xs text-muted-foreground mt-1">{s.descricao}</span>
          </span>
          <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0 self-center" />
        </button>
      ))}
    </div>
  );
}

"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { ListaEditavel } from "./lista-editavel";
import type { PlanoEnsinoWizardState } from "@/lib/plano-ensino/types";

const labelClass = "text-[10px] font-bold text-muted-foreground uppercase tracking-wider";
const textareaClass =
  "w-full px-3 py-2 text-sm text-foreground bg-card border border-border rounded-lg focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/10 transition-all min-h-[90px] resize-y";

interface StepAvaliacaoProps {
  state: PlanoEnsinoWizardState;
  onBack: () => void;
  onNext: (partial: Partial<PlanoEnsinoWizardState>) => void;
}

export function StepAvaliacao({ state, onBack, onNext }: StepAvaliacaoProps) {
  const [criteriosAvaliacao, setCriteriosAvaliacao] = useState(state.criterios_avaliacao ?? "");
  const [bibliografiaBasica, setBibliografiaBasica] = useState<string[]>(state.bibliografia_basica ?? []);
  const [bibliografiaComplementar, setBibliografiaComplementar] = useState<string[]>(state.bibliografia_complementar ?? []);

  return (
    <div className="rounded-2xl bg-card border border-border p-6 space-y-6">
      <h3 className="text-lg font-bold text-foreground">Avaliação e Bibliografia</h3>

      <div className="space-y-1.5">
        <label className={labelClass}>Critérios de Avaliação</label>
        <textarea value={criteriosAvaliacao} onChange={(e) => setCriteriosAvaliacao(e.target.value)} className={textareaClass} />
      </div>

      <div className="space-y-1.5">
        <label className={labelClass}>Bibliografia Básica</label>
        <ListaEditavel itens={bibliografiaBasica} onChange={setBibliografiaBasica} placeholder="Adicionar referência..." />
      </div>

      <div className="space-y-1.5">
        <label className={labelClass}>Bibliografia Complementar</label>
        <ListaEditavel itens={bibliografiaComplementar} onChange={setBibliografiaComplementar} placeholder="Adicionar referência..." />
      </div>

      <div className="flex justify-between pt-2">
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2 border border-border hover:border-red-500/50 hover:bg-muted text-foreground hover:text-red-600 dark:hover:text-red-400 text-xs font-semibold rounded-lg transition-all flex items-center gap-2"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Voltar
        </button>
        <button
          type="button"
          onClick={() =>
            onNext({
              criterios_avaliacao: criteriosAvaliacao,
              bibliografia_basica: bibliografiaBasica,
              bibliografia_complementar: bibliografiaComplementar,
            })
          }
          className="px-4 py-2 bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-500 hover:to-orange-400 text-white text-xs font-semibold rounded-full shadow-lg shadow-orange-500/20 hover:shadow-orange-500/30 hover:scale-[1.02] transition-all flex items-center gap-2"
        >
          Avançar <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

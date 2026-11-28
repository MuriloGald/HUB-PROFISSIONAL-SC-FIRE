"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, FileDown, Loader2 } from "lucide-react";
import { salvarPlanoEnsino } from "@/app/actions/plano-ensino";
import { mensagemErroGeracao } from "@/lib/shared/errors";
import { agruparPorDia, rotuloDia } from "@/lib/plano-ensino/formatters";
import type { PlanoEnsinoWizardState } from "@/lib/plano-ensino/types";

interface StepRevisaoProps {
  state: PlanoEnsinoWizardState;
  onBack: () => void;
  onClearDraft: () => void;
}

export function StepRevisao({ state, onBack, onClearDraft }: StepRevisaoProps) {
  const router = useRouter();
  const [gerando, setGerando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function handleGerar() {
    setGerando(true);
    setErro(null);
    try {
      const { gerarPdfPlanoEnsino } = await import("@/lib/plano-ensino/pdf-generator");
      await gerarPdfPlanoEnsino(state);

      const result = await salvarPlanoEnsino(state);
      if ("error" in result) {
        setErro(result.error ?? "Erro ao salvar o plano de ensino.");
        return;
      }

      onClearDraft();
      router.push("/plano-ensino/lista");
      router.refresh();
    } catch (err) {
      console.error("Erro ao gerar PDF:", err);
      setErro(mensagemErroGeracao(err, "Ocorreu um erro ao gerar o PDF. Tente novamente."));
    } finally {
      setGerando(false);
    }
  }

  return (
    <div className="rounded-2xl bg-card border border-border p-6 space-y-6">
      <div className="text-center space-y-2">
        <CheckCircle2 className="w-12 h-12 text-emerald-600 dark:text-emerald-400 mx-auto" />
        <h3 className="text-lg font-bold text-foreground">Pronto para Gerar o Plano de Ensino!</h3>
        <p className="text-sm text-muted-foreground">Revise os dados abaixo antes de gerar o documento PDF.</p>
      </div>

      {erro && <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-sm">{erro}</div>}

      <div className="rounded-xl bg-card border border-border p-5 space-y-4">
        <h4 className="text-sm font-bold text-red-600 dark:text-red-400 border-b border-border pb-2">Resumo</h4>
        <div className="text-sm text-foreground/80 space-y-1">
          <p>
            <strong className="text-foreground">Cliente:</strong>{" "}
            {state.cliente ? `${state.cliente.razao_social}${state.cliente.cnpj || state.cliente.cpf ? ` (${state.cliente.cnpj || state.cliente.cpf})` : ""}` : "Sem cliente vinculado"}
          </p>
          <p>
            <strong className="text-foreground">Curso:</strong> {state.training?.name} ({state.training?.total_hours}h)
          </p>
          <p>
            <strong className="text-foreground">Turma/Período:</strong> {state.turma_periodo || "N/A"}
          </p>
          <p>
            <strong className="text-foreground">Instrutor Responsável:</strong> {state.instrutor_responsavel || "N/A"}
          </p>
        </div>

        <h4 className="text-sm font-bold text-red-600 dark:text-red-400 border-b border-border pb-2 pt-2">Conteúdo Programático</h4>
        <div className="max-h-60 overflow-y-auto rounded-lg border border-border divide-y divide-border">
          {(state.conteudo_programatico ?? []).length === 0 && <p className="text-xs text-muted-foreground px-3 py-2">Nenhum tópico definido.</p>}
          {agruparPorDia(state.conteudo_programatico ?? [], state.datas_dias).map(({ dia, itens, cargaDia, data }) => (
            <div key={dia}>
              <div className="flex items-center justify-between gap-4 px-3 py-1.5 bg-card">
                <span className="text-[10px] font-bold text-red-600 dark:text-red-400 uppercase tracking-wider">{rotuloDia(dia, data)}</span>
                <span className="text-[10px] font-bold text-muted-foreground">{cargaDia}h</span>
              </div>
              {itens.map((item, i) => (
                <div key={`${item.subtheme_id}-${i}`} className="flex items-center justify-between gap-4 px-3 py-2 border-t border-border">
                  <span className="text-xs text-muted-foreground flex-1">{item.nome}</span>
                  <span className="text-xs font-semibold text-foreground text-right">{item.horas}h</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-center gap-3 pt-2">
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2 border border-border hover:border-red-500/50 hover:bg-muted text-foreground hover:text-red-500 text-xs font-semibold rounded-lg transition-all flex items-center gap-2"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Voltar e Editar
        </button>
        <button
          type="button"
          onClick={handleGerar}
          disabled={gerando}
          className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white text-xs font-semibold rounded-lg shadow-lg shadow-emerald-500/10 hover:shadow-emerald-500/20 hover:scale-[1.02] transition-all disabled:opacity-50 disabled:pointer-events-none flex items-center gap-2"
        >
          {gerando ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileDown className="w-3.5 h-3.5" />}
          Gerar Documento PDF
        </button>
      </div>
    </div>
  );
}

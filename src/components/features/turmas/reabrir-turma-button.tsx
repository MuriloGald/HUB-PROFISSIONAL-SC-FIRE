"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, RotateCcw } from "lucide-react";
import { reabrirTurma } from "@/app/actions/turmas";

/** Volta uma turma concluída para "em andamento" (reabre o check-in). */
export function ReabrirTurmaButton({ classId }: { classId: string }) {
  const router = useRouter();
  const [pendente, startTransition] = useTransition();
  const [erro, setErro] = useState("");

  function handleReabrir() {
    if (!window.confirm("Reabrir esta turma? Ela volta para \"em andamento\" e o check-in por QR code fica liberado de novo.")) return;
    setErro("");
    startTransition(async () => {
      const res = await reabrirTurma(classId);
      if ("error" in res && res.error) {
        setErro(res.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleReabrir}
        disabled={pendente}
        title="Voltar a turma para em andamento"
        className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-card border border-border hover:border-orange-300 dark:hover:border-orange-500/40 text-xs font-semibold text-foreground/80 hover:text-red-700 dark:hover:text-orange-300 transition-all disabled:opacity-50"
      >
        {pendente ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />}
        Reabrir turma
      </button>
      {erro && <p className="text-[10px] text-red-600 dark:text-red-400 mt-1">{erro}</p>}
    </div>
  );
}

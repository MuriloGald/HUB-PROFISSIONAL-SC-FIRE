import Link from "next/link";
import { PlusCircle, Users, Clock, CheckCircle2 } from "lucide-react";
import { listarTurmas, listarTurmasConcluidas } from "@/app/actions/turmas";
import { formatarDataBR } from "@/lib/shared/date-format";
import { RelatorioTurmaButton } from "@/components/features/turmas/relatorio-turma-button";

const STATUS_LABEL: Record<string, string> = { agendada: "Agendada", em_andamento: "Em andamento" };
const STATUS_COLOR: Record<string, string> = {
  agendada: "bg-muted text-muted-foreground border-border",
  em_andamento: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
};

export default async function TurmasPage() {
  const [{ data: turmas }, { data: turmasConcluidas }] = await Promise.all([listarTurmas(), listarTurmasConcluidas()]);

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground font-display">Turmas</h1>
          <p className="text-sm text-muted-foreground mt-1">Turmas agendadas ou em andamento — abra em Apresentação pra conduzir a aula.</p>
        </div>
        <Link
          href="/treinamentos/turmas/nova"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-red-600 to-orange-500 hover:brightness-105 shadow-sm shadow-orange-500/25 text-white text-sm font-semibold rounded-full transition-colors"
        >
          <PlusCircle className="w-4 h-4" /> Nova Turma
        </Link>
      </div>

      {turmas.length === 0 && (
        <div className="p-6 rounded-xl bg-card border border-border text-sm text-muted-foreground flex items-center gap-3">
          <Users className="w-5 h-5 text-muted-foreground/70" />
          Nenhuma turma agendada ainda.
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {turmas.map((t) => (
          <Link
            key={t.id}
            href={`/apresentacao/turma/${t.id}`}
            className="group p-5 rounded-2xl bg-card border border-border hover:bg-muted hover:border-red-500/30 transition-all"
          >
            <div className="flex items-start justify-between gap-2 mb-2">
              <h3 className="text-base font-bold text-foreground group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors">{t.trainingName}</h3>
              <span className={`text-[10px] font-bold px-2 py-1 rounded-full border flex-shrink-0 ${STATUS_COLOR[t.status] ?? ""}`}>
                {STATUS_LABEL[t.status] ?? t.status}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mb-3">{t.clienteNome ?? "Sem cliente vinculado"}</p>
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              {t.instrutor_nome && <span>{t.instrutor_nome}</span>}
              {t.scheduled_at && (
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {formatarDataBR(t.scheduled_at)}
                </span>
              )}
            </div>
          </Link>
        ))}
      </div>

      <div className="pt-4 border-t border-border">
        <div className="mb-4">
          <h2 className="text-lg font-bold text-foreground">Turmas Concluídas</h2>
          <p className="text-sm text-muted-foreground mt-1">Gere o Relatório da Turma com os gráficos da pesquisa de satisfação e o resultado da avaliação.</p>
        </div>

        {turmasConcluidas.length === 0 && (
          <div className="p-6 rounded-xl bg-card border border-border text-sm text-muted-foreground flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-muted-foreground/70" />
            Nenhuma turma concluída ainda.
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {turmasConcluidas.map((t) => (
            <div key={t.id} className="p-5 rounded-2xl bg-card border border-border">
              <div className="flex items-start justify-between gap-2 mb-2">
                <h3 className="text-base font-bold text-foreground">{t.trainingName}</h3>
                <span className="text-[10px] font-bold px-2 py-1 rounded-full border flex-shrink-0 bg-muted text-muted-foreground border-border">
                  Concluída
                </span>
              </div>
              <p className="text-xs text-muted-foreground mb-3">{t.clienteNome ?? "Sem cliente vinculado"}</p>
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  {t.instrutor_nome && <span>{t.instrutor_nome}</span>}
                  {(t.scheduled_at || t.finished_at) && (
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {formatarDataBR(t.scheduled_at || t.finished_at)}
                    </span>
                  )}
                </div>
                <RelatorioTurmaButton classId={t.id} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

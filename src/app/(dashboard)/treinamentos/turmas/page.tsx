import Link from "next/link";
import { PlusCircle, Users, Clock, CheckCircle2, Presentation } from "lucide-react";
import { listarTurmas, listarTurmasConcluidas } from "@/app/actions/turmas";
import { formatarDataBR } from "@/lib/shared/date-format";
import { RelatorioTurmaButton } from "@/components/features/turmas/relatorio-turma-button";
import { ReabrirTurmaButton } from "@/components/features/turmas/reabrir-turma-button";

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
          <p className="text-sm text-muted-foreground mt-1">Turmas agendadas ou em andamento. Com a aula em andamento, já dá para emitir um relatório parcial.</p>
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
          <div key={t.id} className="p-5 rounded-2xl bg-card border border-border hover:border-orange-300 dark:hover:border-orange-500/40 transition-all">
            <div className="flex items-start justify-between gap-2 mb-2">
              <Link href={`/apresentacao/turma/${t.id}`} className="text-base font-bold text-foreground hover:text-red-600 dark:hover:text-orange-300 transition-colors">
                {t.trainingName}
              </Link>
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
            <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-border pt-3">
              <Link
                href={`/apresentacao/turma/${t.id}`}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-gradient-to-r from-red-600 to-orange-500 text-xs font-bold text-white shadow-sm shadow-orange-500/25 hover:brightness-105 transition-all"
              >
                <Presentation className="w-3.5 h-3.5" /> Conduzir aula
              </Link>
            </div>
            {t.status === "em_andamento" && (
              <div className="mt-3">
                <p className="mb-1.5 text-[11px] font-semibold text-muted-foreground">Relatório parcial (com quem já respondeu):</p>
                <RelatorioTurmaButton classId={t.id} />
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="pt-4 border-t border-border">
        <div className="mb-4">
          <h2 className="text-lg font-bold text-foreground">Turmas Concluídas</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Os alunos continuam acessando a apostila pelo QR code, e quem teve presença ainda pode fazer a prova e a pesquisa. Emita o relatório quantas vezes precisar: ele sempre sai com as respostas mais recentes.
          </p>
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
                <div className="flex flex-wrap items-start gap-1.5">
                  <RelatorioTurmaButton classId={t.id} />
                  <ReabrirTurmaButton classId={t.id} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

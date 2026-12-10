import Link from "next/link";
import { Presentation, Users, Clock, PlusCircle, MonitorPlay } from "lucide-react";
import { listarCursosTreinador } from "@/app/actions/treinador";
import { listarTurmas } from "@/app/actions/turmas";

const STATUS_LABEL: Record<string, string> = { agendada: "Agendada", em_andamento: "Em andamento" };
const STATUS_COLOR: Record<string, string> = {
  agendada: "bg-muted text-muted-foreground border-border",
  em_andamento: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
};

export default async function ApresentacaoPage() {
  const [{ data: cursos }, { data: turmas }] = await Promise.all([listarCursosTreinador(), listarTurmas()]);

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground font-display">Apresentação</h1>
        <p className="text-sm text-muted-foreground mt-1">Abra o cockpit do instrutor pra conduzir a aula em tela cheia.</p>
      </div>

      <section>
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-muted-foreground" />
            <h2 className="text-sm font-bold text-foreground">Turma Cadastrada</h2>
          </div>
          <Link href="/treinamentos/turmas/nova" className="inline-flex items-center gap-1.5 text-xs text-red-600 dark:text-red-400 hover:text-red-600 dark:hover:text-red-300 transition-colors">
            <PlusCircle className="w-3.5 h-3.5" /> Nova turma
          </Link>
        </div>
        <p className="text-xs text-muted-foreground mb-4">Turma com cliente vinculado — registra presença por QR Code.</p>

        {turmas.length === 0 ? (
          <div className="p-5 rounded-xl bg-card border border-border text-sm text-muted-foreground">Nenhuma turma agendada — crie uma em &quot;Nova turma&quot;.</div>
        ) : (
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
                <p className="text-xs text-muted-foreground">{t.clienteNome ?? "Sem cliente vinculado"}</p>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section>
        <div className="flex items-center gap-2 mb-1">
          <MonitorPlay className="w-4 h-4 text-red-600 dark:text-red-400" />
          <h2 className="text-sm font-bold text-foreground">Curso em página</h2>
        </div>
        <p className="text-xs text-muted-foreground mb-4">
          Apresentação completa com os simuladores dentro dos slides. Passador: Page Down e Page Up; S abre o sumário; F, tela cheia.
        </p>
        <a
          href="/cursos/brigada-basico/index.html"
          target="_blank"
          rel="noopener"
          className="group flex flex-col p-5 rounded-2xl bg-card border border-border hover:bg-muted hover:border-red-500/30 transition-all md:max-w-[calc(50%-0.5rem)]"
        >
          <h3 className="text-base font-bold text-foreground mb-1 group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors font-display">
            Brigada de Incêndio — curso básico
          </h3>
          <p className="text-xs text-muted-foreground leading-relaxed mb-3">
            3 módulos (incêndio, primeiros socorros e sistemas preventivos), 61 slides e 7 simuladores interativos.
          </p>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Clock className="w-3.5 h-3.5" />
            8h
          </div>
        </a>
      </section>

      <section>
        <div className="flex items-center gap-2 mb-1">
          <Presentation className="w-4 h-4 text-red-600 dark:text-red-400" />
          <h2 className="text-sm font-bold text-foreground">Abrir Avulso</h2>
        </div>
        <p className="text-xs text-muted-foreground mb-4">Abre o cockpit direto a partir de um curso, sem precisar cadastrar turma antes.</p>

        {cursos.length === 0 && (
          <div className="p-6 rounded-xl bg-card border border-border text-sm text-muted-foreground">Nenhum curso cadastrado ainda.</div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {cursos.map((c) => (
            <Link
              key={c.id}
              href={`/apresentacao/${c.id}`}
              className="group relative flex flex-col p-5 rounded-2xl bg-card border border-border hover:bg-muted hover:border-red-500/30 transition-all duration-300 hover:scale-[1.01]"
            >
              <h3 className="text-base font-bold text-foreground mb-1 group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors font-display">{c.name}</h3>
              <p className="text-xs text-muted-foreground leading-relaxed mb-3">{c.description}</p>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Clock className="w-3.5 h-3.5" />
                {c.total_hours}h
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

import Link from "next/link";
import { GraduationCap, BookOpen, Users, Presentation, Library, Clock, MonitorSmartphone } from "lucide-react";
import { listarCursosTreinador } from "@/app/actions/treinador";
import { listarSubtemas } from "@/app/actions/subtemas";
import { listarTurmas } from "@/app/actions/turmas";

export default async function TreinamentosDashboardPage() {
  const [{ data: cursos }, { data: subtemas }, { data: turmas }] = await Promise.all([
    listarCursosTreinador(),
    listarSubtemas(),
    listarTurmas(),
  ]);

  const acoes = [
    {
      title: "Cursos",
      desc: "Cadastre cursos e monte o currículo — quais subtemas, em qual ordem, com qual duração.",
      icon: GraduationCap,
      href: "/treinamentos/cursos",
      color: "from-red-600 to-orange-500",
    },
    {
      title: "Subtemas",
      desc: "Catálogo de aulas/componentes — nome, módulo, duração, link do Canva e roteiro de aula.",
      icon: BookOpen,
      href: "/treinamentos/subtemas",
      color: "from-red-600 to-orange-500",
    },
    {
      title: "Turmas",
      desc: "Turmas agendadas ou em andamento, vinculadas a um cliente — presença por QR Code.",
      icon: Users,
      href: "/treinamentos/turmas",
      color: "from-red-600 to-orange-500",
    },
    {
      title: "Treinador",
      desc: "Leitor de roteiro de aula — contexto, explicação, verificação e fechamento de cada componente.",
      icon: Library,
      href: "/treinador",
      color: "from-red-600 to-orange-500",
    },
    {
      title: "Apresentação",
      desc: "Cockpit do instrutor — conduz a aula em tela cheia, avulso ou com turma cadastrada.",
      icon: Presentation,
      href: "/apresentacao",
      color: "from-red-600 to-orange-400",
    },
    {
      title: "AVA",
      desc: "Ambiente Virtual de Aprendizagem como o aluno vê — conteúdo e simuladores, sem precisar do QR Code.",
      icon: MonitorSmartphone,
      href: "/treinamentos/ava",
      color: "from-red-600 to-orange-400",
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground font-display">Área de Treinamentos</h1>
        <p className="text-sm text-muted-foreground mt-1">Cursos, currículo, turmas e o ambiente de instrução do brigadista orgânico.</p>
      </div>

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl bg-card border border-border flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Cursos</span>
            <div className="text-2xl font-bold text-foreground mt-1">{cursos.length}</div>
          </div>
          <GraduationCap className="w-8 h-8 text-emerald-500/30" />
        </div>
        <div className="p-4 rounded-xl bg-card border border-border flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Subtemas Cadastrados</span>
            <div className="text-2xl font-bold text-foreground mt-1">{subtemas.length}</div>
          </div>
          <BookOpen className="w-8 h-8 text-blue-500/30" />
        </div>
        <div className="p-4 rounded-xl bg-card border border-border flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Turmas Ativas</span>
            <div className="text-2xl font-bold text-foreground mt-1">{turmas.length}</div>
          </div>
          <Clock className="w-8 h-8 text-amber-500/30" />
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {acoes.map((a) => (
          <Link
            key={a.title}
            href={a.href}
            className="group relative flex flex-col p-6 rounded-2xl bg-card border border-border hover:bg-muted hover:border-foreground/20 transition-all duration-300 hover:scale-[1.02] hover:shadow-2xl overflow-hidden"
          >
            <div className={`w-12 h-12 rounded-xl bg-gradient-to-tr ${a.color} flex items-center justify-center shadow-lg shadow-black/30 mb-6 transform group-hover:scale-110 transition-transform duration-300`}>
              <a.icon className="w-6 h-6 text-white" />
            </div>
            <h3 className="text-lg font-bold text-foreground mb-2 group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors font-display">{a.title}</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">{a.desc}</p>
          </Link>
        ))}
      </section>
    </div>
  );
}

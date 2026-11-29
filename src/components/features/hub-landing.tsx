"use client";

import Link from "next/link";
import {
  Flame,
  GraduationCap,
  NotebookPen,
  Users,
  Building2,
  LogOut,
  Plus,
  ShieldCheck,
  CalendarClock,
  UserRound,
  ArrowRight,
  Presentation,
  PencilLine,
} from "lucide-react";
import { logout } from "@/app/actions/auth";
import { ThemeToggle } from "@/components/theme-toggle";
import type { CurrentProfile } from "@/lib/auth/roles";

interface HubLandingProps {
  stats: {
    turmas: number;
    turmasAtivas: number;
    alunos: number;
    clientes: number;
  };
  profile: CurrentProfile;
}

const ROLE_LABEL = { diretor: "Diretor", administrador: "Administrador", professor: "Professor" };

export function HubLanding({ stats, profile }: HubLandingProps) {
  const modules = [
    {
      title: "Treinamentos",
      description: "Cursos, subtemas, turmas com check-in por QR code, avaliação e pesquisa de satisfação no AVA.",
      icon: GraduationCap,
      href: "/treinamentos",
      cta: "Abrir o AVA",
    },
    {
      title: "Plano de Ensino",
      description: "Monte o plano de cada curso com os dados do cliente contratante e emita o PDF.",
      icon: NotebookPen,
      href: "/plano-ensino",
      cta: "Ver planos",
    },
    {
      title: "Relatórios de Turma",
      description: "Ao concluir a turma, emita o relatório em PDF e a planilha de mala direta para os certificados.",
      icon: Presentation,
      href: "/treinamentos/turmas",
      cta: "Ir para turmas",
    },
  ];

  const statCards = [
    { label: "Turmas", value: stats.turmas, icon: CalendarClock },
    { label: "Agendadas ou em andamento", value: stats.turmasAtivas, icon: Flame },
    { label: "Alunos cadastrados", value: stats.alunos, icon: UserRound },
    { label: "Clientes", value: stats.clientes, icon: Building2 },
  ];

  const quickActions = [
    { label: "Nova turma", href: "/treinamentos/turmas/nova", icon: Plus },
    { label: "Novo plano de ensino", href: "/plano-ensino/novo", icon: Plus },
    { label: "Novo cliente", href: "/clientes/novo", icon: Plus },
    { label: "Profissionais", href: "/profissionais", icon: Users },
    ...(profile.role === "diretor" ? [{ label: "Usuários", href: "/admin/usuarios", icon: ShieldCheck }] : []),
    { label: "Meu perfil", href: "/meu-perfil", icon: UserRound },
  ];

  const temNome = Boolean(profile.full_name?.trim());
  const displayName = temNome ? profile.full_name!.trim() : profile.email;
  // Sem nome cadastrado, a saudação usa a parte do e-mail antes do @.
  const firstName = temNome ? displayName.split(" ")[0] : profile.email.split("@")[0];
  const initial = displayName.trim().charAt(0).toUpperCase() || "?";
  const roleLabel = ROLE_LABEL[profile.role];
  const today = new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" });

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-background text-foreground">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-32 h-[460px] bg-[radial-gradient(ellipse_at_top,rgba(251,146,60,0.18),transparent_65%)] dark:bg-[radial-gradient(ellipse_at_top,rgba(234,88,12,0.18),transparent_65%)]"
      />

      {/* Barra superior */}
      <header className="glass sticky top-0 z-20 border-x-0 border-t-0">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-red-600 to-orange-500 shadow-sm shadow-orange-500/30">
              <Flame className="h-5 w-5 text-white" />
            </span>
            <span className="leading-tight">
              <span className="block text-[15px] font-extrabold tracking-tight">SC FIRE Hub</span>
              <span className="block text-[11px] font-medium text-muted-foreground">Central de Instrução</span>
            </span>
          </div>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            <div className="hidden text-right md:block">
              <div className="text-xs font-semibold leading-tight">{displayName}</div>
              <div className="text-[11px] leading-tight text-muted-foreground">{roleLabel}</div>
            </div>
            <Link
              href="/meu-perfil"
              className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-red-600 to-orange-500 text-xs font-bold text-white shadow-sm shadow-orange-500/30 transition-all hover:brightness-110"
              title="Meu perfil"
            >
              {initial}
            </Link>
            <form action={logout}>
              <button
                type="submit"
                className="flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-2 text-xs font-semibold text-muted-foreground transition-colors hover:border-red-200 hover:text-red-700 dark:hover:border-red-500/30 dark:hover:text-red-400"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sair</span>
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-5 pb-12 pt-10 sm:px-8 sm:pt-14">
        {/* Boas-vindas */}
        <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-orange-700 capitalize dark:border-orange-500/30 dark:bg-orange-500/10 dark:text-orange-300">
          <CalendarClock className="h-3.5 w-3.5" />
          {today}
        </span>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl">
          Olá, <span className="text-fire-gradient">{firstName}</span>.
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
          Cursos, turmas, planos de ensino e relatórios da SC FIRE em um só lugar.
        </p>
        {!temNome && (
          <Link
            href="/meu-perfil"
            className="mt-4 inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-4 py-2 text-sm font-semibold text-orange-800 transition-colors hover:border-orange-300 dark:border-orange-500/30 dark:bg-orange-500/10 dark:text-orange-300"
          >
            <PencilLine className="h-4 w-4" />
            Cadastre seu nome para ser chamado por ele aqui
          </Link>
        )}

        {/* Números */}
        <section className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {statCards.map((s) => (
            <div key={s.label} className="rounded-2xl border border-border bg-card p-4 shadow-sm shadow-slate-900/[0.03] sm:p-5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">{s.label}</span>
                <s.icon className="h-4 w-4 text-orange-500" />
              </div>
              <div className="mt-2 text-3xl font-extrabold tabular-nums tracking-tight">{s.value}</div>
            </div>
          ))}
        </section>

        {/* Módulos */}
        <section className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3 sm:gap-5">
          {modules.map((mod) => (
            <Link
              key={mod.title}
              href={mod.href}
              className="group flex flex-col rounded-2xl border border-border bg-card p-6 shadow-sm shadow-slate-900/[0.03] transition-all duration-200 hover:-translate-y-0.5 hover:border-orange-300 hover:shadow-lg hover:shadow-orange-500/10 dark:hover:border-orange-500/40"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-red-600 to-orange-500 shadow-sm shadow-orange-500/30">
                <mod.icon className="h-5 w-5 text-white" />
              </span>
              <h2 className="mt-5 text-lg font-bold tracking-tight">{mod.title}</h2>
              <p className="mt-1.5 flex-1 text-sm leading-relaxed text-muted-foreground">{mod.description}</p>
              <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-red-600 dark:text-orange-400">
                {mod.cta}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </section>

        {/* Acesso rápido */}
        <section className="mt-10">
          <h2 className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Acesso rápido</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {quickActions.map((action) => (
              <Link
                key={action.href}
                href={action.href}
                className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold transition-colors hover:border-orange-300 hover:text-red-700 dark:hover:border-orange-500/40 dark:hover:text-orange-300"
              >
                <action.icon className="h-4 w-4 text-orange-500" />
                {action.label}
              </Link>
            ))}
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-5 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <span>© {new Date().getFullYear()} SC FIRE. Todos os direitos reservados.</span>
          <span>RT: Eng.ª Dione Borges</span>
        </div>
      </footer>
    </div>
  );
}

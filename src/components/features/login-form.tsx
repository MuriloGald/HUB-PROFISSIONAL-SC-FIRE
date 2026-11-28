"use client";

import { useActionState } from "react";
import Image from "next/image";
import { Mail, Lock, AlertTriangle, Loader2, GraduationCap, NotebookPen, QrCode } from "lucide-react";
import { login } from "@/app/actions/auth";

type LoginState = { error?: string } | null;

async function loginAction(_prevState: LoginState, formData: FormData): Promise<LoginState> {
  const result = await login(formData);
  return result ?? null;
}

const inputClass =
  "w-full h-12 pl-10 pr-3.5 rounded-xl bg-card border border-input text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-500/10 transition-all";

export function LoginForm() {
  const [state, formAction, isPending] = useActionState<LoginState, FormData>(loginAction, null);

  return (
    <div className="relative grid min-h-dvh bg-background lg:grid-cols-[1.05fr_1fr]">
      {/* Lado da marca (telas grandes) */}
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-red-600 via-red-600 to-orange-500 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div aria-hidden="true" className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
        <div aria-hidden="true" className="absolute -bottom-32 -left-16 h-[28rem] w-[28rem] rounded-full bg-orange-300/20 blur-3xl" />

        <div className="relative">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-wide">
            Central de Instrução
          </span>
          <h1 className="mt-6 max-w-md text-4xl font-extrabold leading-tight tracking-tight xl:text-5xl">
            Do check-in ao certificado, tudo da turma num lugar só.
          </h1>
          <p className="mt-4 max-w-md text-base leading-relaxed text-white/85">
            Cursos, presença por QR code, avaliação, plano de ensino e relatório da turma da SC FIRE.
          </p>
        </div>

        <ul className="relative space-y-3 text-sm font-semibold">
          {[
            { icon: QrCode, text: "Presença por QR code, sem papel" },
            { icon: GraduationCap, text: "Avaliação e pesquisa no AVA" },
            { icon: NotebookPen, text: "Plano de ensino e relatório em PDF" },
          ].map((f) => (
            <li key={f.text} className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
                <f.icon className="h-4 w-4" />
              </span>
              {f.text}
            </li>
          ))}
        </ul>
      </aside>

      {/* Formulário */}
      <main className="relative flex flex-col items-center justify-center px-5 py-12 sm:px-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_at_top,rgba(251,146,60,0.18),transparent_70%)] lg:hidden"
        />

        <div className="relative w-full max-w-sm">
          <div className="mb-8 flex justify-center lg:justify-start">
            <div className="rounded-2xl border border-border bg-white px-6 py-4 shadow-sm">
              <Image
                src="/logo-sc-fire-hub.png"
                alt="SC FIRE HUB"
                width={362}
                height={100}
                className="h-14 w-auto object-contain"
                priority
              />
            </div>
          </div>

          <h2 className="text-2xl font-extrabold tracking-tight text-foreground">Entrar no painel</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">Use o e-mail e a senha da sua conta SC FIRE.</p>

          <form action={formAction} className="mt-7 space-y-4">
            {state?.error && (
              <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0" />
                <span>{state.error}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="email" className="text-xs font-bold text-foreground">
                E-mail
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input id="email" type="email" name="email" required autoComplete="email" placeholder="seu@email.com" className={inputClass} />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="password" className="text-xs font-bold text-foreground">
                Senha
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input id="password" type="password" name="password" required autoComplete="current-password" placeholder="••••••••" className={inputClass} />
              </div>
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-red-600 to-orange-500 text-sm font-bold text-white shadow-lg shadow-orange-500/25 transition-all hover:shadow-xl hover:shadow-orange-500/30 hover:brightness-105 disabled:opacity-60"
            >
              {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Entrar"}
            </button>
          </form>

          <p className="mt-8 text-center text-xs text-muted-foreground lg:text-left">
            © {new Date().getFullYear()} SC FIRE · Segurança contra incêndio
          </p>
        </div>
      </main>
    </div>
  );
}

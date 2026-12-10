"use client";

import { useActionState } from "react";
import { CheckCircle2, KeyRound, Loader2, TriangleAlert, UserRound } from "lucide-react";
import { atualizarMeuNome, trocarMinhaSenha, type PerfilState } from "@/app/actions/perfil";
import type { AppRole } from "@/lib/auth/roles";

const ROLE_LABEL: Record<AppRole, string> = { diretor: "Diretor", administrador: "Administrador", professor: "Professor" };

const inputClass =
  "w-full h-11 px-3.5 rounded-xl bg-card border border-input text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-500/10 transition-all";
const btnClass =
  "inline-flex items-center justify-center gap-2 h-10 px-5 rounded-full bg-gradient-to-r from-red-600 to-orange-500 text-sm font-bold text-white shadow-sm shadow-orange-500/25 hover:brightness-105 transition-all disabled:opacity-60";

function Aviso({ state }: { state: PerfilState }) {
  if (!state) return null;
  if (state.ok)
    return (
      <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
        <CheckCircle2 className="h-4 w-4" /> {state.ok}
      </p>
    );
  return (
    <p className="flex items-center gap-1.5 text-xs font-semibold text-red-700 dark:text-red-400">
      <TriangleAlert className="h-4 w-4" /> {state.error}
    </p>
  );
}

export function MeuPerfilForm({ email, fullName, role }: { email: string; fullName: string; role: AppRole }) {
  const [nomeState, salvarNome, salvandoNome] = useActionState<PerfilState, FormData>(atualizarMeuNome, null);
  const [senhaState, salvarSenha, salvandoSenha] = useActionState<PerfilState, FormData>(trocarMinhaSenha, null);

  return (
    <>
      <section className="rounded-2xl border border-border bg-card p-6 shadow-sm shadow-slate-900/[0.03]">
        <div className="mb-5 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-red-600 to-orange-500">
            <UserRound className="h-5 w-5 text-white" />
          </span>
          <div>
            <h2 className="text-base font-bold text-foreground">Meus dados</h2>
            <p className="text-xs text-muted-foreground">{ROLE_LABEL[role]}</p>
          </div>
        </div>

        <form action={salvarNome} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="full_name" className="text-xs font-bold text-foreground">
              Nome completo
            </label>
            <input
              id="full_name"
              name="full_name"
              defaultValue={fullName}
              required
              minLength={3}
              maxLength={120}
              autoComplete="name"
              placeholder="Como você quer ser chamado no Hub"
              className={inputClass}
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="email" className="text-xs font-bold text-foreground">
              E-mail de acesso
            </label>
            <input id="email" value={email} readOnly disabled className={`${inputClass} opacity-70`} />
            <p className="text-[11px] text-muted-foreground">O e-mail de login só pode ser alterado pelo diretor.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button type="submit" disabled={salvandoNome} className={btnClass}>
              {salvandoNome && <Loader2 className="h-4 w-4 animate-spin" />}
              Salvar nome
            </button>
            <Aviso state={nomeState} />
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-border bg-card p-6 shadow-sm shadow-slate-900/[0.03]">
        <div className="mb-5 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted">
            <KeyRound className="h-5 w-5 text-orange-500" />
          </span>
          <h2 className="text-base font-bold text-foreground">Trocar senha</h2>
        </div>

        <form action={salvarSenha} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="password" className="text-xs font-bold text-foreground">
                Nova senha
              </label>
              <input id="password" name="password" type="password" minLength={8} required autoComplete="new-password" className={inputClass} />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="password_confirm" className="text-xs font-bold text-foreground">
                Repita a nova senha
              </label>
              <input id="password_confirm" name="password_confirm" type="password" minLength={8} required autoComplete="new-password" className={inputClass} />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button type="submit" disabled={salvandoSenha} className={btnClass}>
              {salvandoSenha && <Loader2 className="h-4 w-4 animate-spin" />}
              Trocar senha
            </button>
            <Aviso state={senhaState} />
          </div>
        </form>
      </section>
    </>
  );
}

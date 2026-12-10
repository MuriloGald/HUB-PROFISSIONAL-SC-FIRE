"use client";

import { useState, useTransition } from "react";
import { Check, Pencil, Plus, Trash2, UserCog, X } from "lucide-react";
import { atualizarNomeUsuario, atualizarPapelUsuario, criarUsuario, excluirUsuario, type Usuario } from "@/app/actions/usuarios";
import type { AppRole } from "@/lib/auth/roles";

const inputClass =
  "w-full px-3 py-2 text-sm text-foreground bg-card border border-border rounded-lg focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/10 transition-all";
const labelClass = "text-[10px] font-bold text-muted-foreground uppercase tracking-wider";

const ROLE_LABEL: Record<AppRole, string> = {
  diretor: "Diretor",
  administrador: "Administrador",
  professor: "Professor",
};

const ROLE_BADGE: Record<AppRole, string> = {
  diretor: "bg-red-500/15 text-red-600 dark:text-red-300",
  administrador: "bg-blue-500/15 text-blue-600 dark:text-blue-300",
  professor: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300",
};

export function UsuariosTable({ usuariosIniciais }: { usuariosIniciais: Usuario[] }) {
  const [usuarios, setUsuarios] = useState(usuariosIniciais);
  const [modalAberto, setModalAberto] = useState(false);
  const [pending, startTransition] = useTransition();

  function trocarPapel(userId: string, role: AppRole) {
    const anterior = usuarios;
    setUsuarios((prev) => prev.map((u) => (u.id === userId ? { ...u, role } : u)));
    startTransition(async () => {
      const res = await atualizarPapelUsuario(userId, role);
      if (res.error) {
        setUsuarios(anterior);
        alert(res.error);
      }
    });
  }

  function salvarNome(userId: string, nome: string) {
    const anterior = usuarios;
    setUsuarios((prev) => prev.map((u) => (u.id === userId ? { ...u, full_name: nome.trim() || null } : u)));
    startTransition(async () => {
      const res = await atualizarNomeUsuario(userId, nome);
      if (res.error) {
        setUsuarios(anterior);
        alert(res.error);
      }
    });
  }

  function excluir(u: Usuario) {
    if (!confirm(`Excluir a conta de "${u.full_name || u.email}"? Essa ação não pode ser desfeita.`)) return;
    startTransition(async () => {
      const res = await excluirUsuario(u.id);
      if (res.error) {
        alert(res.error);
        return;
      }
      setUsuarios((prev) => prev.filter((x) => x.id !== u.id));
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button
          onClick={() => setModalAberto(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-500 hover:to-orange-400 text-white text-sm font-semibold rounded-full shadow-lg shadow-orange-500/20 transition-all"
        >
          <Plus className="w-4 h-4" /> Novo usuário
        </button>
      </div>

      <div className="rounded-xl border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-card text-left text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
            <tr>
              <th className="px-4 py-3">Nome</th>
              <th className="px-4 py-3">E-mail</th>
              <th className="px-4 py-3">Papel</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {usuarios.map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-3 text-foreground font-medium">
                  <NomeEditavel nome={u.full_name} onSalvar={(n) => salvarNome(u.id, n)} disabled={pending} />
                </td>
                <td className="px-4 py-3 text-muted-foreground">{u.email}</td>
                <td className="px-4 py-3">
                  <select
                    value={u.role}
                    onChange={(e) => trocarPapel(u.id, e.target.value as AppRole)}
                    disabled={pending}
                    className={`px-2 py-1 text-xs font-semibold rounded-md border-0 ${ROLE_BADGE[u.role]}`}
                  >
                    {(Object.keys(ROLE_LABEL) as AppRole[]).map((r) => (
                      <option key={r} value={r} className="bg-card text-foreground">
                        {ROLE_LABEL[r]}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    onClick={() => excluir(u)}
                    disabled={pending}
                    className="text-muted-foreground hover:text-red-600 dark:hover:text-red-400 transition-colors"
                    title="Excluir usuário"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
            {usuarios.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-muted-foreground">
                  Nenhum usuário cadastrado ainda.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {modalAberto && <NovoUsuarioModal onClose={() => setModalAberto(false)} onCriado={(u) => setUsuarios((prev) => [...prev, u])} />}
    </div>
  );
}

function NomeEditavel({ nome, onSalvar, disabled }: { nome: string | null; onSalvar: (nome: string) => void; disabled: boolean }) {
  const [editando, setEditando] = useState(false);
  const [valor, setValor] = useState(nome ?? "");

  function confirmar() {
    setEditando(false);
    if ((nome ?? "") !== valor.trim()) onSalvar(valor);
  }

  if (!editando) {
    return (
      <button
        type="button"
        onClick={() => {
          setValor(nome ?? "");
          setEditando(true);
        }}
        disabled={disabled}
        className="group inline-flex items-center gap-2 text-left hover:text-red-600 dark:hover:text-orange-300 transition-colors"
        title="Editar nome"
      >
        <span>{nome || "—"}</span>
        <Pencil className="w-3.5 h-3.5 opacity-40 group-hover:opacity-100" />
      </button>
    );
  }

  return (
    <div className="flex items-center gap-1.5">
      <input
        autoFocus
        value={valor}
        maxLength={120}
        onChange={(e) => setValor(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") confirmar();
          if (e.key === "Escape") setEditando(false);
        }}
        placeholder="Nome completo"
        className={inputClass}
      />
      <button type="button" onClick={confirmar} className="p-1.5 rounded-md text-emerald-600 hover:bg-muted" title="Salvar nome">
        <Check className="w-4 h-4" />
      </button>
      <button type="button" onClick={() => setEditando(false)} className="p-1.5 rounded-md text-muted-foreground hover:bg-muted" title="Cancelar">
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

function NovoUsuarioModal({ onClose, onCriado }: { onClose: () => void; onCriado: (u: Usuario) => void }) {
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState<AppRole>("professor");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function criar() {
    if (!email.trim() || !fullName.trim()) {
      setErro("Preencha nome e e-mail.");
      return;
    }
    setErro(null);
    startTransition(async () => {
      const res = await criarUsuario({ email, fullName, role, senhaProvisoria: senha });
      if (res.error || !res.data) {
        setErro(res.error ?? "Não foi possível criar o usuário.");
        return;
      }
      onCriado(res.data);
      onClose();
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-md bg-card border border-border rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
            <UserCog className="w-5 h-5 text-red-600 dark:text-red-400" /> Novo usuário
          </h3>
          <button onClick={onClose} className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div>
          <label className={labelClass}>Nome completo</label>
          <input className={inputClass} value={fullName} onChange={(e) => setFullName(e.target.value)} />
        </div>
        <div>
          <label className={labelClass}>E-mail</label>
          <input className={inputClass} type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label className={labelClass}>Papel</label>
          <select value={role} onChange={(e) => setRole(e.target.value as AppRole)} className={inputClass}>
            {(Object.keys(ROLE_LABEL) as AppRole[]).map((r) => (
              <option key={r} value={r} className="bg-card">
                {ROLE_LABEL[r]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={labelClass}>Senha provisória</label>
          <input
            className={inputClass}
            type="text"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            placeholder="mínimo 6 caracteres"
          />
          <p className="text-[10px] text-muted-foreground/70 mt-1">
            Repasse essa senha à pessoa. Ela pode trocá-la depois em &quot;Esqueci minha senha&quot;.
          </p>
        </div>

        {erro && <p className="text-xs text-red-600 dark:text-red-400">{erro}</p>}

        <button
          onClick={criar}
          disabled={pending}
          className="w-full py-2.5 bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-500 hover:to-orange-400 text-white text-sm font-semibold rounded-lg disabled:opacity-50"
        >
          {pending ? "Criando..." : "Criar usuário"}
        </button>
      </div>
    </div>
  );
}

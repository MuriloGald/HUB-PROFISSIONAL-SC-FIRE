"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, Plus, Pencil, Trash2, PackageOpen, MapPin } from "lucide-react";
import { excluirCliente } from "@/app/actions/clientes";
import type { Cliente } from "@/lib/supabase/types";

export function ClientesList({ clientes }: { clientes: Cliente[] }) {
  const router = useRouter();
  const [termo, setTermo] = useState("");
  const [excluindo, setExcluindo] = useState<string | null>(null);

  async function handleExcluir(c: Cliente) {
    const ok = confirm(
      `Excluir "${c.razao_social}" permanentemente?\n\nIsso também apaga TODOS os documentos (de qualquer módulo) vinculados a este cliente. Essa ação não pode ser desfeita.`
    );
    if (!ok) return;
    setExcluindo(c.id);
    await excluirCliente(c.id);
    setExcluindo(null);
    router.refresh();
  }

  const filtrados = useMemo(() => {
    const t = termo.toLowerCase();
    return clientes.filter(
      (c) =>
        c.razao_social?.toLowerCase().includes(t) ||
        c.cnpj_cpf?.toLowerCase().includes(t) ||
        c.responsavel_nome?.toLowerCase().includes(t)
    );
  }, [clientes, termo]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground font-display">Clientes</h1>
          <p className="text-sm text-muted-foreground mt-1">Empresas e condomínios contratantes. Os dados entram nas turmas e no plano de ensino.</p>
        </div>
        <Link
          href="/clientes/novo"
          className="px-4 py-2 bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-500 hover:to-orange-400 text-white text-xs font-semibold rounded-full shadow-lg shadow-orange-500/20 hover:shadow-orange-500/30 hover:scale-[1.02] transition-all flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> Novo Cliente
        </Link>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          value={termo}
          onChange={(e) => setTermo(e.target.value)}
          placeholder="Buscar por razão social, CNPJ/CPF ou responsável..."
          className="w-full pl-10 pr-3 py-2.5 text-sm text-foreground bg-card border border-border rounded-xl focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/10 transition-all"
        />
      </div>

      <div className="grid gap-3">
        {filtrados.length === 0 && (
          <div className="rounded-2xl bg-card border border-border text-center py-12">
            <PackageOpen className="w-10 h-10 text-muted-foreground/70 mx-auto mb-3" />
            <h3 className="text-muted-foreground font-semibold">Nenhum cliente encontrado</h3>
            <p className="text-xs text-muted-foreground mt-1">{termo ? "Tente buscar por outro termo." : "Comece cadastrando um novo cliente."}</p>
          </div>
        )}

        {filtrados.map((c) => (
          <div
            key={c.id}
            className="rounded-xl bg-card border border-border p-4 flex items-center justify-between flex-wrap gap-4"
          >
            <div>
              <div className="flex items-center gap-2 mb-0.5">
                <h3 className="text-foreground font-semibold">{c.razao_social}</h3>
                <span className="px-2 py-0.5 text-[10px] font-bold text-muted-foreground bg-muted border border-border rounded-full capitalize">{c.tipo}</span>
              </div>
              <p className="text-xs text-muted-foreground">
                <strong className="text-foreground/80">CNPJ/CPF:</strong> {c.cnpj_cpf || "Não informado"} |{" "}
                <strong className="text-foreground/80">Responsável:</strong> {c.responsavel_nome}
              </p>
              <p className="text-xs text-red-600 dark:text-red-400 mt-1 flex items-center gap-1">
                <MapPin className="w-3 h-3" /> {c.cidade} - {c.estado}
              </p>
            </div>
            <div className="flex gap-2">
              <Link
                href={`/clientes/${c.id}/editar`}
                title="Editar cliente"
                className="w-9 h-9 flex items-center justify-center rounded-lg border border-border hover:border-red-500/50 hover:bg-muted text-foreground/80 hover:text-red-600 dark:hover:text-red-400 transition-all"
              >
                <Pencil className="w-4 h-4" />
              </Link>
              <button
                onClick={() => handleExcluir(c)}
                disabled={excluindo === c.id}
                title="Excluir cliente"
                className="w-9 h-9 flex items-center justify-center rounded-lg border border-border hover:border-red-500/50 hover:bg-red-500/10 text-foreground/80 hover:text-red-600 dark:hover:text-red-400 transition-all disabled:opacity-50"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

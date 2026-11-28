"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus, ArrowRight } from "lucide-react";
import type { Cliente } from "@/lib/supabase/types";
import type { ClienteSnapshot } from "@/lib/clientes/types";
import { clienteParaSnapshot } from "@/lib/clientes/snapshot";

interface ClientePickerProps {
  clientes: Cliente[];
  clienteIdInicial?: string;
  /** Para onde voltar depois de cadastrar um cliente novo a partir daqui (ex: o wizard que chamou este picker). */
  redirectToNovoCliente: string;
  titulo?: string;
  descricao?: string;
  onNext: (clienteId: string, cliente: ClienteSnapshot) => void;
  /** Quando informado, mostra a opção de seguir sem vincular cliente. */
  onSkip?: () => void;
}

/** Seletor de cliente compartilhado por todos os wizards de documento — consulta a base única de clientes. */
export function ClientePicker({ clientes, clienteIdInicial, redirectToNovoCliente, titulo = "Selecione o Cliente", descricao, onNext, onSkip }: ClientePickerProps) {
  const [selecionado, setSelecionado] = useState(clienteIdInicial ?? "");

  return (
    <div className="rounded-2xl bg-card border border-border p-6 space-y-6">
      <div>
        <h3 className="text-lg font-bold text-foreground">{titulo}</h3>
        {descricao && <p className="text-sm text-muted-foreground mt-1">{descricao}</p>}
      </div>

      <div className="space-y-1.5">
        <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Cliente cadastrado</label>
        <select
          value={selecionado}
          onChange={(e) => setSelecionado(e.target.value)}
          className="w-full px-3 py-2 text-sm text-foreground bg-card border border-border rounded-lg focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/10 transition-all"
        >
          <option value="" className="bg-card">
            -- Selecione --
          </option>
          {clientes.map((c) => (
            <option key={c.id} value={c.id} className="bg-card">
              {c.razao_social || c.nome} ({c.cnpj_cpf || "sem documento"})
            </option>
          ))}
        </select>
      </div>

      <div className="text-center text-xs text-muted-foreground">ou</div>

      <div className="text-center">
        <Link
          href={`/clientes/novo?redirectTo=${encodeURIComponent(redirectToNovoCliente)}`}
          className="inline-flex items-center gap-2 px-4 py-2 border border-border hover:border-red-500/50 hover:bg-muted text-foreground hover:text-red-600 dark:hover:text-red-400 text-xs font-semibold rounded-lg transition-all"
        >
          <Plus className="w-3.5 h-3.5" /> Cadastrar Novo Cliente
        </Link>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
        {onSkip && (
          <button
            type="button"
            onClick={onSkip}
            className="px-4 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
          >
            Seguir sem cliente
          </button>
        )}
        <button
          type="button"
          disabled={!selecionado}
          onClick={() => {
            const cliente = clientes.find((c) => c.id === selecionado);
            if (cliente) onNext(selecionado, clienteParaSnapshot(cliente));
          }}
          className="px-4 py-2 bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-500 hover:to-orange-400 text-white text-xs font-semibold rounded-full shadow-lg shadow-orange-500/20 hover:shadow-orange-500/30 hover:scale-[1.02] transition-all disabled:opacity-40 disabled:pointer-events-none flex items-center gap-2"
        >
          Avançar <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, UserPlus } from "lucide-react";
import { criarDesignacao, excluirDesignacao } from "@/app/actions/servicos";
import { formatDateBR } from "@/lib/shared/formatters";
import { hojeISO } from "@/lib/servicos/helpers";
import { CATALOGO, type Designacao, type InstrutorLogin } from "@/lib/servicos/types";

const input =
  "w-full px-3 py-2 text-sm text-foreground bg-card border border-border rounded-xl focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/10";
const label = "block text-xs font-semibold text-muted-foreground mb-1";
const SEM_LOGIN = "__texto__";

export function DesignarForm({ instrutores, designacoes }: { instrutores: InstrutorLogin[]; designacoes: Designacao[] }) {
  const router = useRouter();
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState("");
  const [instrutor, setInstrutor] = useState(instrutores[0]?.id ?? SEM_LOGIN);
  const [nome, setNome] = useState("");
  const [empresa, setEmpresa] = useState("");
  const [cidade, setCidade] = useState("");
  const [modalidade, setModalidade] = useState(CATALOGO[0].modalidade);
  const [horas, setHoras] = useState("8");
  const [dias, setDias] = useState<string[]>([hojeISO()]);
  const [obs, setObs] = useState("");

  const nomeDe = (g: Designacao) => (g.instrutor_id ? instrutores.find((i) => i.id === g.instrutor_id)?.nome ?? "Instrutor" : g.instrutor_nome);

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    iniciar(async () => {
      const r = await criarDesignacao({
        instrutor_id: instrutor === SEM_LOGIN ? null : instrutor,
        instrutor_nome: instrutor === SEM_LOGIN ? nome : null,
        empresa,
        cidade,
        modalidade,
        horas: horas ? Number(horas) : null,
        dias,
        obs,
      });
      if (r.error) return setErro(r.error);
      setEmpresa("");
      setCidade("");
      setObs("");
      router.refresh();
    });
  }

  function remover(g: Designacao) {
    if (!confirm(`Remover o treinamento de ${g.empresa} lançado para ${nomeDe(g)}?`)) return;
    iniciar(async () => {
      const r = await excluirDesignacao(g.id);
      if (r.error) setErro(r.error);
      else router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <form onSubmit={enviar} className="rounded-2xl bg-card border border-border p-5 space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className={label}>Instrutor *</label>
            <select className={input} value={instrutor} onChange={(e) => setInstrutor(e.target.value)}>
              {instrutores.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.nome}
                </option>
              ))}
              <option value={SEM_LOGIN}>Instrutor sem login (digitar o nome)</option>
            </select>
          </div>
          {instrutor === SEM_LOGIN && (
            <div>
              <label className={label}>Nome do instrutor *</label>
              <input className={input} value={nome} onChange={(e) => setNome(e.target.value)} required />
            </div>
          )}
          <div>
            <label className={label}>Cliente *</label>
            <input className={input} value={empresa} onChange={(e) => setEmpresa(e.target.value)} required />
          </div>
          <div>
            <label className={label}>Cidade / local</label>
            <input className={input} value={cidade} onChange={(e) => setCidade(e.target.value)} />
          </div>
          <div>
            <label className={label}>Modalidade</label>
            <select className={input} value={modalidade} onChange={(e) => setModalidade(e.target.value)}>
              {CATALOGO.map((c) => (
                <option key={c.modalidade}>{c.modalidade}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={label}>Horas por dia</label>
            <input className={input} type="number" min={0} step="0.5" value={horas} onChange={(e) => setHoras(e.target.value)} />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className={label}>Dias</span>
            <button type="button" onClick={() => setDias([...dias, dias[dias.length - 1] ?? hojeISO()])} className="text-xs font-semibold text-red-600 flex items-center gap-1">
              <Plus className="w-3.5 h-3.5" /> Adicionar dia
            </button>
          </div>
          {dias.map((d, i) => (
            <div key={i} className="flex gap-2">
              <input className={input} type="date" value={d} onChange={(e) => setDias(dias.map((x, k) => (k === i ? e.target.value : x)))} required />
              {dias.length > 1 && (
                <button type="button" onClick={() => setDias(dias.filter((_, k) => k !== i))} className="p-2 text-muted-foreground hover:text-red-600" aria-label="Remover dia">
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>

        <div>
          <label className={label}>Observações para o instrutor</label>
          <textarea className={input} rows={2} value={obs} onChange={(e) => setObs(e.target.value)} />
        </div>

        <p className="text-[11px] text-muted-foreground">O instrutor vê data, cliente, cidade e modalidade. Nenhum valor é compartilhado.</p>
        {erro && <p className="text-sm text-red-600">{erro}</p>}
        <button
          type="submit"
          disabled={pendente}
          className="px-5 py-2 bg-gradient-to-r from-red-600 to-orange-500 text-white text-xs font-semibold rounded-full shadow-lg shadow-orange-500/20 disabled:opacity-50 flex items-center gap-2"
        >
          <UserPlus className="w-4 h-4" /> Lançar para o instrutor
        </button>
      </form>

      <div className="space-y-2">
        <h2 className="text-sm font-bold text-foreground">Já lançados</h2>
        {designacoes.length === 0 && <p className="text-xs text-muted-foreground">Nenhum treinamento lançado para instrutores ainda.</p>}
        {designacoes.map((g) => (
          <div key={g.id} className="rounded-xl bg-card border border-border p-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-sm font-semibold text-foreground truncate">
                {nomeDe(g)} · {g.empresa}
              </div>
              <div className="text-xs text-muted-foreground">
                {g.modalidade} · {g.dias.map(formatDateBR).join(", ")}
                {g.cidade ? ` · ${g.cidade}` : ""}
                {!g.instrutor_id ? " · sem login" : ""}
              </div>
            </div>
            <button type="button" onClick={() => remover(g)} disabled={pendente} className="p-2 text-muted-foreground hover:text-red-600" aria-label="Remover">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

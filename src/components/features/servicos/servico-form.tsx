"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { excluirServico, salvarServico } from "@/app/actions/servicos";
import { brl, hojeISO } from "@/lib/servicos/helpers";
import { CATALOGO, STATUS_FLUXO, type DiaServico, type Servico, type StatusServico, type TipoServico } from "@/lib/servicos/types";

const input =
  "w-full px-3 py-2 text-sm text-foreground bg-card border border-border rounded-xl focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/10";
const label = "block text-xs font-semibold text-muted-foreground mb-1";

export function ServicoForm({ servico, focoFaturar, parceiros }: { servico?: Servico; focoFaturar?: boolean; parceiros: string[] }) {
  const router = useRouter();
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState("");

  const inicial = CATALOGO.find((c) => c.modalidade === servico?.modalidade) ?? CATALOGO[0];
  const [tipo, setTipo] = useState<TipoServico>(servico?.tipo ?? "Treinamento");
  const [modalidade, setModalidade] = useState(servico?.modalidade ?? inicial.modalidade);
  const [empresa, setEmpresa] = useState(servico?.empresa ?? "");
  const [cidade, setCidade] = useState(servico?.cidade ?? "");
  const [contratante, setContratante] = useState(servico?.contratante ?? "SCFIRE");
  const [dias, setDias] = useState<DiaServico[]>(servico?.dias?.length ? servico.dias : [{ data: hojeISO(), horas: inicial.horas }]);
  const [valorHora, setValorHora] = useState<string>(String(servico?.valor_hora ?? inicial.valorHora ?? ""));
  const [valor, setValor] = useState<string>(String(servico?.valor ?? ""));
  const [manual, setManual] = useState(Boolean(servico));
  const [parceiro, setParceiro] = useState(servico?.parceiro ?? "");
  const [outro, setOutro] = useState(servico?.outro_instrutor ?? "");
  const [participantes, setParticipantes] = useState<string>(String(servico?.participantes ?? ""));
  const [status, setStatus] = useState<StatusServico>(focoFaturar ? "Faturado" : servico?.status ?? "Cliente Fechado");
  const [nf, setNf] = useState(servico?.nf ?? "");
  const [emissao, setEmissao] = useState(servico?.emissao ?? "");
  const [pagamento, setPagamento] = useState(servico?.pagamento ?? "");
  const [prazo, setPrazo] = useState(servico?.prazo ?? "");
  const [obs, setObs] = useState(servico?.obs ?? "");

  const mods = CATALOGO.filter((c) => c.tipo === tipo);
  const horas = dias.reduce((t, d) => t + (Number(d.horas) || 0), 0);

  function calcular(novoTipo: TipoServico, vh: string, ds: DiaServico[], mod: string) {
    if (manual) return;
    if (novoTipo === "Treinamento") {
      const h = ds.reduce((t, d) => t + (Number(d.horas) || 0), 0);
      setValor(String(+(h * (Number(vh) || 0)).toFixed(2)));
    } else {
      setValor(String(CATALOGO.find((c) => c.modalidade === mod)?.valorFixo ?? ""));
    }
  }

  function trocarTipo(t: TipoServico) {
    const primeiro = CATALOGO.find((c) => c.tipo === t)!;
    setTipo(t);
    setModalidade(primeiro.modalidade);
    const ds = t === "Treinamento" ? dias.map((d, i) => (i === 0 ? { ...d, horas: primeiro.horas } : d)) : dias.map((d) => ({ ...d, horas: null }));
    setDias(ds);
    const vh = String(primeiro.valorHora ?? "");
    setValorHora(vh);
    calcular(t, vh, ds, primeiro.modalidade);
  }

  function trocarModalidade(m: string) {
    const item = CATALOGO.find((c) => c.modalidade === m)!;
    setModalidade(m);
    let ds = dias;
    let vh = valorHora;
    if (tipo === "Treinamento") {
      ds = dias.map((d, i) => (i === 0 ? { ...d, horas: item.horas } : d));
      vh = String(item.valorHora ?? valorHora);
      setDias(ds);
      setValorHora(vh);
    }
    calcular(tipo, vh, ds, m);
  }

  function mudarDia(i: number, patch: Partial<DiaServico>) {
    const ds = dias.map((d, k) => (k === i ? { ...d, ...patch } : d));
    setDias(ds);
    calcular(tipo, valorHora, ds, modalidade);
  }

  function adicionarDia() {
    const ultima = dias[dias.length - 1];
    const d = new Date(`${ultima?.data || hojeISO()}T12:00:00`);
    d.setDate(d.getDate() + 1);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const ds = [...dias, { data: iso, horas: ultima?.horas ?? null }];
    setDias(ds);
    calcular(tipo, valorHora, ds, modalidade);
  }

  function removerDia(i: number) {
    const ds = dias.filter((_, k) => k !== i);
    setDias(ds);
    calcular(tipo, valorHora, ds, modalidade);
  }

  function salvar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    iniciar(async () => {
      const r = await salvarServico({
        id: servico?.id,
        tipo,
        modalidade,
        contratante,
        empresa,
        cidade,
        dias,
        valor_hora: tipo === "Treinamento" ? Number(valorHora) || null : null,
        valor: Number(valor) || 0,
        parceiro,
        outro_instrutor: outro,
        participantes: participantes ? Number(participantes) : null,
        status,
        nf,
        emissao,
        pagamento,
        prazo,
        concluido_em: servico?.concluido_em ?? null,
        obs,
      });
      if (r.error) return setErro(r.error);
      router.push("/servicos");
      router.refresh();
    });
  }

  function excluir() {
    if (!servico || !confirm(`Excluir "${servico.empresa}"? Essa ação não pode ser desfeita.`)) return;
    iniciar(async () => {
      const r = await excluirServico(servico.id);
      if (r.error) return setErro(r.error);
      router.push("/servicos");
      router.refresh();
    });
  }

  return (
    <form onSubmit={salvar} className="space-y-5">
      <div className="rounded-2xl bg-card border border-border p-5 space-y-4">
        <div className="flex gap-2">
          {(["Treinamento", "Vistoria"] as TipoServico[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => trocarTipo(t)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold border ${
                tipo === t ? "bg-gradient-to-r from-red-600 to-orange-500 text-white border-transparent" : "bg-card text-muted-foreground border-border"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          {mods.map((m) => (
            <button
              key={m.modalidade}
              type="button"
              onClick={() => trocarModalidade(m.modalidade)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                modalidade === m.modalidade ? "border-red-500 text-red-700 bg-red-50 dark:bg-red-500/10 dark:text-orange-300" : "border-border text-muted-foreground bg-card"
              }`}
            >
              {m.modalidade.replace(/^Brigada |^Vistoria /, "")}
              {m.horas ? ` · ${m.horas}h` : ""}
            </button>
          ))}
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className={label}>Cliente *</label>
            <input className={input} value={empresa} onChange={(e) => setEmpresa(e.target.value)} required />
          </div>
          <div>
            <label className={label}>Cidade</label>
            <input className={input} value={cidade} onChange={(e) => setCidade(e.target.value)} />
          </div>
          <div>
            <label className={label}>Contratante</label>
            <input className={input} value={contratante} onChange={(e) => setContratante(e.target.value)} />
          </div>
          {tipo === "Treinamento" && (
            <div>
              <label className={label}>Participantes</label>
              <input className={input} type="number" min={0} value={participantes} onChange={(e) => setParticipantes(e.target.value)} />
            </div>
          )}
        </div>
      </div>

      <div className="rounded-2xl bg-card border border-border p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-foreground">Dias do serviço</h2>
          <button type="button" onClick={adicionarDia} className="text-xs font-semibold text-red-600 flex items-center gap-1">
            <Plus className="w-3.5 h-3.5" /> Adicionar dia
          </button>
        </div>
        {dias.map((d, i) => (
          <div key={i} className="flex items-end gap-3">
            <div className="flex-1">
              <label className={label}>{i + 1}º dia</label>
              <input className={input} type="date" value={d.data} onChange={(e) => mudarDia(i, { data: e.target.value })} required />
            </div>
            {tipo === "Treinamento" && (
              <div className="w-28">
                <label className={label}>Horas</label>
                <input
                  className={input}
                  type="number"
                  min={0}
                  step="0.5"
                  value={d.horas ?? ""}
                  onChange={(e) => mudarDia(i, { horas: e.target.value === "" ? null : Number(e.target.value) })}
                />
              </div>
            )}
            {dias.length > 1 && (
              <button type="button" onClick={() => removerDia(i)} className="p-2 text-muted-foreground hover:text-red-600" aria-label="Remover dia">
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        ))}
        {tipo === "Vistoria" && (
          <div>
            <label className={label}>Prazo para concluir (opcional)</label>
            <input className={input} type="date" value={prazo} onChange={(e) => setPrazo(e.target.value)} />
          </div>
        )}
      </div>

      <div className="rounded-2xl bg-card border border-border p-5 space-y-4">
        <h2 className="text-sm font-bold text-foreground">Valores</h2>
        <div className="grid sm:grid-cols-3 gap-4">
          {tipo === "Treinamento" && (
            <div>
              <label className={label}>Valor da hora (R$)</label>
              <input
                className={input}
                type="number"
                min={0}
                step="0.01"
                value={valorHora}
                onChange={(e) => {
                  setValorHora(e.target.value);
                  calcular(tipo, e.target.value, dias, modalidade);
                }}
              />
            </div>
          )}
          <div>
            <label className={label}>Valor total (R$)</label>
            <input
              className={input}
              type="number"
              min={0}
              step="0.01"
              value={valor}
              onChange={(e) => {
                setManual(true);
                setValor(e.target.value);
              }}
            />
            {tipo === "Treinamento" && (
              <p className="text-[11px] text-muted-foreground mt-1">
                {horas}h × {brl(Number(valorHora) || 0)} {manual ? "(valor ajustado à mão)" : ""}
              </p>
            )}
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className={label}>Parceiro que atua comigo (recebe parte)</label>
            <input className={input} list="parceiros-dl" value={parceiro} onChange={(e) => setParceiro(e.target.value)} />
            <datalist id="parceiros-dl">
              {parceiros.map((p) => (
                <option key={p} value={p} />
              ))}
            </datalist>
          </div>
          <div>
            <label className={label}>Outro(s) instrutor(es) que fazem no meu lugar</label>
            <input className={input} value={outro} onChange={(e) => setOutro(e.target.value)} placeholder="Ex.: Marcos Lima; Beto" />
          </div>
        </div>
      </div>

      <div className="rounded-2xl bg-card border border-border p-5 space-y-4">
        <h2 className="text-sm font-bold text-foreground">Andamento</h2>
        <div className="flex flex-wrap gap-2">
          {[...STATUS_FLUXO, "Cancelado" as const].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatus(st)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${
                status === st ? "bg-gradient-to-r from-red-600 to-orange-500 text-white border-transparent" : "bg-card text-muted-foreground border-border"
              }`}
            >
              {st}
            </button>
          ))}
        </div>
        {(status === "Faturado" || status === "Pago" || nf) && (
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className={label}>Nº da NF {status === "Faturado" && "*"}</label>
              <input className={input} value={nf} onChange={(e) => setNf(e.target.value)} autoFocus={focoFaturar} />
            </div>
            <div>
              <label className={label}>Emissão</label>
              <input className={input} type="date" value={emissao} onChange={(e) => setEmissao(e.target.value)} />
            </div>
            <div>
              <label className={label}>Pagamento</label>
              <input className={input} type="date" value={pagamento} onChange={(e) => setPagamento(e.target.value)} />
            </div>
          </div>
        )}
        <div>
          <label className={label}>Observações</label>
          <textarea className={input} rows={3} value={obs} onChange={(e) => setObs(e.target.value)} />
        </div>
      </div>

      {erro && <p className="text-sm text-red-600">{erro}</p>}

      <div className="flex items-center justify-between gap-3">
        {servico ? (
          <button type="button" onClick={excluir} disabled={pendente} className="text-xs font-semibold text-red-600 hover:underline">
            Excluir serviço
          </button>
        ) : (
          <span />
        )}
        <div className="flex gap-2">
          <button type="button" onClick={() => router.push("/servicos")} className="px-4 py-2 text-xs font-semibold rounded-full border border-border text-muted-foreground">
            Cancelar
          </button>
          <button
            type="submit"
            disabled={pendente}
            className="px-5 py-2 bg-gradient-to-r from-red-600 to-orange-500 text-white text-xs font-semibold rounded-full shadow-lg shadow-orange-500/20 disabled:opacity-50"
          >
            {servico ? "Salvar alterações" : "Lançar serviço"}
          </button>
        </div>
      </div>
    </form>
  );
}

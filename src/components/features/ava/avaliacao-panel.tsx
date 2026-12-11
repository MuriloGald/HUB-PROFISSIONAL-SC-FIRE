"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, ClipboardList, Flame, HeartPulse, Loader2, TriangleAlert } from "lucide-react";
import { buscarQuestoesAvaliacao, buscarTodasAvaliacoesDoAluno, enviarAvaliacao, type FaseAvaliacao } from "@/app/actions/ava";
import type { AvaliacaoResultado, QuestaoAvaliacao } from "@/lib/ava/types";

interface AvaliacaoPanelProps {
  classId: string;
  studentId: string;
  trainingId: string;
}

export function AvaliacaoPanel({ classId, studentId, trainingId }: AvaliacaoPanelProps) {
  const [faseAtiva, setFaseAtiva] = useState<FaseAvaliacao>("incendio");
  const [carregando, setCarregando] = useState(true);
  const [questoes, setQuestoes] = useState<QuestaoAvaliacao[]>([]);
  const [respostas, setRespostas] = useState<Record<number, number>>({});
  const [resultados, setResultados] = useState<Record<string, AvaliacaoResultado>>({});
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    (async () => {
      setCarregando(true);
      setErro("");
      setRespostas({});
      const [questoesRes, resultadosRes] = await Promise.all([
        buscarQuestoesAvaliacao(trainingId, studentId, faseAtiva, 10),
        buscarTodasAvaliacoesDoAluno(classId, studentId, trainingId),
      ]);
      setQuestoes(questoesRes.data);
      if (resultadosRes.data) setResultados(resultadosRes.data);
      setCarregando(false);
    })();
  }, [classId, studentId, trainingId, faseAtiva]);

  async function handleEnviar() {
    if (Object.keys(respostas).length < questoes.length) {
      setErro("Responda todas as perguntas antes de enviar.");
      return;
    }
    setErro("");
    setEnviando(true);
    const vetor = questoes.map((_, i) => respostas[i]);
    const res = await enviarAvaliacao(classId, studentId, trainingId, vetor, faseAtiva);
    if ("error" in res && res.error) {
      setErro(res.error);
      setEnviando(false);
      return;
    }
    setResultados((prev) => ({ ...prev, [faseAtiva]: res.data! }));
    setEnviando(false);
  }

  const resultadoAtual = resultados[faseAtiva];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-2 text-foreground pb-2 border-b border-border">
        <div className="flex items-center gap-2">
          <ClipboardList className="w-5 h-5 text-red-500" />
          <h3 className="text-base font-bold">Avaliação de Aprendizagem</h3>
        </div>
        <span className="text-xs text-muted-foreground">Prova em 2 Fases</span>
      </div>

      {/* Seleção de Prova/Fase */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setFaseAtiva("incendio")}
          className={`p-3 rounded-xl border flex flex-col items-start gap-1 transition-all text-left ${
            faseAtiva === "incendio"
              ? "bg-red-500/10 border-red-500 text-foreground"
              : "bg-card border-border text-muted-foreground hover:bg-muted"
          }`}
        >
          <div className="flex items-center gap-1.5 font-bold text-xs">
            <Flame className="w-4 h-4 text-red-500" />
            <span>Prova 1: Combate a Incêndio</span>
          </div>
          <span className="text-[10px] text-muted-foreground">
            {resultados.incendio ? `Concluída (${resultados.incendio.acertos}/${resultados.incendio.total} acertos)` : "Pendente (Máx. 10 questões)"}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setFaseAtiva("primeiros_socorros")}
          className={`p-3 rounded-xl border flex flex-col items-start gap-1 transition-all text-left ${
            faseAtiva === "primeiros_socorros"
              ? "bg-red-500/10 border-red-500 text-foreground"
              : "bg-card border-border text-muted-foreground hover:bg-muted"
          }`}
        >
          <div className="flex items-center gap-1.5 font-bold text-xs">
            <HeartPulse className="w-4 h-4 text-red-600 dark:text-red-400" />
            <span>Prova 2: Primeiros Socorros</span>
          </div>
          <span className="text-[10px] text-muted-foreground">
            {resultados.primeiros_socorros
              ? `Concluída (${resultados.primeiros_socorros.acertos}/${resultados.primeiros_socorros.total} acertos)`
              : "Pendente (Máx. 10 questões)"}
          </span>
        </button>
      </div>

      {carregando ? (
        <div className="flex flex-col items-center gap-3 py-12">
          <Loader2 className="w-6 h-6 text-red-500 animate-spin" />
          <p className="text-xs text-muted-foreground">Carregando questões...</p>
        </div>
      ) : questoes.length === 0 && !resultadoAtual ? (
        <div className="flex flex-col items-center gap-3 py-12 text-center">
          <TriangleAlert className="w-10 h-10 text-amber-500" />
          <p className="text-sm text-foreground/80">Não há questões cadastradas para esta fase do curso.</p>
        </div>
      ) : resultadoAtual ? (
        <CorrecaoProva resultado={resultadoAtual} fase={faseAtiva} />
      ) : (
        <div className="space-y-5">
          {questoes.map((q, qi) => (
            <div key={qi} className="rounded-xl bg-card border border-border p-4 space-y-3">
              <p className="text-sm text-foreground font-semibold">
                {qi + 1}. {q.pergunta}
              </p>
              <div className="space-y-2">
                {q.opcoes.map((o, oi) => (
                  <label
                    key={oi}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-lg border cursor-pointer transition-all text-sm ${
                      respostas[qi] === oi ? "bg-red-500/10 border-red-500 text-foreground" : "border-border text-foreground/80 hover:bg-muted"
                    }`}
                  >
                    <input
                      type="radio"
                      name={`questao-${qi}`}
                      checked={respostas[qi] === oi}
                      onChange={() => setRespostas((r) => ({ ...r, [qi]: oi }))}
                      className="accent-red-500"
                    />
                    {o.texto}
                  </label>
                ))}
              </div>
            </div>
          ))}

          {erro && <p className="text-xs text-red-600 dark:text-red-400">{erro}</p>}

          <button
            onClick={handleEnviar}
            disabled={enviando}
            className="w-full py-3 bg-gradient-to-r from-red-600 to-orange-500 hover:brightness-105 shadow-sm shadow-orange-500/25 text-white text-sm font-bold rounded-xl transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {enviando ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            Enviar {faseAtiva === "incendio" ? "Prova de Combate a Incêndio" : "Prova de Primeiros Socorros"}
          </button>
        </div>
      )}
    </div>
  );
}

function CorrecaoProva({ resultado, fase }: { resultado: AvaliacaoResultado; fase: FaseAvaliacao }) {
  const nota = resultado.total ? (resultado.acertos / resultado.total) * 10 : 0;
  const notaTexto = nota.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const revisar = resultado.correcao ?? [];
  const nomeProva = fase === "incendio" ? "Combate a Incêndio" : "Primeiros Socorros";

  return (
    <div className="space-y-4">
      <div className="bg-card border border-border rounded-2xl p-5 space-y-3">
        <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="w-5 h-5" />
          <span className="text-sm font-bold">Prova de {nomeProva} enviada</span>
        </div>
        <p className="text-sm text-foreground/85 leading-relaxed">
          Parabéns por concluir a avaliação! Você se dedicou ao treinamento e isso já faz diferença: quem treina reage melhor quando
          a emergência acontece de verdade.
        </p>
        <div className="flex items-center gap-4 rounded-xl bg-orange-100/70 dark:bg-orange-500/10 p-4">
          <div className="text-center shrink-0">
            <div className="text-4xl font-extrabold text-red-800 dark:text-red-300 leading-none">{notaTexto}</div>
            <div className="text-[11px] text-muted-foreground mt-1">de 10</div>
          </div>
          <p className="text-sm text-foreground/85">
            Você acertou <strong>{resultado.acertos} de {resultado.total}</strong> questões.
            {revisar.length > 0
              ? <> Separamos abaixo {revisar.length === 1 ? "a questão que merece" : `as ${revisar.length} questões que merecem`} uma revisada, com a intenção de cada uma.</>
              : <> Gabaritou! Nenhuma questão para revisar.</>}
          </p>
        </div>
      </div>

      {revisar.length > 0 && (
        <div className="space-y-3">
          <p className="text-xs font-bold tracking-wider text-emerald-800 dark:text-emerald-300">PARA REVISAR</p>
          {revisar.map((c) => (
            <div key={c.numero} className="bg-card border border-border rounded-2xl p-4 space-y-2.5">
              <p className="text-[11px] font-bold tracking-wide text-orange-500">
                QUESTÃO {c.numero}{c.tema ? ` · ${c.tema.toUpperCase()}` : ""}
              </p>
              <p className="text-sm font-semibold text-foreground">{c.pergunta}</p>
              <div className="rounded-lg bg-red-50 dark:bg-red-500/10 px-3 py-2 text-sm text-red-900 dark:text-red-200">
                <strong>Sua resposta:</strong> {c.suaResposta ?? "não respondida"}
              </div>
              <div className="rounded-lg bg-emerald-50 dark:bg-emerald-500/10 px-3 py-2 text-sm text-emerald-900 dark:text-emerald-200">
                <strong>Resposta esperada:</strong> {c.respostaEsperada}
              </div>
              {c.feedback && (
                <p className="text-sm text-foreground/85 leading-relaxed">
                  <strong className="text-emerald-800 dark:text-emerald-300">A intenção desta questão</strong> {c.feedback}
                </p>
              )}
            </div>
          ))}
          <p className="text-sm text-foreground/80 leading-relaxed">
            Errar no treinamento é o melhor lugar para errar. Se ficou alguma dúvida, fale com seu instrutor ou reveja os simuladores na aba Simuladores.
          </p>
        </div>
      )}
    </div>
  );
}

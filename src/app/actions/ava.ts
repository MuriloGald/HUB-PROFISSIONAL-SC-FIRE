"use server";

import { createClient } from "@/lib/supabase/server";
import { alunoPodeResponder } from "./turmas";
import type { ConteudoAula } from "@/lib/treinador/types";
import type { AvaliacaoResultado, CorrecaoQuestao, QuestaoAvaliacao, TurmaAva } from "@/lib/ava/types";

/** Busca a turma pelo token do QR (mesmo QR do check-in) — usada pelo Ambiente Virtual de Aprendizagem do aluno. */
export async function buscarTurmaParaAva(token: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("classes")
    .select("id,status,training:trainings(id,name),cliente:clientes(nome,razao_social)")
    .eq("qr_code_token", token)
    .single();

  if (error) return { error: "Turma não encontrada. Verifique o QR Code com o instrutor." };

  const row = data as unknown as {
    id: string;
    status: string;
    training: { id: string; name: string } | null;
    cliente: { nome: string; razao_social: string | null } | null;
  };

  const turma: TurmaAva = {
    id: row.id,
    status: row.status,
    trainingId: row.training?.id ?? "",
    trainingName: row.training?.name ?? "",
    clienteNome: row.cliente ? row.cliente.razao_social || row.cliente.nome : null,
  };

  return { data: turma };
}

function seededShuffle<T>(array: T[], seedStr: string): T[] {
  const result = [...array];
  let h = 0;
  for (let i = 0; i < seedStr.length; i++) {
    h = (Math.imul(31, h) + seedStr.charCodeAt(i)) | 0;
  }
  const random = () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export type FaseAvaliacao = "incendio" | "primeiros_socorros";

interface LinhaBancoQuestoes {
  tema: string;
  ordem: number;
  variacao: number;
  pergunta: string;
  opcoes: { texto: string; correta: boolean }[];
  feedback?: string | null;
}

/**
 * Monta a prova da fase a partir do banco de questões (public.banco_questoes):
 * UMA variação sorteada por tema — temas da fase + temas "ambas" (abordagem
 * inicial) —, na ordem dos temas, com as alternativas embaralhadas. O sorteio
 * usa o aluno + fase como semente, então o mesmo aluno sempre recebe a mesma
 * prova (e a correção no servidor bate com o que ele viu), mas alunos
 * diferentes recebem variações diferentes.
 * Devolve null quando o banco não tem questões para a fase (cai no modelo antigo).
 */
async function montarProvaDoBanco(fase: FaseAvaliacao, studentId: string | undefined, limit: number): Promise<QuestaoAvaliacao[] | null> {
  const supabase = await createClient();
  const consulta = (colunas: string) =>
    supabase
      .from("banco_questoes")
      .select(colunas)
      .eq("ativo", true)
      .in("fase", [fase, "ambas"])
      .order("ordem", { ascending: true })
      .order("variacao", { ascending: true });
  // A coluna feedback vem da migration 038; sem ela, a prova continua funcionando.
  let { data, error } = await consulta("tema,ordem,variacao,pergunta,opcoes,feedback");
  if (error) ({ data, error } = await consulta("tema,ordem,variacao,pergunta,opcoes"));

  // Tabela ainda não criada ou vazia: usa as questões dos roteiros dos subtemas.
  if (error || !data || data.length === 0) return null;

  const porTema = new Map<string, LinhaBancoQuestoes[]>();
  for (const linha of data as unknown as LinhaBancoQuestoes[]) {
    const lista = porTema.get(linha.tema) ?? [];
    lista.push(linha);
    porTema.set(linha.tema, lista);
  }

  const semente = `${studentId ?? "anonimo"}_${fase}`;
  const prova: QuestaoAvaliacao[] = [];
  for (const [tema, variacoes] of porTema) {
    const [escolhida] = seededShuffle(variacoes, `${semente}_${tema}`);
    prova.push({
      subtemaNome: tema,
      pergunta: escolhida.pergunta,
      opcoes: seededShuffle(escolhida.opcoes, `${semente}_${tema}_opcoes`),
      feedback: escolhida.feedback ?? null,
    });
  }

  return prova.slice(0, limit);
}

/** Questões das roteiros dos subtemas do curso (modelo antigo, usado quando o banco de questões está vazio). */
async function montarProvaDosSubtemas(trainingId: string, studentId: string | undefined, fase: FaseAvaliacao, limit: number) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("training_subthemes")
    .select("sort_order,subtheme:subthemes(name,category,conteudo)")
    .eq("training_id", trainingId)
    .order("sort_order", { ascending: true });

  if (error) return { error: error.message, data: [] as QuestaoAvaliacao[] };

  const rows = (data ?? []) as unknown as {
    subtheme: { name: string; category: string; conteudo: ConteudoAula | null } | null;
  }[];

  const banco: QuestaoAvaliacao[] = [];
  for (const r of rows) {
    if (!r.subtheme) continue;
    const cat = (r.subtheme.category || r.subtheme.conteudo?.modulo || "").toLowerCase();
    const subName = (r.subtheme.name || "").toLowerCase();

    const isPrimeirosSocorros =
      cat.includes("socorro") ||
      cat.includes("aph") ||
      subName.includes("b4") ||
      subName.includes("b5") ||
      subName.includes("b6") ||
      subName.includes("socorros");

    if (fase === "primeiros_socorros" && !isPrimeirosSocorros) continue;
    if (fase === "incendio" && isPrimeirosSocorros) continue;

    const perguntas = r.subtheme.conteudo?.verificacao?.questoes ?? [];
    for (const q of perguntas) {
      banco.push({ subtemaNome: r.subtheme.name ?? "", pergunta: q.pergunta, opcoes: q.opcoes });
    }
  }

  let questoes = banco;
  if (questoes.length > limit) {
    const seed = studentId ? `${studentId}_${fase}` : undefined;
    questoes = seed ? seededShuffle(banco, seed).slice(0, limit) : banco.slice(0, limit);
  }

  return { data: questoes };
}

/** Prova completa (com o gabarito) — só para uso no servidor, na correção. */
async function montarProva(trainingId: string, studentId: string | undefined, fase: FaseAvaliacao, limit: number) {
  const doBanco = await montarProvaDoBanco(fase, studentId, limit);
  if (doBanco) return { data: doBanco };
  return montarProvaDosSubtemas(trainingId, studentId, fase, limit);
}

/**
 * Questões da prova para o aluno responder (padrão 10). O gabarito NÃO vai para
 * o navegador: todas as alternativas saem com correta = false e a correção é
 * feita no servidor, em enviarAvaliacao.
 */
export async function buscarQuestoesAvaliacao(
  trainingId: string,
  studentId?: string,
  fase: FaseAvaliacao = "incendio",
  limit = 10
) {
  const res = await montarProva(trainingId, studentId, fase, limit);
  const semGabarito = res.data.map((q) => ({
    subtemaNome: q.subtemaNome,
    pergunta: q.pergunta,
    opcoes: q.opcoes.map((o) => ({ texto: o.texto, correta: false })),
  }));
  return "error" in res && res.error ? { error: res.error, data: semGabarito } : { data: semGabarito };
}

/** Lista as questões que o aluno errou, com a resposta esperada e o feedback. */
function montarCorrecao(questoes: QuestaoAvaliacao[], respostas: number[]): CorrecaoQuestao[] {
  const correcao: CorrecaoQuestao[] = [];
  questoes.forEach((q, i) => {
    const escolhida = respostas[i];
    if (escolhida !== undefined && escolhida !== null && q.opcoes[escolhida]?.correta) return;
    const certa = q.opcoes.find((o) => o.correta);
    if (!certa) return;
    correcao.push({
      numero: i + 1,
      tema: q.subtemaNome,
      pergunta: q.pergunta,
      suaResposta: escolhida !== undefined && escolhida !== null ? q.opcoes[escolhida]?.texto ?? null : null,
      respostaEsperada: certa.texto,
      feedback: q.feedback ?? null,
    });
  });
  return correcao;
}

/** Acrescenta a correção (questões erradas) aos resultados já gravados. */
async function comCorrecao(porFase: Record<string, AvaliacaoResultado>, trainingId: string | undefined, studentId: string) {
  if (!trainingId) return porFase;
  for (const [fase, r] of Object.entries(porFase)) {
    const prova = await montarProva(trainingId, studentId, fase as FaseAvaliacao, r.total || 10);
    if (prova.data.length) r.correcao = montarCorrecao(prova.data, r.respostas ?? []);
  }
  return porFase;
}

/** Busca os resultados de todas as fases já respondidas pelo aluno nesta turma. */
export async function buscarTodasAvaliacoesDoAluno(classId: string, studentId: string, trainingId?: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("avaliacao_respostas")
    .select("fase,respostas,acertos,total")
    .eq("class_id", classId)
    .eq("student_id", studentId);

  if (error) {
    // Se a coluna 'fase' ainda não foi criada no Supabase via migration, busca sem ela
    const fallback = await supabase
      .from("avaliacao_respostas")
      .select("respostas,acertos,total")
      .eq("class_id", classId)
      .eq("student_id", studentId);

    const porFase: Record<string, AvaliacaoResultado> = {};
    if (fallback.data && fallback.data.length > 0) {
      const item = fallback.data[0] as unknown as { respostas: number[]; acertos: number; total: number };
      porFase["incendio"] = { acertos: item.acertos, total: item.total, respostas: item.respostas };
    }
    return { data: await comCorrecao(porFase, trainingId, studentId) };
  }

  const porFase: Record<string, AvaliacaoResultado> = {};
  (data ?? []).forEach((r) => {
    const item = r as unknown as { fase?: string; respostas: number[]; acertos: number; total: number };
    porFase[item.fase || "incendio"] = { acertos: item.acertos, total: item.total, respostas: item.respostas };
  });

  return { data: await comCorrecao(porFase, trainingId, studentId) };
}

/** Recebe as respostas do aluno para uma determinada fase, recalcula o score e grava. */
export async function enviarAvaliacao(
  classId: string,
  studentId: string,
  trainingId: string,
  respostas: number[],
  fase: FaseAvaliacao = "incendio"
) {
  const bloqueio = await alunoPodeResponder(classId, studentId);
  if (bloqueio) return { error: bloqueio };

  const provaRes = await montarProva(trainingId, studentId, fase, 10);
  if ("error" in provaRes && provaRes.error) return { error: provaRes.error };
  const questoes = provaRes.data;

  let acertos = 0;
  questoes.forEach((q, i) => {
    const indiceEscolhido = respostas[i];
    if (indiceEscolhido !== undefined && q.opcoes[indiceEscolhido]?.correta) acertos++;
  });

  const supabase = await createClient();

  // Tenta salvar incluindo a coluna 'fase'
  let { error } = await supabase.from("avaliacao_respostas").insert({
    class_id: classId,
    student_id: studentId,
    fase,
    respostas,
    acertos,
    total: questoes.length,
  });

  // Se der erro porque a coluna 'fase' ainda não foi criada no banco, faz o fallback salvando sem a coluna 'fase'
  if (error && (error.message.includes("fase") || error.code === "PGRST204" || error.code === "42703")) {
    const fallback = await supabase.from("avaliacao_respostas").insert({
      class_id: classId,
      student_id: studentId,
      respostas,
      acertos,
      total: questoes.length,
    });
    error = fallback.error;
  }

  if (error) {
    if (error.code === "23505") return { error: "Você já respondeu a esta avaliação." };
    return { error: error.message };
  }

  return {
    data: { acertos, total: questoes.length, respostas, correcao: montarCorrecao(questoes, respostas) } as AvaliacaoResultado,
  };
}

export interface PesquisaSalva {
  notas: number[];
  comentario: string | null;
}

/** Verifica se o aluno já respondeu a pesquisa de satisfação desta turma. */
export async function buscarPesquisaDoAluno(classId: string, studentId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("pesquisas_satisfacao")
    .select("notas,comentario")
    .eq("class_id", classId)
    .eq("student_id", studentId)
    .maybeSingle();

  if (!data) return { data: null };
  return { data: data as unknown as PesquisaSalva };
}

/** Grava a pesquisa de satisfação do aluno para esta turma. */
export async function enviarPesquisaSatisfacao(classId: string, studentId: string, notas: number[], comentario: string) {
  const bloqueio = await alunoPodeResponder(classId, studentId);
  if (bloqueio) return { error: bloqueio };

  const supabase = await createClient();
  const { error } = await supabase.from("pesquisas_satisfacao").insert({
    class_id: classId,
    student_id: studentId,
    notas,
    comentario: comentario.trim() || null,
  });

  if (error) {
    if (error.code === "23505") return { error: "Você já respondeu a pesquisa de satisfação desta turma." };
    return { error: error.message };
  }

  return { success: true };
}

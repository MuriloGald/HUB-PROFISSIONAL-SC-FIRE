"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { buscarCurso } from "./subtemas";
import { listarSubtemasDoCurso, salvarPlanoEnsino } from "./plano-ensino";
import { buscarCliente } from "./clientes";
import { formatarDataBR } from "@/lib/shared/date-format";
import { PERGUNTAS_PESQUISA_SATISFACAO } from "@/lib/ava/types";
import type { PlanoEnsinoWizardState } from "@/lib/plano-ensino/types";
import type { PresencaRegistrada, Student, Turma, TurmaComDetalhes } from "@/lib/turmas/types";
import type { PresenteTurma, PresentesTurmaData, RelatorioTurmaData, RelatorioTurmaEdicao } from "@/lib/turmas/relatorio-types";
import { aplicarEdicaoRelatorio } from "@/lib/turmas/relatorio-edicao";
import { clienteParaSnapshot } from "@/lib/clientes/snapshot";
import type { ClienteSnapshot } from "@/lib/clientes/types";

/** Lista turmas agendadas ou em andamento, com nome do curso e do cliente — pro seletor de "Turma Cadastrada". */
export async function listarTurmas() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("classes")
    .select("id,training_id,cliente_id,instrutor_nome,status,qr_code_token,scheduled_at,started_at,finished_at,training:trainings(name),cliente:clientes(nome,razao_social)")
    .in("status", ["agendada", "em_andamento"])
    .order("scheduled_at", { ascending: true });

  if (error) return { error: error.message, data: [] as TurmaComDetalhes[] };

  const rows = (data ?? []) as unknown as (Turma & { training: { name: string } | null; cliente: { nome: string; razao_social: string | null } | null })[];
  const turmas: TurmaComDetalhes[] = rows.map((r) => ({
    ...r,
    trainingName: r.training?.name ?? "",
    clienteNome: r.cliente ? r.cliente.razao_social || r.cliente.nome : null,
  }));

  return { data: turmas };
}

/** Lista turmas concluídas, mais recente primeiro — pra aba "Concluídas" onde o instrutor gera o Relatório da Turma. */
export async function listarTurmasConcluidas() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("classes")
    .select("id,training_id,cliente_id,instrutor_nome,status,qr_code_token,scheduled_at,started_at,finished_at,training:trainings(name),cliente:clientes(nome,razao_social)")
    .eq("status", "concluida")
    .order("finished_at", { ascending: false });

  if (error) return { error: error.message, data: [] as TurmaComDetalhes[] };

  const rows = (data ?? []) as unknown as (Turma & { training: { name: string } | null; cliente: { nome: string; razao_social: string | null } | null })[];
  const turmas: TurmaComDetalhes[] = rows.map((r) => ({
    ...r,
    trainingName: r.training?.name ?? "",
    clienteNome: r.cliente ? r.cliente.razao_social || r.cliente.nome : null,
  }));

  return { data: turmas };
}

export interface NovaTurmaInput {
  trainingId: string;
  clienteId: string;
  instrutorNome: string;
  scheduledAt: string;
}

/** Cria uma nova turma (public.classes), vinculando curso + cliente. */
export async function criarTurma(input: NovaTurmaInput) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("classes")
    .insert({
      training_id: input.trainingId,
      cliente_id: input.clienteId || null,
      instrutor_nome: input.instrutorNome || null,
      scheduled_at: input.scheduledAt || null,
      status: "agendada",
    })
    .select("id")
    .single();

  if (error) return { error: error.message };

  revalidatePath("/apresentacao");
  revalidatePath("/treinamentos/turmas");

  const planoEnsinoError = await gerarPlanoEnsinoDaTurma(input);
  if (!planoEnsinoError) revalidatePath("/plano-ensino");

  return { data, planoEnsinoError };
}

/**
 * Gera o Plano de Ensino desta turma a partir do template de ementa/objetivos/
 * metodologia/bibliografia já cadastrado no curso (ver migration
 * 012_trainings_template_ensino.sql) — não bloqueia a criação da turma se
 * falhar, só devolve o aviso separado pra UI mostrar.
 */
async function gerarPlanoEnsinoDaTurma(input: NovaTurmaInput): Promise<string | undefined> {
  const [cursoRes, conteudoRes] = await Promise.all([buscarCurso(input.trainingId), listarSubtemasDoCurso(input.trainingId)]);

  if ("error" in cursoRes) return `Turma criada, mas não consegui gerar o Plano de Ensino: ${cursoRes.error}`;
  const curso = cursoRes.data;

  let clienteNome: string | undefined;
  let cliente: ClienteSnapshot | undefined;
  if (input.clienteId) {
    const clienteRes = await buscarCliente(input.clienteId);
    if (!("error" in clienteRes) && clienteRes.data) {
      clienteNome = clienteRes.data.razao_social ?? clienteRes.data.nome;
      cliente = clienteParaSnapshot(clienteRes.data);
    }
  }
  const turmaPeriodo = [clienteNome, input.scheduledAt ? formatarDataBR(input.scheduledAt) : null].filter(Boolean).join(" - ");

  const state: PlanoEnsinoWizardState = {
    cliente_id: cliente ? input.clienteId : undefined,
    cliente,
    training_id: curso.id,
    training: { id: curso.id, name: curso.name, total_hours: curso.total_hours },
    turma_periodo: turmaPeriodo || undefined,
    instrutor_responsavel: input.instrutorNome || undefined,
    ementa: curso.ementa ?? undefined,
    objetivo_geral: curso.objetivo_geral ?? undefined,
    objetivos_especificos: curso.objetivos_especificos,
    metodologia: curso.metodologia ?? undefined,
    recursos_didaticos: curso.recursos_didaticos ?? undefined,
    criterios_avaliacao: curso.criterios_avaliacao ?? undefined,
    bibliografia_basica: curso.bibliografia_basica,
    bibliografia_complementar: curso.bibliografia_complementar,
    conteudo_programatico: conteudoRes.data,
    datas_dias: input.scheduledAt ? { 1: input.scheduledAt.slice(0, 10) } : undefined,
  };

  const result = await salvarPlanoEnsino(state);
  if ("error" in result) return `Turma criada, mas não consegui gerar o Plano de Ensino: ${result.error}`;
  return undefined;
}

/** Busca a turma + curso + aulas do curso, pro cockpit vinculado a turma. */
export async function buscarTurmaParaCockpit(classId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("classes")
    .select(
      "id,training_id,cliente_id,instrutor_nome,status,qr_code_token,scheduled_at,started_at,finished_at,training:trainings(id,name,description,total_hours),cliente:clientes(nome,razao_social)"
    )
    .eq("id", classId)
    .single();

  if (error) return { error: error.message };

  const row = data as unknown as Turma & {
    training: { id: string; name: string; description: string | null; total_hours: number } | null;
    cliente: { nome: string; razao_social: string | null } | null;
  };
  return {
    data: {
      turma: row as Turma,
      curso: row.training,
      clienteNome: row.cliente ? row.cliente.razao_social || row.cliente.nome : null,
    },
  };
}

/** Marca a turma como em andamento e grava o horário de início. */
export async function iniciarTurma(classId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("classes").update({ status: "em_andamento", started_at: new Date().toISOString() }).eq("id", classId);
  if (error) return { error: error.message };

  revalidatePath("/apresentacao");
  return { success: true };
}

/** Marca a turma como concluída e grava o horário de término. */
/**
 * Reabre uma turma concluída (volta para "em andamento"): libera de novo o
 * check-in por QR code. O relatório pode ser emitido de novo depois.
 */
export async function reabrirTurma(classId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("classes").update({ status: "em_andamento", finished_at: null }).eq("id", classId);
  if (error) return { error: error.message };

  revalidatePath("/apresentacao");
  revalidatePath("/treinamentos/turmas");
  return { success: true };
}

/**
 * Situação do aluno na turma, para o AVA: se a aula está aberta e se ele tem
 * presença registrada. Com a turma concluída, o conteúdo continua aberto a
 * todos, mas a prova e a pesquisa ficam só para quem teve presença.
 */
export async function situacaoAlunoNaTurma(classId: string, studentId: string) {
  const supabase = await createClient();
  const [turmaRes, presencaRes] = await Promise.all([
    supabase.from("classes").select("status").eq("id", classId).single(),
    supabase.from("attendances").select("id", { count: "exact", head: true }).eq("class_id", classId).eq("student_id", studentId),
  ]);
  const status = (turmaRes.data as { status: string } | null)?.status ?? "";
  return { aulaAberta: status === "em_andamento", concluida: status === "concluida", presente: (presencaRes.count ?? 0) > 0 };
}

/** Pode enviar prova/pesquisa: aula em andamento, ou turma concluída e aluno com presença registrada. */
export async function alunoPodeResponder(classId: string, studentId: string): Promise<string | null> {
  const { aulaAberta, concluida, presente } = await situacaoAlunoNaTurma(classId, studentId);
  if (aulaAberta) return null;
  if (concluida && presente) return null;
  if (concluida) return "A aula já foi encerrada. Só quem teve presença registrada pode responder.";
  return "Esta aula ainda não começou.";
}

export async function finalizarTurma(classId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("classes").update({ status: "concluida", finished_at: new Date().toISOString() }).eq("id", classId);
  if (error) return { error: error.message };

  revalidatePath("/apresentacao");
  revalidatePath("/treinamentos/turmas");
  return { success: true };
}

/**
 * Monta os dados agregados do Relatório da Turma — presença, resultado da
 * Avaliação (quiz) e da Pesquisa de Satisfação, já prontos pro gerador de PDF
 * desenhar os gráficos. Sob demanda (não é disparado automaticamente ao
 * finalizar a turma) porque aluno responde a pesquisa pelo próprio celular e
 * pode continuar enviando depois que o instrutor encerra a aula.
 */
export async function buscarRelatorioTurma(classId: string): Promise<{ data: RelatorioTurmaData } | { error: string }> {
  const res = await calcularRelatorioTurma(classId);
  if ("error" in res) return res;
  return { data: aplicarEdicaoRelatorio(res.data.base, res.data.edicao) };
}

/** Dados calculados + edição salva separados — pro formulário de edição mostrar o original e o editado. */
export async function buscarRelatorioTurmaParaEdicao(
  classId: string
): Promise<{ data: { base: RelatorioTurmaData; edicao: RelatorioTurmaEdicao | null } } | { error: string }> {
  return calcularRelatorioTurma(classId);
}

/** Salva a edição manual do relatório (null = descarta a edição e volta aos dados calculados). */
export async function salvarEdicaoRelatorioTurma(classId: string, edicao: RelatorioTurmaEdicao | null) {
  const vazio = !edicao || Object.keys(edicao).length === 0;
  const supabase = await createClient();
  const { error } = await supabase
    .from("classes")
    .update({ relatorio_edicao: vazio ? null : edicao })
    .eq("id", classId);
  if (error) return { error: error.message };

  revalidatePath("/treinamentos/turmas");
  return { success: true };
}

async function calcularRelatorioTurma(
  classId: string
): Promise<{ data: { base: RelatorioTurmaData; edicao: RelatorioTurmaEdicao | null } } | { error: string }> {
  const supabase = await createClient();

  const colunasTurma = "instrutor_nome,scheduled_at,finished_at,training:trainings(name,total_hours),cliente:clientes(nome,razao_social)";
  const buscarTurma = async () => {
    const comEdicao = await supabase.from("classes").select(`${colunasTurma},relatorio_edicao`).eq("id", classId).single();
    // Banco ainda sem a migration 033 (coluna relatorio_edicao): gera o relatório só com os dados calculados.
    if (comEdicao.error && /relatorio_edicao/.test(comEdicao.error.message)) {
      return supabase.from("classes").select(colunasTurma).eq("id", classId).single();
    }
    return comEdicao;
  };

  const [turmaRes, presencasRes, avaliacaoRes, satisfacaoRes] = await Promise.all([
    buscarTurma(),
    supabase.from("attendances").select("student_id").eq("class_id", classId),
    supabase.from("avaliacao_respostas").select("student_id,fase,acertos,total").eq("class_id", classId),
    supabase.from("pesquisas_satisfacao").select("student_id,notas,comentario").eq("class_id", classId),
  ]);

  if (turmaRes.error) return { error: turmaRes.error.message };

  const turmaRow = turmaRes.data as unknown as {
    instrutor_nome: string | null;
    scheduled_at: string | null;
    finished_at: string | null;
    relatorio_edicao?: RelatorioTurmaEdicao | null;
    training: { name: string; total_hours: number } | null;
    cliente: { nome: string; razao_social: string | null } | null;
  };

  const setAlunosPresentes = new Set<string>();
  ((presencasRes.data ?? []) as { student_id: string }[]).forEach((r) => { if (r.student_id) setAlunosPresentes.add(r.student_id); });
  ((avaliacaoRes.data ?? []) as { student_id: string }[]).forEach((r) => { if (r.student_id) setAlunosPresentes.add(r.student_id); });
  ((satisfacaoRes.data ?? []) as { student_id: string }[]).forEach((r) => { if (r.student_id) setAlunosPresentes.add(r.student_id); });
  const totalPresentes = setAlunosPresentes.size;

  const avaliacaoRows = (avaliacaoRes.data ?? []) as { fase?: string; acertos: number; total: number }[];
  const incendioRows = avaliacaoRows.filter((r) => (r.fase || "incendio") === "incendio" && r.total > 0);
  const socorrosRows = avaliacaoRows.filter((r) => r.fase === "primeiros_socorros" && r.total > 0);

  const pctIncendio = incendioRows.map((r) => (r.acertos / r.total) * 100);
  const mediaIncendio = pctIncendio.length > 0 ? pctIncendio.reduce((a, b) => a + b, 0) / pctIncendio.length : 0;

  const pctSocorros = socorrosRows.map((r) => (r.acertos / r.total) * 100);
  const mediaSocorros = pctSocorros.length > 0 ? pctSocorros.reduce((a, b) => a + b, 0) / pctSocorros.length : 0;

  const todosPct = avaliacaoRows.filter((r) => r.total > 0).map((r) => (r.acertos / r.total) * 100);
  const mediaGeralPercent = todosPct.length > 0 ? todosPct.reduce((a, b) => a + b, 0) / todosPct.length : 0;

  const satisfacaoRows = (satisfacaoRes.data ?? []) as { notas: number[]; comentario: string | null }[];
  const perguntas = PERGUNTAS_PESQUISA_SATISFACAO.map((pergunta, i) => {
    const notas = satisfacaoRows.map((r) => r.notas?.[i]).filter((n): n is number => typeof n === "number");
    const distribuicao: [number, number, number, number, number] = [0, 0, 0, 0, 0];
    notas.forEach((n) => {
      if (n >= 1 && n <= 5) distribuicao[Math.round(n) - 1]++;
    });
    const media = notas.length > 0 ? notas.reduce((a, b) => a + b, 0) / notas.length : 0;
    return { pergunta, media, distribuicao };
  });

  const todasNotas = perguntas.flatMap((p) => p.distribuicao.flatMap((qtd, idx) => Array(qtd).fill(idx + 1)));
  const mediaGeral = todasNotas.length > 0 ? todasNotas.reduce((a: number, b: number) => a + b, 0) / todasNotas.length : 0;
  const comentarios = satisfacaoRows.map((r) => r.comentario?.trim()).filter((c): c is string => !!c);

  const data: RelatorioTurmaData = {
    classId,
    identificacao: {
      trainingName: turmaRow.training?.name ?? "",
      totalHours: turmaRow.training?.total_hours ?? null,
      clienteNome: turmaRow.cliente ? turmaRow.cliente.razao_social || turmaRow.cliente.nome : null,
      instrutorNome: turmaRow.instrutor_nome,
      scheduledAt: turmaRow.scheduled_at,
      finishedAt: turmaRow.finished_at,
    },
    avaliacao: {
      totalPresentes,
      incendio: { totalRespostas: incendioRows.length, mediaAcertosPercent: mediaIncendio },
      socorros: { totalRespostas: socorrosRows.length, mediaAcertosPercent: mediaSocorros },
      mediaGeralPercent,
    },
    satisfacao: { totalRespostas: satisfacaoRows.length, totalPresentes, mediaGeral, perguntas, comentarios },
  };

  return { data: { base: data, edicao: turmaRow.relatorio_edicao ?? null } };
}

/** Lista as presenças já registradas na turma — usado pro contador ao vivo no cockpit. */
export async function listarPresencas(classId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("attendances")
    .select("id,checked_in_at,student:students(full_name,cpf)")
    .eq("class_id", classId)
    .order("checked_in_at", { ascending: false });

  if (error) return { error: error.message, data: [] as PresencaRegistrada[] };
  return { data: (data ?? []) as unknown as PresencaRegistrada[] };
}

export interface AlunoMalaDireta {
  nome: string;
  cpf: string;
  email: string | null;
  telefone: string | null;
}

/**
 * Alunos presentes na turma (um por aluno, mesmo que tenha feito check-in mais
 * de uma vez), em ordem alfabética — base da planilha de mala direta dos certificados.
 */
export async function listarAlunosMalaDireta(classId: string): Promise<{ data: AlunoMalaDireta[]; turma: string } | { error: string }> {
  const supabase = await createClient();
  const [presencasRes, turmaRes] = await Promise.all([
    supabase.from("attendances").select("student:students(id,full_name,cpf,email,phone)").eq("class_id", classId),
    supabase.from("classes").select("scheduled_at,finished_at,training:trainings(name)").eq("id", classId).single(),
  ]);

  if (presencasRes.error) return { error: presencasRes.error.message };

  type Linha = { student: { id: string; full_name: string; cpf: string; email: string | null; phone: string | null } | null };
  const porAluno = new Map<string, AlunoMalaDireta>();
  for (const row of (presencasRes.data ?? []) as unknown as Linha[]) {
    const s = row.student;
    if (!s || porAluno.has(s.id)) continue;
    porAluno.set(s.id, { nome: s.full_name?.trim() ?? "", cpf: s.cpf ?? "", email: s.email?.trim() || null, telefone: s.phone?.trim() || null });
  }
  const data = [...porAluno.values()].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR", { sensitivity: "base" }));

  const t = turmaRes.data as unknown as { scheduled_at: string | null; finished_at: string | null; training: { name: string } | null } | null;
  const dataTurma = t?.scheduled_at || t?.finished_at;
  const turma = [t?.training?.name, dataTurma ? formatarDataBR(dataTurma) : null].filter(Boolean).join(" - ");

  return { data, turma };
}

/**
 * Presentes da turma com todos os dados colhidos no check-in — base da Lista de
 * Presença (nome + CPF) e da planilha de check-in. Um aluno que escaneou o QR
 * mais de uma vez aparece uma vez só, com o primeiro check-in.
 */
export async function buscarPresentesTurma(classId: string): Promise<{ data: PresentesTurmaData } | { error: string }> {
  const supabase = await createClient();
  const [turmaRes, presencasRes] = await Promise.all([
    supabase
      .from("classes")
      .select("instrutor_nome,scheduled_at,finished_at,training:trainings(name,total_hours),cliente:clientes(nome,razao_social)")
      .eq("id", classId)
      .single(),
    supabase
      .from("attendances")
      .select("student_id,source,checked_in_at,latitude,longitude,student:students(full_name,cpf,email,phone)")
      .eq("class_id", classId)
      .order("checked_in_at", { ascending: true }),
  ]);
  if (turmaRes.error) return { error: turmaRes.error.message };
  if (presencasRes.error) return { error: presencasRes.error.message };

  const t = turmaRes.data as unknown as {
    instrutor_nome: string | null;
    scheduled_at: string | null;
    finished_at: string | null;
    training: { name: string; total_hours: number | null } | null;
    cliente: { nome: string; razao_social: string | null } | null;
  };
  const linhas = (presencasRes.data ?? []) as unknown as {
    student_id: string;
    source: string | null;
    checked_in_at: string;
    latitude: number | null;
    longitude: number | null;
    student: { full_name: string; cpf: string; email: string | null; phone: string | null } | null;
  }[];

  const vistos = new Set<string>();
  const alunos: PresenteTurma[] = [];
  for (const l of linhas) {
    if (vistos.has(l.student_id)) continue;
    vistos.add(l.student_id);
    alunos.push({
      nome: l.student?.full_name ?? "(aluno removido)",
      cpf: l.student?.cpf ?? "",
      email: l.student?.email ?? null,
      telefone: l.student?.phone ?? null,
      checkInEm: l.checked_in_at,
      origem: l.source,
      latitude: l.latitude != null ? Number(l.latitude) : null,
      longitude: l.longitude != null ? Number(l.longitude) : null,
    });
  }
  alunos.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));

  return {
    data: {
      turma: {
        trainingName: t.training?.name ?? "",
        totalHours: t.training?.total_hours ?? null,
        clienteNome: t.cliente?.razao_social || t.cliente?.nome || null,
        instrutorNome: t.instrutor_nome,
        data: t.scheduled_at || t.finished_at,
      },
      alunos,
    },
  };
}

// ── Fluxo público de check-in do aluno (sem autenticação no Hub) ──

/** Busca a turma pelo token do QR — usado pela página pública de check-in. */
export async function buscarTurmaPorToken(token: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("classes")
    .select("id,status,scheduled_at,training:trainings(name,total_hours),cliente:clientes(nome,razao_social)")
    .eq("qr_code_token", token)
    .single();

  if (error) return { error: "Turma não encontrada. Verifique o QR Code com o instrutor." };
  return { data };
}

function limparCpf(cpf: string): string {
  return cpf.replace(/\D/g, "");
}

/** Busca um aluno pelo CPF (usado pra saber se precisa de auto-cadastro no check-in). */
export async function buscarAlunoPorCpf(cpf: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("students").select("id,cpf,full_name,email,phone,cliente_id").eq("cpf", limparCpf(cpf)).maybeSingle();
  return { data: data as Student | null };
}

export interface AutoCadastroAlunoInput {
  cpf: string;
  fullName: string;
  email: string;
  phone: string;
  clienteId: string | null;
}

/** Cria o aluno no check-in quando o CPF ainda não está cadastrado. */
export async function autoCadastrarAluno(input: AutoCadastroAlunoInput) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("students")
    .insert({
      cpf: limparCpf(input.cpf),
      full_name: input.fullName.trim(),
      email: input.email.trim() || null,
      phone: input.phone.trim() || null,
      cliente_id: input.clienteId,
    })
    .select("id,cpf,full_name,email,phone,cliente_id")
    .single();

  if (error) return { error: error.message };
  return { data: data as Student };
}

export interface RegistrarPresencaInput {
  classId: string;
  studentId: string;
  latitude: number | null;
  longitude: number | null;
}

/** Registra a presença do aluno na turma — tolera check-in duplicado (aluno escaneou de novo). */
export async function registrarPresenca(input: RegistrarPresencaInput) {
  const supabase = await createClient();
  // Presença só enquanto a aula está em andamento — depois de encerrada, o
  // aluno ainda acessa o conteúdo pelo AVA, mas não ganha presença.
  const { data: turma } = await supabase.from("classes").select("status").eq("id", input.classId).single();
  if ((turma as { status: string } | null)?.status !== "em_andamento") {
    return { error: "A aula já foi encerrada; a presença não pode mais ser registrada." };
  }

  const { error } = await supabase.from("attendances").insert({
    class_id: input.classId,
    student_id: input.studentId,
    source: "qr_code",
    latitude: input.latitude,
    longitude: input.longitude,
  });

  if (error) {
    if (error.code === "23505") return { success: true, jaRegistrado: true };
    return { error: error.message };
  }

  return { success: true, jaRegistrado: false };
}

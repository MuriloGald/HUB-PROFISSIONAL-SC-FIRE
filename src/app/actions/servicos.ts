"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile, requireRole } from "@/lib/auth/roles";
import type {
  Designacao,
  DesignacaoInput,
  InstrutorLogin,
  OcupacaoDia,
  Servico,
  ServicoInput,
  StatusServico,
} from "@/lib/servicos/types";
import { hojeISO } from "@/lib/servicos/helpers";

const PAPEIS_SERVICOS = ["diretor", "administrador"] as const;

function revalidar() {
  revalidatePath("/servicos", "layout");
  revalidatePath("/agenda");
}

// ============================================================
// Meus Serviços (privado do dono — a RLS garante owner_id = auth.uid())
// ============================================================

export async function listarServicos() {
  const guard = await requireRole([...PAPEIS_SERVICOS]);
  if (guard.error) return { error: guard.error, data: [] as Servico[] };

  const supabase = await createClient();
  const { data, error } = await supabase.from("servicos").select("*").order("created_at", { ascending: false });
  if (error) return { error: error.message, data: [] as Servico[] };
  return { data: (data ?? []) as Servico[] };
}

export async function buscarServico(id: string) {
  const guard = await requireRole([...PAPEIS_SERVICOS]);
  if (guard.error) return { error: guard.error };

  const supabase = await createClient();
  const { data, error } = await supabase.from("servicos").select("*").eq("id", id).single();
  if (error) return { error: error.message };
  return { data: data as Servico };
}

function validar(input: ServicoInput): string | null {
  if (!input.empresa?.trim()) return "Informe o cliente.";
  if (!input.modalidade) return "Escolha a modalidade.";
  const dias = (input.dias ?? []).filter((d) => d.data);
  if (!dias.length) return "Informe ao menos um dia do serviço.";
  if (new Set(dias.map((d) => d.data)).size !== dias.length) return "Há datas repetidas nos dias do serviço.";
  if (input.status === "Faturado" && !input.nf?.trim()) return "Informe o número da NF para marcar como faturado.";
  return null;
}

function toRow(input: ServicoInput) {
  const dias = (input.dias ?? [])
    .filter((d) => d.data)
    .map((d) => ({ data: d.data, horas: d.horas === null || d.horas === undefined || Number.isNaN(Number(d.horas)) ? null : Number(d.horas) }))
    .sort((a, b) => a.data.localeCompare(b.data));
  const concluido =
    input.status === "Concluído aguardando Faturamento" || input.status === "Faturado" || input.status === "Pago"
      ? input.concluido_em || hojeISO()
      : null;
  return {
    tipo: input.tipo,
    modalidade: input.modalidade,
    contratante: input.contratante?.trim() || "SCFIRE",
    empresa: input.empresa.trim(),
    cidade: input.cidade?.trim() || null,
    dias,
    valor_hora: input.tipo === "Treinamento" ? input.valor_hora : null,
    valor: Number(input.valor) || 0,
    parceiro: input.parceiro?.trim() || null,
    outro_instrutor: input.outro_instrutor?.trim() || null,
    participantes: input.participantes ?? null,
    status: input.status,
    nf: input.nf?.trim() || null,
    emissao: input.emissao || null,
    pagamento: input.pagamento || null,
    prazo: input.tipo === "Vistoria" ? input.prazo || null : null,
    concluido_em: concluido,
    obs: input.obs?.trim() || null,
  };
}

/** Cria ou atualiza. Um lançamento novo nunca reaproveita o id de outro: só há update quando input.id vem preenchido. */
export async function salvarServico(input: ServicoInput) {
  const guard = await requireRole([...PAPEIS_SERVICOS]);
  if (guard.error) return { error: guard.error };
  const erro = validar(input);
  if (erro) return { error: erro };

  const supabase = await createClient();
  const row = toRow(input);

  const { data, error } = input.id
    ? await supabase.from("servicos").update(row).eq("id", input.id).select().single()
    : await supabase.from("servicos").insert(row).select().single();

  if (error) return { error: error.message };
  revalidar();
  return { data: data as Servico };
}

export async function mudarStatusServico(id: string, status: StatusServico, extras?: { nf?: string; emissao?: string; pagamento?: string }) {
  const guard = await requireRole([...PAPEIS_SERVICOS]);
  if (guard.error) return { error: guard.error };

  const atual = await buscarServico(id);
  if (!atual.data) return { error: atual.error ?? "Serviço não encontrado." };

  const patch: Record<string, unknown> = { status };
  if (status === "Concluído aguardando Faturamento" && !atual.data.concluido_em) patch.concluido_em = hojeISO();
  if (status === "Faturado") {
    const nf = extras?.nf?.trim() || atual.data.nf;
    if (!nf) return { error: "Informe o número da NF." };
    patch.nf = nf;
    patch.emissao = extras?.emissao || atual.data.emissao || hojeISO();
  }
  if (status === "Pago") patch.pagamento = extras?.pagamento || atual.data.pagamento || hojeISO();

  const supabase = await createClient();
  const { data, error } = await supabase.from("servicos").update(patch).eq("id", id).select().single();
  if (error) return { error: error.message };
  revalidar();
  return { data: data as Servico };
}

export async function excluirServico(id: string) {
  const guard = await requireRole([...PAPEIS_SERVICOS]);
  if (guard.error) return { error: guard.error };

  const supabase = await createClient();
  const { error } = await supabase.from("servicos").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidar();
  return { success: true };
}

// ============================================================
// Agenda — "ocupado" sem detalhes
// ============================================================

/** Ocupação do período. Diretor recebe a de todos os logins; os demais, só a própria. */
export async function listarOcupacao(inicio: string, fim: string) {
  const profile = await getCurrentProfile();
  if (!profile) return { error: "Não autenticado.", data: [] as OcupacaoDia[] };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("agenda_ocupacao")
    .select("user_id, data, origem")
    .gte("data", inicio)
    .lte("data", fim);
  if (error) return { error: error.message, data: [] as OcupacaoDia[] };
  return { data: (data ?? []) as OcupacaoDia[] };
}

/** Logins que o diretor pode escalar (todos os perfis). */
export async function listarInstrutores() {
  const guard = await requireRole(["diretor"]);
  if (guard.error) return { error: guard.error, data: [] as InstrutorLogin[] };

  const supabase = await createClient();
  const { data, error } = await supabase.from("profiles").select("id, email, full_name").order("full_name", { ascending: true });
  if (error) return { error: error.message, data: [] as InstrutorLogin[] };
  return {
    data: (data ?? []).map((p) => ({ id: p.id as string, nome: (p.full_name as string | null) || (p.email as string) })),
  };
}

/** Bloqueio manual: marca ou desmarca "ocupado" num dia do próprio login. */
export async function alternarBloqueio(data: string) {
  const profile = await getCurrentProfile();
  if (!profile) return { error: "Não autenticado." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return { error: "Data inválida." };

  const supabase = await createClient();
  const { data: existente } = await supabase
    .from("agenda_ocupacao")
    .select("id")
    .eq("user_id", profile.id)
    .eq("data", data)
    .eq("origem", "bloqueio")
    .maybeSingle();

  if (existente) {
    const { error } = await supabase.from("agenda_ocupacao").delete().eq("id", existente.id);
    if (error) return { error: error.message };
    revalidar();
    return { bloqueado: false };
  }
  const { error } = await supabase.from("agenda_ocupacao").insert({ user_id: profile.id, data, origem: "bloqueio" });
  if (error) return { error: error.message };
  revalidar();
  return { bloqueado: true };
}

// ============================================================
// Designações — o coordenador lança treinamento para um instrutor
// ============================================================

export async function listarDesignacoes() {
  const guard = await requireRole(["diretor"]);
  if (guard.error) return { error: guard.error, data: [] as Designacao[] };

  const supabase = await createClient();
  const { data, error } = await supabase.from("designacoes").select("*").order("created_at", { ascending: false });
  if (error) return { error: error.message, data: [] as Designacao[] };
  return { data: (data ?? []) as Designacao[] };
}

export async function criarDesignacao(input: DesignacaoInput) {
  const guard = await requireRole(["diretor"]);
  if (guard.error) return { error: guard.error };

  const dias = [...new Set(input.dias.filter(Boolean))].sort();
  if (!input.empresa.trim()) return { error: "Informe o cliente." };
  if (!dias.length) return { error: "Informe ao menos um dia." };
  if (!input.instrutor_id && !input.instrutor_nome?.trim()) return { error: "Escolha um instrutor ou digite o nome." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("designacoes")
    .insert({
      instrutor_id: input.instrutor_id || null,
      instrutor_nome: input.instrutor_id ? null : input.instrutor_nome?.trim() || null,
      empresa: input.empresa.trim(),
      cidade: input.cidade?.trim() || null,
      modalidade: input.modalidade,
      horas: input.horas,
      dias,
      obs: input.obs?.trim() || null,
    })
    .select()
    .single();
  if (error) return { error: error.message };
  revalidar();
  return { data: data as Designacao };
}

export async function excluirDesignacao(id: string) {
  const guard = await requireRole(["diretor"]);
  if (guard.error) return { error: guard.error };

  const supabase = await createClient();
  const { error } = await supabase.from("designacoes").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidar();
  return { success: true };
}

/** Designações do próprio login (a RLS já filtra por instrutor_id = auth.uid(); aqui o diretor vê as suas também). */
export async function minhasDesignacoes() {
  const profile = await getCurrentProfile();
  if (!profile) return { error: "Não autenticado.", data: [] as Designacao[] };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("designacoes")
    .select("*")
    .eq("instrutor_id", profile.id)
    .order("created_at", { ascending: false });
  if (error) return { error: error.message, data: [] as Designacao[] };
  return { data: (data ?? []) as Designacao[] };
}

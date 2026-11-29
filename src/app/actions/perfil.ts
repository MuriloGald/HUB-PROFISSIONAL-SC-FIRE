"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type PerfilState = { ok?: string; error?: string } | null;

/** Atualiza o nome do próprio usuário (função atualizar_meu_nome, migração 035). */
export async function atualizarMeuNome(_prev: PerfilState, formData: FormData): Promise<PerfilState> {
  const nome = String(formData.get("full_name") ?? "")
    .replace(/\s+/g, " ")
    .trim();
  if (nome.length < 3) return { error: "Informe seu nome completo." };
  if (nome.length > 120) return { error: "Nome muito longo." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("atualizar_meu_nome", { novo_nome: nome });
  if (error) return { error: error.message || "Não foi possível salvar o nome." };

  // O nome aparece no menu, no cabeçalho e na saudação da página inicial.
  revalidatePath("/", "layout");
  return { ok: "Nome salvo." };
}

/** Troca a senha do usuário logado. */
export async function trocarMinhaSenha(_prev: PerfilState, formData: FormData): Promise<PerfilState> {
  const senha = String(formData.get("password") ?? "");
  const confirmacao = String(formData.get("password_confirm") ?? "");
  if (senha.length < 8) return { error: "A senha precisa ter pelo menos 8 caracteres." };
  if (senha !== confirmacao) return { error: "As senhas não conferem." };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: senha });
  if (error) {
    const msg: Record<string, string> = {
      "New password should be different from the old password.": "A nova senha precisa ser diferente da atual.",
    };
    return { error: msg[error.message] ?? `Não foi possível trocar a senha: ${error.message}` };
  }
  return { ok: "Senha alterada." };
}

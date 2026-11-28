import { createClient } from "@/lib/supabase/server";
import { LoginForm } from "@/components/features/login-form";
import { HubLanding } from "@/components/features/hub-landing";
import { getCurrentProfile } from "@/lib/auth/roles";

export default async function RootPage() {
  // getCurrentProfile já cobre "sem usuário" e "sem perfil" (defesa extra,
  // igual ao (dashboard)/layout.tsx). Professor nunca chega aqui — o
  // middleware já redireciona pra /treinador antes de renderizar.
  const profile = await getCurrentProfile();

  if (!profile) {
    return <LoginForm />;
  }

  const supabase = await createClient();

  const [turmasRes, ativasRes, alunosRes, clientesRes] = await Promise.all([
    supabase.from("classes").select("*", { count: "exact", head: true }),
    supabase.from("classes").select("*", { count: "exact", head: true }).in("status", ["agendada", "em_andamento"]),
    supabase.from("students").select("*", { count: "exact", head: true }),
    supabase.from("clientes").select("*", { count: "exact", head: true }),
  ]);

  const stats = {
    turmas: turmasRes.count || 0,
    turmasAtivas: ativasRes.count || 0,
    alunos: alunosRes.count || 0,
    clientes: clientesRes.count || 0,
  };

  return <HubLanding stats={stats} profile={profile} />;
}

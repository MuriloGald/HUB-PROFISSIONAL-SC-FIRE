import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth/roles";
import { MeuPerfilForm } from "@/components/features/perfil/meu-perfil-form";

export default async function MeuPerfilPage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/");

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground font-display">Meu perfil</h1>
        <p className="text-sm text-muted-foreground mt-1">Seu nome aparece na saudação da página inicial e no topo do painel.</p>
      </div>
      <MeuPerfilForm email={profile.email} fullName={profile.full_name ?? ""} role={profile.role} />
    </div>
  );
}

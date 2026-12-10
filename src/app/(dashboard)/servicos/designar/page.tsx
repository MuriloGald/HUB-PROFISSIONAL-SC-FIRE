import { redirect } from "next/navigation";
import { listarDesignacoes, listarInstrutores } from "@/app/actions/servicos";
import { getCurrentProfile } from "@/lib/auth/roles";
import { DesignarForm } from "@/components/features/servicos/designar-form";

export default async function DesignarPage() {
  const profile = await getCurrentProfile();
  if (!profile || profile.role !== "diretor") redirect("/servicos");

  const [{ data: instrutores }, { data: designacoes }] = await Promise.all([listarInstrutores(), listarDesignacoes()]);

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground font-display">Lançar para instrutor</h1>
        <p className="text-sm text-muted-foreground mt-1">
          O treinamento entra na agenda do instrutor escolhido. Para quem ainda não tem login, digite só o nome.
        </p>
      </div>
      <DesignarForm instrutores={instrutores.filter((i) => i.id !== profile.id)} designacoes={designacoes} />
    </div>
  );
}

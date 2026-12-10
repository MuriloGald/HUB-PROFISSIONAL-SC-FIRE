import Link from "next/link";
import { ArrowLeft, UserPlus } from "lucide-react";
import { listarDesignacoes, listarInstrutores, listarServicos } from "@/app/actions/servicos";
import { getCurrentProfile } from "@/lib/auth/roles";
import { AgendaMes } from "@/components/features/servicos/agenda-mes";

export default async function CalendarioServicosPage() {
  const profile = await getCurrentProfile();
  if (!profile) return null;
  const diretor = profile.role === "diretor";

  const [{ data: servicos }, { data: designacoes }, { data: instrutores }] = await Promise.all([
    listarServicos(),
    diretor ? listarDesignacoes() : Promise.resolve({ data: [] }),
    diretor ? listarInstrutores() : Promise.resolve({ data: [] }),
  ]);
  const nomes = Object.fromEntries(instrutores.map((i) => [i.id, i.nome]));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <Link href="/servicos" className="text-xs font-semibold text-muted-foreground hover:text-foreground flex items-center gap-1 mb-1">
            <ArrowLeft className="w-3.5 h-3.5" /> Meus Serviços
          </Link>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground font-display">Calendário</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Seus serviços em vermelho{diretor ? "; os treinamentos que você lançou para instrutores em azul; os demais logins aparecem só como \"ocupado\". Abaixo do calendário você fecha a agenda para compromissos pessoais e vistorias." : "."}
          </p>
        </div>
        {diretor && (
          <Link
            href="/servicos/designar"
            className="px-4 py-2 bg-gradient-to-r from-red-600 to-orange-500 text-white text-xs font-semibold rounded-full shadow-lg shadow-orange-500/20 flex items-center gap-2"
          >
            <UserPlus className="w-4 h-4" /> Lançar para instrutor
          </Link>
        )}
      </div>
      <AgendaMes modo="gestor" euId={profile.id} servicos={servicos} designacoes={designacoes} nomes={nomes} />
    </div>
  );
}

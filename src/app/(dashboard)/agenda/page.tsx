import { minhasDesignacoes } from "@/app/actions/servicos";
import { getCurrentProfile } from "@/lib/auth/roles";
import { AgendaMes } from "@/components/features/servicos/agenda-mes";
import { formatDateBR } from "@/lib/shared/formatters";
import { hojeISO } from "@/lib/servicos/helpers";

export default async function AgendaPage() {
  const profile = await getCurrentProfile();
  if (!profile) return null;
  const { data: designacoes } = await minhasDesignacoes();
  const hoje = hojeISO();
  const proximas = designacoes
    .flatMap((g) => g.dias.filter((d) => d >= hoje).map((d) => ({ g, d })))
    .sort((a, b) => a.d.localeCompare(b.d))
    .slice(0, 8);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground font-display">Minha agenda</h1>
        <p className="text-sm text-muted-foreground mt-1">Treinamentos lançados para você e os dias em que você fechou a agenda (compromisso pessoal, vistoria SAVE ou de conformidade).</p>
      </div>

      {proximas.length > 0 && (
        <div className="rounded-2xl bg-card border border-border p-4 space-y-2">
          <h2 className="text-sm font-bold text-foreground">Próximos treinamentos</h2>
          {proximas.map(({ g, d }) => (
            <div key={g.id + d} className="flex items-start gap-3 text-sm">
              <span className="font-bold text-red-600 tabular-nums w-12">{formatDateBR(d).slice(0, 5)}</span>
              <span className="text-foreground">
                <strong>{g.empresa}</strong> · {g.modalidade}
                {g.horas ? ` · ${g.horas}h` : ""}
                {g.cidade ? ` · ${g.cidade}` : ""}
                {g.obs ? <span className="block text-xs text-muted-foreground">{g.obs}</span> : null}
              </span>
            </div>
          ))}
        </div>
      )}

      <AgendaMes modo="instrutor" euId={profile.id} designacoes={designacoes} />
    </div>
  );
}

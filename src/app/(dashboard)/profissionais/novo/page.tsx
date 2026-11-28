import { ProfissionalForm } from "@/components/features/profissionais/profissional-form";

export default async function NovoProfissionalPage({
  searchParams,
}: {
  searchParams: Promise<{ redirectTo?: string }>;
}) {
  const { redirectTo } = await searchParams;

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground font-display">Cadastrar Profissional</h1>
        <p className="text-sm text-muted-foreground mt-1">Preencha os dados do Responsável Técnico ou instrutor (CREA/CFT).</p>
      </div>
      <ProfissionalForm redirectTo={redirectTo} />
    </div>
  );
}

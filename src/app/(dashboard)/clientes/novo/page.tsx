import { ClienteForm } from "@/components/features/clientes/cliente-form";

export default async function NovoClientePage({
  searchParams,
}: {
  searchParams: Promise<{ redirectTo?: string }>;
}) {
  const { redirectTo } = await searchParams;

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground font-display">Cadastrar Cliente</h1>
        <p className="text-sm text-muted-foreground mt-1">Preencha os dados da empresa ou do responsável legal. O cliente fica disponível nas turmas e no plano de ensino.</p>
      </div>
      <ClienteForm redirectTo={redirectTo} />
    </div>
  );
}

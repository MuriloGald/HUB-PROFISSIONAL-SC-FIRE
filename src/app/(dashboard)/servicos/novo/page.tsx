import { listarProfissionais } from "@/app/actions/profissionais";
import { ServicoForm } from "@/components/features/servicos/servico-form";

export default async function NovoServicoPage() {
  const { data: profissionais } = await listarProfissionais();
  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground font-display">Novo serviço</h1>
        <p className="text-sm text-muted-foreground mt-1">Cada lançamento novo é um serviço separado.</p>
      </div>
      <ServicoForm parceiros={profissionais.map((p) => p.nome)} />
    </div>
  );
}

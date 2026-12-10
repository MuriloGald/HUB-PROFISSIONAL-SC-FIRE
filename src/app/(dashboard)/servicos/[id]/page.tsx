import { notFound } from "next/navigation";
import { buscarServico } from "@/app/actions/servicos";
import { listarProfissionais } from "@/app/actions/profissionais";
import { ServicoForm } from "@/components/features/servicos/servico-form";

export default async function EditarServicoPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ faturar?: string }>;
}) {
  const { id } = await params;
  const { faturar } = await searchParams;
  const { data: servico } = await buscarServico(id);
  if (!servico) notFound();
  const { data: profissionais } = await listarProfissionais();

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground font-display">{servico.empresa}</h1>
        <p className="text-sm text-muted-foreground mt-1">Editar serviço. Alterações aqui não criam outro lançamento.</p>
      </div>
      <ServicoForm servico={servico} focoFaturar={faturar === "1"} parceiros={profissionais.map((p) => p.nome)} />
    </div>
  );
}

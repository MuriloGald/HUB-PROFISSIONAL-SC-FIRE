import { listarServicos } from "@/app/actions/servicos";
import { ServicosPainel } from "@/components/features/servicos/servicos-painel";

export default async function ServicosPage() {
  const { data } = await listarServicos();
  return <ServicosPainel servicos={data} />;
}

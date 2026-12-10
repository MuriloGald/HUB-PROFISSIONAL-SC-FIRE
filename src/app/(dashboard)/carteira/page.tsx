import { listarServicos } from "@/app/actions/servicos";
import { CarteiraPainel } from "@/components/features/servicos/carteira-painel";

export default async function CarteiraPage() {
  const { data, error } = await listarServicos();
  if (error) return <p className="text-sm text-red-600 dark:text-red-400">{error}</p>;
  return <CarteiraPainel servicos={data} />;
}

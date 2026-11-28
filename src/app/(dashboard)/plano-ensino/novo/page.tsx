import { listarTrainings, buscarPlanoEnsino } from "@/app/actions/plano-ensino";
import { listarClientes } from "@/app/actions/clientes";
import { PlanoEnsinoWizard } from "@/components/features/plano-ensino/wizard/plano-ensino-wizard";
import type { PlanoEnsinoWizardState } from "@/lib/plano-ensino/types";

export default async function NovoPlanoEnsinoPage({
  searchParams,
}: {
  searchParams: Promise<{ editarId?: string; clienteId?: string }>;
}) {
  const { editarId, clienteId } = await searchParams;
  const [{ data: trainings }, { data: clientes }] = await Promise.all([listarTrainings(), listarClientes()]);

  let initialState: PlanoEnsinoWizardState | undefined;
  if (editarId) {
    const { data: laudo } = await buscarPlanoEnsino(editarId);
    if (laudo) {
      initialState = { ...(laudo.dados as PlanoEnsinoWizardState), laudoId: laudo.id, step: 6 };
    }
  }

  return (
    <PlanoEnsinoWizard
      trainings={trainings}
      clientes={clientes ?? []}
      clienteIdNovo={clienteId}
      initialState={initialState}
    />
  );
}

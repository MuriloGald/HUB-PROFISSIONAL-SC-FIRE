import type { ClienteSnapshot } from "@/lib/clientes/types";

/**
 * Snapshot do curso (public.trainings) embutido no plano de ensino no momento
 * da geracao — preserva os dados exibidos no PDF mesmo que o cadastro do curso
 * mude depois. Mesma logica do ClienteSnapshot (lib/clientes/types.ts).
 */
export interface TrainingSnapshot {
  id: string;
  name: string;
  total_hours: number;
}

/** Uma linha do conteudo programatico — pre-carregada de training_subthemes, editavel no wizard. */
export interface SubtemaPlano {
  subtheme_id: string;
  nome: string;
  horas: number;
  sort_order: number;
  /** Dia do curso a que este topico pertence (1-based) — usado pra dividir o conteudo em dias. */
  dia?: number;
}

/** Estado completo do wizard de Plano de Ensino — tambem e o que fica salvo em laudos.dados */
export interface PlanoEnsinoWizardState {
  step?: number;
  laudoId?: string;
  codigo?: string;

  /** Cliente contratante (base unica de clientes) — dados congelados no momento da geracao. */
  cliente_id?: string;
  cliente?: ClienteSnapshot;

  training_id?: string;
  training?: TrainingSnapshot;
  turma_periodo?: string;
  instrutor_responsavel?: string;

  ementa?: string;
  objetivo_geral?: string;
  objetivos_especificos?: string[];

  conteudo_programatico?: SubtemaPlano[];
  /** Data prevista de cada dia do curso (chave = numero do dia, valor = data ISO "AAAA-MM-DD") — mostrada como "Dia N - DD/MM/AAAA" no conteudo programatico. */
  datas_dias?: Record<number, string>;
  metodologia?: string;
  recursos_didaticos?: string;

  criterios_avaliacao?: string;
  bibliografia_basica?: string[];
  bibliografia_complementar?: string[];

  data_emissao?: string;
}

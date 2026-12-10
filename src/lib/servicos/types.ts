export const STATUS_FLUXO = [
  "Cliente Fechado",
  "Serviço Agendado",
  "Em Execução",
  "Concluído aguardando Faturamento",
  "Faturado",
  "Pago",
] as const;

export type StatusServico = (typeof STATUS_FLUXO)[number] | "Cancelado";

export const STATUS_CURTO: Record<StatusServico, string> = {
  "Cliente Fechado": "Fechado",
  "Serviço Agendado": "Agendado",
  "Em Execução": "Em execução",
  "Concluído aguardando Faturamento": "A faturar",
  Faturado: "Faturado",
  Pago: "Pago",
  Cancelado: "Cancelado",
};

export const STATUS_COR: Record<StatusServico, string> = {
  "Cliente Fechado": "bg-slate-500/10 text-slate-600 dark:text-slate-300",
  "Serviço Agendado": "bg-sky-500/10 text-sky-700 dark:text-sky-300",
  "Em Execução": "bg-amber-500/10 text-amber-700 dark:text-amber-300",
  "Concluído aguardando Faturamento": "bg-orange-500/10 text-orange-700 dark:text-orange-300",
  Faturado: "bg-violet-500/10 text-violet-700 dark:text-violet-300",
  Pago: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  Cancelado: "bg-red-500/10 text-red-700 dark:text-red-300",
};

export type TipoServico = "Treinamento" | "Vistoria";

export interface CatalogoItem {
  modalidade: string;
  tipo: TipoServico;
  horas: number | null;
  valorHora: number | null;
  valorFixo: number | null;
}

/** Catálogo padrão (R$ 100/h nos treinamentos; vistorias por valor fixo). Tudo editável no lançamento. */
export const CATALOGO: CatalogoItem[] = [
  { modalidade: "Brigada Básica", tipo: "Treinamento", horas: 8, valorHora: 100, valorFixo: null },
  { modalidade: "Brigada Intermediária", tipo: "Treinamento", horas: 16, valorHora: 100, valorFixo: null },
  { modalidade: "Brigada Avançada", tipo: "Treinamento", horas: 40, valorHora: 100, valorFixo: null },
  { modalidade: "Vistoria SAVE", tipo: "Vistoria", horas: null, valorHora: null, valorFixo: 700 },
  { modalidade: "Vistoria de Regularidade", tipo: "Vistoria", horas: null, valorHora: null, valorFixo: 1200 },
  { modalidade: "Vistoria de Conformidade", tipo: "Vistoria", horas: null, valorHora: null, valorFixo: null },
];

export interface DiaServico {
  data: string; // yyyy-mm-dd
  horas: number | null;
}

export interface Servico {
  id: string;
  owner_id: string;
  codigo: string | null;
  tipo: TipoServico;
  modalidade: string;
  contratante: string;
  empresa: string;
  cidade: string | null;
  dias: DiaServico[];
  valor_hora: number | null;
  valor: number;
  parceiro: string | null;
  outro_instrutor: string | null;
  participantes: number | null;
  status: StatusServico;
  nf: string | null;
  emissao: string | null;
  pagamento: string | null;
  prazo: string | null;
  concluido_em: string | null;
  obs: string | null;
  created_at: string;
  updated_at: string;
}

export type ServicoInput = Omit<Servico, "id" | "owner_id" | "codigo" | "created_at" | "updated_at"> & { id?: string };

export interface Designacao {
  id: string;
  criado_por: string;
  instrutor_id: string | null;
  instrutor_nome: string | null;
  empresa: string;
  cidade: string | null;
  modalidade: string;
  horas: number | null;
  dias: string[];
  obs: string | null;
  created_at: string;
}

export interface DesignacaoInput {
  instrutor_id: string | null;
  instrutor_nome: string | null;
  empresa: string;
  cidade: string | null;
  modalidade: string;
  horas: number | null;
  dias: string[];
  obs: string | null;
}

export interface OcupacaoDia {
  user_id: string;
  data: string;
  origem: "servico" | "designacao" | "bloqueio";
}

export interface InstrutorLogin {
  id: string;
  nome: string;
}

export type MotivoBloqueio = "compromisso_pessoal" | "vistoria_save" | "vistoria_conformidade" | "outro";

export const MOTIVOS_BLOQUEIO: { id: MotivoBloqueio; label: string }[] = [
  { id: "compromisso_pessoal", label: "Compromisso pessoal" },
  { id: "vistoria_save", label: "Vistoria SAVE" },
  { id: "vistoria_conformidade", label: "Vistoria de conformidade" },
  { id: "outro", label: "Outro" },
];

export const rotuloMotivo = (m: MotivoBloqueio | null | undefined) => MOTIVOS_BLOQUEIO.find((x) => x.id === m)?.label ?? "Fechado";

/** Dia fechado pelo próprio usuário, com o motivo (só o dono enxerga o motivo). */
export interface BloqueioProprio {
  id: string;
  data: string;
  motivo: MotivoBloqueio | null;
  nota: string | null;
}

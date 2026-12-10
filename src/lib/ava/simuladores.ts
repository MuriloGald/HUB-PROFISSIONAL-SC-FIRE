export interface Simulador {
  /** Identificador estável (também é o nome do arquivo, sem .html). */
  id: string;
  titulo: string;
  descricao: string;
  /** Assunto, mostrado como etiqueta no card. */
  tema: string;
}

/** Pasta pública onde ficam as páginas HTML dos simuladores. */
export const SIMULADORES_BASE_PATH = "/simuladores";

/**
 * Simuladores interativos do AVA. Cada um é uma página HTML independente em
 * public/simuladores/<id>.html. Para incluir um novo, copie o arquivo para lá
 * e acrescente uma entrada nesta lista.
 */
export const SIMULADORES: Simulador[] = [
  {
    id: "onda-pressao-arterial",
    titulo: "Onda de pressão arterial",
    descricao:
      "Ajuste sistólica, diastólica, FC e complacência e veja quanto sangue é empurrado a cada batimento. Mostra pressão convergente, divergente e as hipóteses de cada padrão.",
    tema: "Suporte de vida",
  },
  {
    id: "compressao-toracica",
    titulo: "Compressão torácica e perfusão",
    descricao:
      "Veja o sangue ganhar embalo a cada compressão e perder tudo nas pausas. Mostra a pressão de perfusão coronariana, a fração de compressão e quantas compressões custa uma pausa de 10 s.",
    tema: "Primeiros socorros",
  },
  {
    id: "ritmos-cardiacos",
    titulo: "Ritmos cardíacos na parada",
    descricao:
      "Alterne entre normal, TV, FV, assistolia e AESP e compare o ECG com o pulso e o coração. Inclui o DEA e a chance de sobrevivência a cada minuto sem atendimento.",
    tema: "Suporte de vida",
  },
  {
    id: "circulacao-sanguinea",
    titulo: "Circulação e oxigenação do sangue",
    descricao:
      "Acompanhe o sangue na pequena e na grande circulação: troca de O₂ e CO₂ nos pulmões e nos tecidos, entrega de nutrientes e o efeito da frequência cardíaca e do exercício.",
    tema: "Anatomia e fisiologia",
  },
];

export function urlSimulador(id: string): string {
  return `${SIMULADORES_BASE_PATH}/${id}.html`;
}

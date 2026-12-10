"use client";

import { useState } from "react";
import { Activity, BookOpen, ClipboardList, Eye, MapPin, MessageSquareText } from "lucide-react";
import { ApostilaViewer } from "./apostila-viewer";
import { SimuladoresPanel } from "./simuladores-panel";

type View = "apostila" | "presenca" | "avaliacao" | "pesquisa" | "simuladores";

const AVISOS: Record<"presenca" | "avaliacao" | "pesquisa", { icon: typeof MapPin; texto: string }> = {
  presenca: { icon: MapPin, texto: "Aqui o aluno confirma a presença na aula. Na pré-visualização nada é registrado." },
  avaliacao: { icon: ClipboardList, texto: "Aqui o aluno responde a avaliação do curso da turma. Ela depende da turma, por isso não aparece na pré-visualização." },
  pesquisa: { icon: MessageSquareText, texto: "Aqui o aluno responde a pesquisa de satisfação. Na pré-visualização nada é registrado." },
};

/** AVA como o aluno vê, sem QR Code nem CPF — para o instrutor conferir conteúdo e simuladores. */
export function AvaPreview() {
  const [view, setView] = useState<View>("apostila");

  const menu: { id: View; label: string; icon: typeof BookOpen }[] = [
    { id: "apostila", label: "Conteúdo", icon: BookOpen },
    { id: "presenca", label: "Presença", icon: MapPin },
    { id: "avaliacao", label: "Avaliação", icon: ClipboardList },
    { id: "pesquisa", label: "Pesquisa", icon: MessageSquareText },
    { id: "simuladores", label: "Simuladores", icon: Activity },
  ];

  const aviso = view === "presenca" || view === "avaliacao" || view === "pesquisa" ? AVISOS[view] : null;

  return (
    <div className="w-full max-w-3xl mx-auto flex flex-col h-[calc(100dvh-9rem)] min-h-[560px]">
      <div className="mb-3 flex-shrink-0 flex items-center gap-2 rounded-xl border border-border bg-muted px-3 py-2 text-xs text-muted-foreground">
        <Eye className="w-4 h-4 flex-shrink-0" />
        Pré-visualização do Ambiente Virtual de Aprendizagem. O aluno chega aqui pelo QR Code da turma.
      </div>

      <div className="flex gap-2 pb-3 flex-shrink-0">
        {menu.map((m) => (
          <button
            key={m.id}
            onClick={() => setView(m.id)}
            className={`flex-1 flex flex-col items-center gap-1 py-2.5 rounded-xl border text-[10px] font-semibold transition-all ${
              view === m.id ? "bg-red-500/10 border-red-500 text-foreground" : "border-border text-muted-foreground hover:bg-muted"
            }`}
          >
            <m.icon className="w-4 h-4" />
            {m.label}
          </button>
        ))}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto">
        {view === "apostila" && <ApostilaViewer />}
        {view === "simuladores" && <SimuladoresPanel />}
        {aviso && (
          <div className="rounded-2xl bg-card border border-border p-6 flex flex-col items-center gap-3 text-center">
            <aviso.icon className="w-10 h-10 text-red-500" />
            <p className="text-sm text-foreground/80">{aviso.texto}</p>
          </div>
        )}
      </div>
    </div>
  );
}

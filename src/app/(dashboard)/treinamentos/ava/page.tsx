import { AvaPreview } from "@/components/features/ava/ava-preview";

export default function AvaPreviewPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground font-display">AVA</h1>
        <p className="text-sm text-muted-foreground mt-1">Veja o Ambiente Virtual de Aprendizagem como o aluno vê: conteúdo e simuladores.</p>
      </div>
      <AvaPreview />
    </div>
  );
}

import { CursoForm } from "@/components/features/treinamentos/curso-form";

export default function NovoCursoPage() {
  return (
    <div className="space-y-8 max-w-2xl">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground font-display">Novo Curso</h1>
        <p className="text-sm text-muted-foreground mt-1">Cria o curso vazio — os subtemas e a ordem do currículo são definidos na tela do curso.</p>
      </div>

      <CursoForm />
    </div>
  );
}

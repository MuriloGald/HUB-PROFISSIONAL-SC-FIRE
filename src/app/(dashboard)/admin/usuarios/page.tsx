import { listarUsuarios } from "@/app/actions/usuarios";
import { UsuariosTable } from "@/components/features/admin/usuarios-table";

export default async function UsuariosPage() {
  const { data: usuarios, error } = await listarUsuarios();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground font-display">Usuários</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Diretor acessa tudo, inclusive esta tela de usuários; administrador acessa o restante do Hub; professor só acessa o Treinador.
        </p>
      </div>

      {error ? <p className="text-sm text-red-600 dark:text-red-400">{error}</p> : <UsuariosTable usuariosIniciais={usuarios} />}
    </div>
  );
}

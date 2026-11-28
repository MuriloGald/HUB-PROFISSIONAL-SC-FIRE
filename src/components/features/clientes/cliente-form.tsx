"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Loader2, AlertTriangle } from "lucide-react";
import { salvarCliente } from "@/app/actions/clientes";
import { formatCEP, formatCNPJ, formatCPF, formatPhone } from "@/lib/shared/formatters";
import { validarCNPJ, validarCPF } from "@/lib/shared/validators";
import type { Cliente, ClienteTipo } from "@/lib/supabase/types";

const inputClass =
  "w-full px-3 py-2 text-sm text-foreground bg-card border border-border rounded-lg focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/10 transition-all";
const labelClass = "text-[10px] font-bold text-muted-foreground uppercase tracking-wider";
const avisoClass = "text-xs text-amber-700 dark:text-amber-400";

const TIPOS: { value: ClienteTipo; label: string }[] = [
  { value: "condominio", label: "Condomínio" },
  { value: "restaurante", label: "Restaurante" },
  { value: "deposito", label: "Depósito" },
  { value: "comercial", label: "Comercial" },
  { value: "outro", label: "Outro" },
];

interface ClienteFormProps {
  cliente?: Cliente;
  /** Para onde ir apos salvar (ex: para retomar o wizard de um documento). Default: lista central de clientes. */
  redirectTo?: string;
}

export function ClienteForm({ cliente, redirectTo }: ClienteFormProps) {
  const router = useRouter();
  const isEdit = Boolean(cliente);

  const cnpjCpfDigits = cliente?.cnpj_cpf?.replace(/\D/g, "") ?? "";
  const [cnpj, setCnpj] = useState(cnpjCpfDigits.length === 14 ? formatCNPJ(cnpjCpfDigits) : "");
  const [cpf, setCpf] = useState(cnpjCpfDigits.length === 11 ? formatCPF(cnpjCpfDigits) : "");
  const [razaoSocial, setRazaoSocial] = useState(cliente?.razao_social ?? "");
  const [tipo, setTipo] = useState<ClienteTipo>(cliente?.tipo ?? "outro");
  const [nomeResponsavel, setNomeResponsavel] = useState(cliente?.responsavel_nome ?? "");
  const [telefone, setTelefone] = useState(cliente?.telefone ? formatPhone(cliente.telefone) : "");
  const [email, setEmail] = useState(cliente?.email ?? "");
  const [cep, setCep] = useState(cliente?.cep ? formatCEP(cliente.cep) : "");
  const [estado, setEstado] = useState(cliente?.estado ?? "SC");
  const [cidade, setCidade] = useState(cliente?.cidade ?? "");
  const [bairro, setBairro] = useState(cliente?.bairro ?? "");
  const [logradouro, setLogradouro] = useState(cliente?.logradouro ?? "");
  const [numero, setNumero] = useState(cliente?.numero ?? "");
  const [complemento, setComplemento] = useState(cliente?.complemento ?? "");

  const [re, setRe] = useState(cliente?.re ?? "");
  const [preexistente, setPreexistente] = useState<boolean | undefined>(cliente?.preexistente ?? undefined);
  const [areaConstruida, setAreaConstruida] = useState(cliente?.area_construida ?? "");
  const [pavimentos, setPavimentos] = useState(cliente?.pavimentos ?? "");
  const [altura, setAltura] = useState(cliente?.altura ?? "");
  const [validadeAtestado, setValidadeAtestado] = useState(cliente?.validade_atestado ?? "");

  const [erroGeral, setErroGeral] = useState("");
  const [pendingWarnings, setPendingWarnings] = useState<Record<string, string> | null>(null);
  const [cepInfo, setCepInfo] = useState("");
  const [buscandoCep, setBuscandoCep] = useState(false);
  const [salvando, setSalvando] = useState(false);

  async function buscarCep() {
    const cepLimpo = cep.replace(/\D/g, "");
    if (cepLimpo.length !== 8) {
      setCepInfo("CEP incompleto — preenchendo o endereço manualmente é só continuar.");
      return;
    }
    setBuscandoCep(true);
    setCepInfo("");
    try {
      const res = await fetch(`https://viacep.com.br/ws/${cepLimpo}/json/`);
      const data = await res.json();
      if (!data.erro) {
        setLogradouro(data.logradouro);
        setBairro(data.bairro);
        setCidade(data.localidade);
        setEstado(data.uf);
      } else {
        setCepInfo("CEP não encontrado — preencha o endereço manualmente.");
      }
    } catch {
      setCepInfo("Não consegui buscar o CEP agora — preencha o endereço manualmente.");
    } finally {
      setBuscandoCep(false);
    }
  }

  function calcularAvisos(): Record<string, string> {
    const avisos: Record<string, string> = {};

    if (cnpj && !validarCNPJ(cnpj)) avisos.cnpj = "CNPJ com dígito inválido";
    if (cpf && !validarCPF(cpf)) avisos.cpf = "CPF com dígito inválido";
    if (!cnpj && !cpf) avisos.cnpj = avisos.cnpj ?? "CNPJ/CPF não informado";

    const camposObrigatorios: { key: string; label: string; valor: string }[] = [
      { key: "razaoSocial", label: "Razão Social / Nome", valor: razaoSocial },
      { key: "nomeResponsavel", label: "Nome do Responsável", valor: nomeResponsavel },
      { key: "telefone", label: "Telefone", valor: telefone },
      { key: "email", label: "E-mail", valor: email },
      { key: "cep", label: "CEP", valor: cep },
      { key: "estado", label: "Estado", valor: estado },
      { key: "cidade", label: "Cidade", valor: cidade },
      { key: "bairro", label: "Bairro", valor: bairro },
      { key: "logradouro", label: "Logradouro", valor: logradouro },
      { key: "numero", label: "Número", valor: numero },
    ];
    camposObrigatorios.forEach((c) => {
      if (!c.valor.trim()) avisos[c.key] = `${c.label} está em branco`;
    });

    return avisos;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErroGeral("");

    // Primeiro clique: se houver algo estranho, so avisa e espera confirmacao.
    // Segundo clique (ja com o aviso na tela): salva mesmo assim, sem checar de novo.
    if (!pendingWarnings) {
      const avisos = calcularAvisos();
      if (Object.keys(avisos).length > 0) {
        setPendingWarnings(avisos);
        return;
      }
    }

    setPendingWarnings(null);
    setSalvando(true);
    const result = await salvarCliente({
      id: cliente?.id,
      cnpj: cnpj || undefined,
      cpf: cpf || undefined,
      razao_social: razaoSocial,
      tipo,
      nome_responsavel: nomeResponsavel,
      telefone,
      email,
      cep,
      estado,
      cidade,
      bairro,
      logradouro,
      numero,
      complemento,
      re: re || undefined,
      preexistente,
      area_construida: areaConstruida || undefined,
      pavimentos: pavimentos || undefined,
      altura: altura || undefined,
      validade_atestado: validadeAtestado || undefined,
    });
    setSalvando(false);

    if ("error" in result) {
      setErroGeral(result.error ?? "Erro ao salvar cliente");
      return;
    }

    router.push(redirectTo ? `${redirectTo}${redirectTo.includes("?") ? "&" : "?"}clienteId=${result.data.id}` : "/clientes");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl bg-card border border-border p-6 space-y-6">
      {erroGeral && <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-sm">{erroGeral}</div>}

      {pendingWarnings && (
        <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-400 text-sm space-y-2">
          <p className="font-semibold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" /> Encontrei estes pontos — confira antes de continuar:
          </p>
          <ul className="list-disc list-inside space-y-0.5">
            {Object.values(pendingWarnings).map((msg, i) => (
              <li key={i}>{msg}</li>
            ))}
          </ul>
          <p className="text-muted-foreground">Clique em &quot;Salvar Mesmo Assim&quot; se quiser continuar do jeito que está.</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className={labelClass}>CNPJ</label>
          <input className={inputClass} placeholder="00.000.000/0000-00" value={cnpj} onChange={(e) => setCnpj(formatCNPJ(e.target.value))} />
          {pendingWarnings?.cnpj && <span className={avisoClass}>{pendingWarnings.cnpj}</span>}
        </div>
        <div className="space-y-1.5">
          <label className={labelClass}>CPF (opcional)</label>
          <input className={inputClass} placeholder="000.000.000-00" value={cpf} onChange={(e) => setCpf(formatCPF(e.target.value))} />
          {pendingWarnings?.cpf && <span className={avisoClass}>{pendingWarnings.cpf}</span>}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[3fr_1fr] gap-4">
        <div className="space-y-1.5">
          <label className={labelClass}>Razão Social / Nome</label>
          <input className={inputClass} value={razaoSocial} onChange={(e) => setRazaoSocial(e.target.value)} />
          {pendingWarnings?.razaoSocial && <span className={avisoClass}>{pendingWarnings.razaoSocial}</span>}
        </div>
        <div className="space-y-1.5">
          <label className={labelClass}>Categoria</label>
          <select className={inputClass} value={tipo} onChange={(e) => setTipo(e.target.value as ClienteTipo)}>
            {TIPOS.map((t) => (
              <option key={t.value} value={t.value} className="bg-card">
                {t.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-1.5">
        <label className={labelClass}>Nome do Responsável Legal</label>
        <input className={inputClass} value={nomeResponsavel} onChange={(e) => setNomeResponsavel(e.target.value)} />
        {pendingWarnings?.nomeResponsavel && <span className={avisoClass}>{pendingWarnings.nomeResponsavel}</span>}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className={labelClass}>Telefone</label>
          <input className={inputClass} placeholder="(00) 00000-0000" value={telefone} onChange={(e) => setTelefone(formatPhone(e.target.value))} />
          {pendingWarnings?.telefone && <span className={avisoClass}>{pendingWarnings.telefone}</span>}
        </div>
        <div className="space-y-1.5">
          <label className={labelClass}>E-mail</label>
          <input type="email" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} />
          {pendingWarnings?.email && <span className={avisoClass}>{pendingWarnings.email}</span>}
        </div>
      </div>

      <h3 className="text-sm font-bold text-foreground border-l-2 border-red-500 pl-2 pt-2">Endereço</h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className={labelClass}>CEP</label>
          <div className="flex gap-2">
            <input className={inputClass} placeholder="00000-000" value={cep} onChange={(e) => setCep(formatCEP(e.target.value))} />
            <button
              type="button"
              onClick={buscarCep}
              disabled={buscandoCep}
              className="px-3 rounded-lg border border-border hover:border-red-500/50 hover:bg-muted text-foreground text-xs font-semibold transition-all flex items-center gap-1.5 whitespace-nowrap"
            >
              {buscandoCep ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
              Buscar
            </button>
          </div>
          {cepInfo && <span className="text-xs text-muted-foreground">{cepInfo}</span>}
          {pendingWarnings?.cep && <span className={avisoClass}>{pendingWarnings.cep}</span>}
        </div>
        <div className="space-y-1.5">
          <label className={labelClass}>Estado</label>
          <input className={inputClass} maxLength={2} value={estado} onChange={(e) => setEstado(e.target.value.toUpperCase())} />
          {pendingWarnings?.estado && <span className={avisoClass}>{pendingWarnings.estado}</span>}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className={labelClass}>Cidade</label>
          <input className={inputClass} value={cidade} onChange={(e) => setCidade(e.target.value)} />
          {pendingWarnings?.cidade && <span className={avisoClass}>{pendingWarnings.cidade}</span>}
        </div>
        <div className="space-y-1.5">
          <label className={labelClass}>Bairro</label>
          <input className={inputClass} value={bairro} onChange={(e) => setBairro(e.target.value)} />
          {pendingWarnings?.bairro && <span className={avisoClass}>{pendingWarnings.bairro}</span>}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[3fr_1fr] gap-4">
        <div className="space-y-1.5">
          <label className={labelClass}>Logradouro / Endereço</label>
          <input className={inputClass} value={logradouro} onChange={(e) => setLogradouro(e.target.value)} />
          {pendingWarnings?.logradouro && <span className={avisoClass}>{pendingWarnings.logradouro}</span>}
        </div>
        <div className="space-y-1.5">
          <label className={labelClass}>Número</label>
          <input className={inputClass} value={numero} onChange={(e) => setNumero(e.target.value)} />
          {pendingWarnings?.numero && <span className={avisoClass}>{pendingWarnings.numero}</span>}
        </div>
      </div>

      <div className="space-y-1.5">
        <label className={labelClass}>Complemento (opcional)</label>
        <input className={inputClass} value={complemento} onChange={(e) => setComplemento(e.target.value)} />
      </div>

      <h3 className="text-sm font-bold text-foreground border-l-2 border-red-500 pl-2 pt-2">Dados do Imóvel/Edificação (opcional)</h3>
      <p className="text-xs text-muted-foreground -mt-4">Opcional: dados da edificação do cliente.</p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className={labelClass}>RE (Registro do Estabelecimento)</label>
          <input className={inputClass} value={re} onChange={(e) => setRe(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <label className={labelClass}>Edificação preexistente?</label>
          <div className="flex gap-2 pt-1">
            {[
              { value: true, label: "Sim" },
              { value: false, label: "Não" },
            ].map((opt) => (
              <button
                key={String(opt.value)}
                type="button"
                onClick={() => setPreexistente(opt.value)}
                className={`px-3 py-2 text-xs font-semibold rounded-lg border transition-all ${
                  preexistente === opt.value
                    ? "bg-red-500/10 border-red-500/50 text-red-600 dark:text-red-400"
                    : "border-border text-muted-foreground hover:border-foreground/20"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="space-y-1.5">
          <label className={labelClass}>Área construída (m²)</label>
          <input type="number" step="0.01" className={inputClass} value={areaConstruida} onChange={(e) => setAreaConstruida(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <label className={labelClass}>Nº de pavimentos</label>
          <input type="number" className={inputClass} value={pavimentos} onChange={(e) => setPavimentos(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <label className={labelClass}>Altura total (m)</label>
          <input type="number" step="0.01" className={inputClass} value={altura} onChange={(e) => setAltura(e.target.value)} />
        </div>
      </div>

      <div className="space-y-1.5">
        <label className={labelClass}>Validade do atestado de funcionamento</label>
        <input type="date" className={inputClass} value={validadeAtestado} onChange={(e) => setValidadeAtestado(e.target.value)} />
      </div>

      <div className="flex justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={() => router.push("/clientes")}
          className="px-4 py-2 border border-border hover:border-red-500/50 hover:bg-muted text-foreground hover:text-red-500 text-xs font-semibold rounded-lg transition-all"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={salvando}
          className={`px-4 py-2 text-white text-xs font-semibold rounded-full shadow-lg transition-all disabled:opacity-50 disabled:pointer-events-none flex items-center gap-2 hover:scale-[1.02] ${
            pendingWarnings
              ? "bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 shadow-amber-500/10 hover:shadow-amber-500/20"
              : "bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-500 hover:to-orange-400 shadow-orange-500/20 hover:shadow-orange-500/30"
          }`}
        >
          {salvando && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          {pendingWarnings ? "Salvar Mesmo Assim" : isEdit ? "Salvar Alterações" : "Salvar Cliente"}
        </button>
      </div>
    </form>
  );
}

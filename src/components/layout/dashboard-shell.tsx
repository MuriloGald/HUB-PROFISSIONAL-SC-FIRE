"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Flame,
  LayoutDashboard,
  Users,
  BookOpen,
  GraduationCap,
  Presentation,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  LogOut,
  Menu,
  X,
  Home,
  Palette,
  NotebookPen,
  BookMarked,
  UserCog,
  Building2,
  ShieldCheck,
  Briefcase,
  CalendarDays,
  UserPlus,
  UserRound,
} from "lucide-react";
import { logout } from "@/app/actions/auth";
import { BniModal } from "@/components/features/bni-modal";
import { ThemeToggle } from "@/components/theme-toggle";
import type { AppRole } from "@/lib/auth/roles";

type NavLink = { type?: "link"; label: string; href: string; icon: React.ElementType; exact?: boolean };
type NavSection = { type: "section"; label: string };
type NavGroup = { type: "group"; label: string; icon: React.ElementType; basePath: string; items: { label: string; href: string }[] };
type NavItem = NavLink | NavSection | NavGroup;

function getNavItems(role: AppRole): NavItem[] {
  if (role === "professor") {
    return [
      { label: "Treinador", href: "/treinador", icon: BookMarked },
      { label: "Minha agenda", href: "/agenda", icon: CalendarDays },
      { label: "Meu perfil", href: "/meu-perfil", icon: UserRound },
    ];
  }

  const items: NavItem[] = [
    { label: "Início", href: "/", icon: Home, exact: true },

    { type: "section", label: "Instrução" },
    { label: "Painel do AVA", href: "/treinamentos", icon: LayoutDashboard, exact: true },
    { label: "Turmas", href: "/treinamentos/turmas", icon: Users },
    { label: "Cursos", href: "/treinamentos/cursos", icon: GraduationCap },
    { label: "Subtemas", href: "/treinamentos/subtemas", icon: BookOpen },
    { label: "Apresentação", href: "/apresentacao", icon: Presentation },
    { label: "Treinador", href: "/treinador", icon: BookMarked },

    { type: "section", label: "Meu trabalho" },
    { label: "Meus Serviços", href: "/servicos", icon: Briefcase, exact: true },
    { label: "Calendário", href: "/servicos/calendario", icon: CalendarDays },
    ...(role === "diretor" ? [{ label: "Lançar para instrutor", href: "/servicos/designar", icon: UserPlus } as NavLink] : []),

    { type: "section", label: "Documentos" },
    {
      type: "group",
      label: "Plano de Ensino",
      icon: NotebookPen,
      basePath: "/plano-ensino",
      items: [
        { label: "Painel", href: "/plano-ensino" },
        { label: "Novo plano", href: "/plano-ensino/novo" },
        { label: "Consultar planos", href: "/plano-ensino/lista" },
      ],
    },

    { type: "section", label: "Cadastros" },
    { label: "Clientes", href: "/clientes", icon: Building2 },
    { label: "Profissionais", href: "/profissionais", icon: UserCog },
    { label: "Identidade Visual", href: "/identidade-visual", icon: Palette },
  ];

  if (role === "diretor") {
    items.push({ label: "Usuários", href: "/admin/usuarios", icon: ShieldCheck });
  }
  items.push({ label: "Meu perfil", href: "/meu-perfil", icon: UserRound });

  return items;
}

function isLinkActive(item: NavLink, pathname: string | null) {
  if (!pathname) return false;
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

const itemBase =
  "group relative flex items-center gap-3 rounded-xl text-sm font-medium transition-colors duration-150";
const itemIdle = "text-sidebar-foreground hover:bg-muted hover:text-foreground";
const itemActive =
  "bg-gradient-to-r from-red-50 to-orange-50 text-red-700 dark:from-red-500/15 dark:to-orange-500/10 dark:text-orange-300";

function NavGroupItem({
  item,
  pathname,
  collapsed,
  onClose,
}: {
  item: NavGroup;
  pathname: string | null;
  collapsed: boolean;
  onClose: () => void;
}) {
  const isGroupActive = pathname?.startsWith(item.basePath) ?? false;
  const [open, setOpen] = useState(isGroupActive);
  const Icon = item.icon;

  if (collapsed) {
    return (
      <Link
        href={item.basePath}
        title={item.label}
        className={`${itemBase} justify-center px-2 py-2.5 ${isGroupActive ? itemActive : itemIdle}`}
      >
        <Icon className="h-5 w-5 flex-shrink-0" />
      </Link>
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={`${itemBase} w-full px-3 py-2.5 ${isGroupActive ? itemActive : itemIdle}`}
      >
        <Icon className="h-[18px] w-[18px] flex-shrink-0" />
        <span className="flex-1 whitespace-nowrap text-left">{item.label}</span>
        <ChevronDown className={`h-4 w-4 opacity-60 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="ml-[22px] mt-1 space-y-0.5 border-l border-sidebar-border pl-3">
          {item.items.map((sub) => {
            const isSubActive = pathname === sub.href;
            return (
              <Link
                key={sub.href}
                href={sub.href}
                onClick={onClose}
                className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[13px] transition-colors ${
                  isSubActive
                    ? "font-semibold text-red-700 dark:text-orange-300"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {sub.label}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function DashboardShell({
  role,
  email,
  fullName,
  children,
}: {
  role: AppRole;
  email: string;
  fullName: string | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isBniOpen, setIsBniOpen] = useState(false);
  const navItems = getNavItems(role);
  const displayName = fullName || email;
  const initial = displayName.trim().charAt(0).toUpperCase() || "?";
  const roleLabel = { diretor: "Diretor", administrador: "Administrador", professor: "Professor" }[role];

  return (
    <>
      <div className="flex h-dvh overflow-hidden bg-background">
        {/* Fundo escurecido do menu no celular */}
        {mobileOpen && (
          <div
            className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-sm lg:hidden"
            onClick={() => setMobileOpen(false)}
          />
        )}

        {/* Menu lateral */}
        <aside
          className={`
            fixed z-50 flex h-dvh flex-col border-r border-sidebar-border bg-sidebar-bg
            transition-all duration-300 ease-in-out lg:relative
            ${collapsed ? "lg:w-[76px]" : "lg:w-[264px]"}
            ${mobileOpen ? "w-[280px] translate-x-0 shadow-2xl" : "-translate-x-full lg:translate-x-0"}
          `}
        >
          {/* Marca */}
          <div
            className={`flex h-16 flex-shrink-0 items-center gap-3 border-b border-sidebar-border px-5 ${collapsed ? "lg:justify-center lg:px-0" : ""}`}
          >
            <Link href={role === "professor" ? "/treinador" : "/"} className="flex items-center gap-3" onClick={() => setMobileOpen(false)}>
              <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-red-600 to-orange-500 shadow-sm shadow-orange-500/30">
                <Flame className="h-5 w-5 text-white" />
              </span>
              {!collapsed && (
                <span className="leading-tight">
                  <span className="block text-[15px] font-extrabold tracking-tight text-foreground">SC FIRE Hub</span>
                  <span className="block text-[11px] font-medium text-muted-foreground">Central de Instrução</span>
                </span>
              )}
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="ml-auto rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground lg:hidden"
              aria-label="Fechar menu"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Navegação */}
          <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4">
            {navItems.map((item, idx) => {
              if (item.type === "section") {
                if (collapsed) return <div key={idx} className="mx-3 my-3 hidden border-t border-sidebar-border lg:block" />;
                return (
                  <div key={idx} className="px-3 pb-1.5 pt-5">
                    <span className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-muted-foreground/80">
                      {item.label}
                    </span>
                  </div>
                );
              }

              if (item.type === "group") {
                return (
                  <NavGroupItem
                    key={item.basePath}
                    item={item}
                    pathname={pathname}
                    collapsed={collapsed}
                    onClose={() => setMobileOpen(false)}
                  />
                );
              }

              const isActive = isLinkActive(item, pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  title={collapsed ? item.label : undefined}
                  aria-current={isActive ? "page" : undefined}
                  className={`${itemBase} ${collapsed ? "lg:justify-center lg:px-2 px-3 py-2.5" : "px-3 py-2.5"} ${isActive ? itemActive : itemIdle}`}
                >
                  {isActive && (
                    <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-gradient-to-b from-red-600 to-orange-500" />
                  )}
                  <item.icon className="h-[18px] w-[18px] flex-shrink-0" />
                  {!collapsed && <span className="whitespace-nowrap">{item.label}</span>}
                </Link>
              );
            })}

            {role !== "professor" && (
              <>
                {!collapsed && (
                  <div className="px-3 pb-1.5 pt-5">
                    <span className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-muted-foreground/80">
                      Comercial
                    </span>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setIsBniOpen(true);
                    setMobileOpen(false);
                  }}
                  title={collapsed ? "Módulo BNI" : undefined}
                  className={`${itemBase} ${itemIdle} w-full ${collapsed ? "lg:justify-center lg:px-2 px-3 py-2.5" : "px-3 py-2.5"}`}
                >
                  <Presentation className="h-[18px] w-[18px] flex-shrink-0" />
                  {!collapsed && <span className="whitespace-nowrap">Módulo BNI</span>}
                </button>
              </>
            )}
          </nav>

          {/* Rodapé do menu */}
          <div className="flex-shrink-0 space-y-1 border-t border-sidebar-border p-3">
            <button
              type="button"
              onClick={() => setCollapsed(!collapsed)}
              className="hidden h-9 w-full items-center justify-center gap-2 rounded-xl text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground lg:flex"
              title={collapsed ? "Expandir menu" : "Recolher menu"}
            >
              {collapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <>
                  <ChevronLeft className="h-4 w-4" />
                  Recolher
                </>
              )}
            </button>

            <form action={logout}>
              <button
                type="submit"
                title={collapsed ? "Sair" : undefined}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-500/10 dark:hover:text-red-400 ${collapsed ? "lg:justify-center lg:px-2" : ""}`}
              >
                <LogOut className="h-[18px] w-[18px] flex-shrink-0" />
                {!collapsed && <span>Sair</span>}
              </button>
            </form>
          </div>
        </aside>

        {/* Conteúdo */}
        <div className="flex flex-1 flex-col overflow-hidden">
          <header className="glass flex h-16 flex-shrink-0 items-center border-x-0 border-t-0 px-4 lg:px-8">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="-ml-1 mr-3 flex h-9 w-9 items-center justify-center rounded-xl text-foreground hover:bg-muted lg:hidden"
              aria-label="Abrir menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <Link href={role === "professor" ? "/treinador" : "/"} className="flex items-center gap-2 lg:hidden">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-red-600 to-orange-500">
                <Flame className="h-4 w-4 text-white" />
              </span>
              <span className="text-sm font-extrabold tracking-tight text-foreground">SC FIRE Hub</span>
            </Link>

            <div className="ml-auto flex items-center gap-3">
              <ThemeToggle />
              <div className="hidden text-right sm:block">
                <div className="text-xs font-semibold leading-tight text-foreground" title={email}>
                  {displayName}
                </div>
                <div className="text-[11px] leading-tight text-muted-foreground">{roleLabel}</div>
              </div>
              <Link
                href="/meu-perfil"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-red-600 to-orange-500 text-xs font-bold text-white shadow-sm shadow-orange-500/30 transition-all hover:brightness-110"
                title="Meu perfil"
              >
                {initial}
              </Link>
            </div>
          </header>

          <main className="flex-1 overflow-y-auto">
            <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</div>
          </main>
        </div>
      </div>

      <BniModal isOpen={isBniOpen} onClose={() => setIsBniOpen(false)} />
    </>
  );
}

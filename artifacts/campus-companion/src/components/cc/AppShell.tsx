import { Link, useRouterState } from "@tanstack/react-router";
import { type ReactNode } from "react";
import {
  BarChart3, BookOpen, CalendarDays, ClipboardList, GraduationCap, RotateCcw,
  Home, Library, Settings, Wifi, WifiOff,
} from "lucide-react";
import { GlobalSearch } from "@/components/cc/GlobalSearch";
import { useOnline } from "@/hooks/use-online";
import { cn, publicAsset } from "@/lib/utils";

export const NAV = [
  { to: "/", label: "Accueil", short: "Accueil", icon: Home },
  { to: "/agenda", label: "Agenda", short: "Agenda", icon: CalendarDays },
  { to: "/cours", label: "Mes cours", short: "Mes cours", icon: BookOpen },
  { to: "/travaux", label: "Travaux", short: "Travaux", icon: ClipboardList },
  { to: "/revisions", label: "Révisions", short: "Révisions", icon: RotateCcw },
  { to: "/academie", label: "Académie", short: "Académie", icon: GraduationCap },
  { to: "/bibliotheque", label: "Bibliothèque", short: "Bibliothèque", icon: Library },
  { to: "/statistiques", label: "Statistiques", short: "Statistiques", icon: BarChart3 },
  { to: "/parametres", label: "Paramètres", short: "Paramètres", icon: Settings },
] as const;

function isActive(path: string, to: string) {
  if (to === "/statistiques" && path === "/notes") return true;
  return to === "/" ? path === "/" : path === to || path.startsWith(`${to}/`) ||
    (to === "/cours" && (path.startsWith("/chapitre") || path.startsWith("/cours/")));
}

export function Logo({ className }: { className?: string }) {
  return <img src={publicAsset("favicon.svg")} alt="" className={cn("size-10 rounded-xl shadow-soft", className)} />;
}

function OfflineStatus({ online, compact = false }: { online: boolean; compact?: boolean }) {
  return (
    <span className={cn(
      "inline-flex shrink-0 items-center gap-1.5 rounded-full font-semibold",
      compact ? "px-2.5 py-1 text-base" : "px-3 py-2 text-base",
      online ? "bg-success/10 text-success" : "bg-warning/15 text-warning",
    )} aria-label={online ? "Connexion disponible" : "Application hors connexion, données locales disponibles"}>
      {online ? <Wifi className="size-4" aria-hidden="true" /> : <WifiOff className="size-4" aria-hidden="true" />}
      <span>{online ? "En ligne" : compact ? "Hors ligne" : "Hors connexion — tes données restent disponibles"}</span>
    </span>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const online = useOnline();

  return (
    <div className="min-h-[100dvh] bg-background">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-sidebar-border bg-sidebar px-4 py-5 lg:flex">
        <Link to="/" className="mb-8 flex items-center gap-3 px-2">
          <Logo />
          <span className="min-w-0">
            <span className="block font-display text-lg font-semibold leading-tight text-sidebar-foreground">Campus Companion</span>
            <span className="block text-xs text-muted-foreground">Mon université organisée</span>
          </span>
        </Link>
        <nav className="flex flex-1 flex-col gap-1" aria-label="Navigation principale">
          {NAV.map((item) => (
            <div key={item.to}>
              <Link
                to={item.to}
                aria-current={isActive(path, item.to) ? "page" : undefined}
                className={cn(
                  "flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-base font-semibold transition-colors",
                  isActive(path, item.to)
                    ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-soft"
                    : "text-sidebar-foreground/85 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                )}
              >
                <item.icon className="size-5 shrink-0" aria-hidden="true" />
                {item.label}
              </Link>
              {item.to === "/statistiques" && (
                <Link
                  to="/notes"
                  aria-current={path === "/notes" ? "page" : undefined}
                  className={cn(
                    "ml-9 mt-1 flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-semibold transition-colors",
                    path === "/notes" ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                  )}
                >
                  <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
                  Notes
                </Link>
              )}
            </div>
          ))}
        </nav>
        <div className="mt-5 border-t border-sidebar-border pt-4">
          <OfflineStatus online={online} />
        </div>
      </aside>

      <header className="sticky top-0 z-20 border-b border-border/80 bg-background/95 px-3 py-3 backdrop-blur-md sm:px-6 lg:pl-72 lg:pr-8">
        <div className="mx-auto flex w-full max-w-6xl items-center gap-3 xl:max-w-none">
          <Link to="/" className="flex min-w-0 shrink-0 items-center gap-2.5 lg:hidden">
            <Logo className="size-9" />
            <span className="hidden min-w-0 xs:block">
              <span className="block truncate font-display text-base font-semibold leading-tight">Campus Companion</span>
              <span className="block truncate text-xs text-muted-foreground">Mon université organisée</span>
            </span>
          </Link>
          <div className="min-w-0 flex-1">
            <GlobalSearch />
          </div>
          <OfflineStatus online={online} compact />
          <Link
            to="/parametres"
            aria-label="Ouvrir les paramètres"
            title="Paramètres"
            className={cn(
              "inline-flex size-11 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              isActive(path, "/parametres") && "border-primary/30 bg-primary/10 text-primary",
            )}
          >
            <Settings className="size-5" aria-hidden="true" />
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full min-w-0 max-w-6xl px-4 pb-24 pt-5 sm:px-6 lg:pb-10 lg:pl-72 lg:pr-8 lg:pt-8 xl:max-w-none">
        {children}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-30 overflow-x-auto border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden" aria-label="Navigation principale mobile">
        <div className="flex min-w-max items-stretch px-1">
          {NAV.map((item) => {
            const active = isActive(path, item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-w-[92px] flex-col items-center justify-center gap-1 px-2.5 py-2 text-base font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                  active ? "text-primary" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <span className={cn("flex size-8 items-center justify-center rounded-full transition-colors", active && "bg-primary/12")}>
                  <item.icon className="size-5" strokeWidth={active ? 2.4 : 1.9} aria-hidden="true" />
                </span>
                <span className="whitespace-nowrap text-base leading-tight">{item.short}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

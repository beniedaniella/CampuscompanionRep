import { Link, useRouterState } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { Award, BarChart3, BookOpen, CalendarDays, ClipboardList, GraduationCap, Home, Library, MoreHorizontal, RotateCcw, Settings, Wifi, WifiOff } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useOnline } from "@/hooks/use-online";
import { cn } from "@/lib/utils";

export const NAV = [
  { to: "/", label: "Accueil", icon: Home },
  { to: "/agenda", label: "Agenda", icon: CalendarDays },
  { to: "/cours", label: "Mes cours", icon: BookOpen },
  { to: "/travaux", label: "Travaux", icon: ClipboardList },
  { to: "/revisions", label: "Révisions", icon: RotateCcw },
  { to: "/academie", label: "Académie", icon: GraduationCap },
  { to: "/bibliotheque", label: "Bibliothèque", icon: Library },
  { to: "/notes", label: "Notes", icon: Award },
  { to: "/statistiques", label: "Statistiques", icon: BarChart3 },
  { to: "/parametres", label: "Paramètres", icon: Settings },
] as const;
const MOBILE_MAIN = ["/", "/cours", "/revisions", "/agenda"];

function isActive(path: string, to: string) {
  return to === "/" ? path === "/" : path === to || path.startsWith(to + "/") || (to === "/cours" && path.startsWith("/chapitre"));
}

export function Logo({ className }: { className?: string }) {
  return <img src="/favicon.svg" alt="" className={cn("size-10 rounded-xl shadow-soft", className)} />;
}

export function AppShell({ children }: { children: ReactNode }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const online = useOnline();
  const [more, setMore] = useState(false);
  const moreActive = !MOBILE_MAIN.some((m) => isActive(path, m));

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-sidebar-border bg-sidebar px-4 py-5 lg:flex">
        <Link to="/" className="mb-7 flex items-center gap-3 px-2">
          <Logo />
          <div className="min-w-0">
            <div className="font-display text-lg font-semibold leading-tight text-sidebar-foreground">Campus Companion</div>
            <div className="text-xs text-muted-foreground">Mon université organisée</div>
          </div>
        </Link>
        <nav className="flex flex-1 flex-col gap-1" aria-label="Navigation principale">
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors",
                isActive(path, n.to) ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-soft" : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
              )}
            >
              <n.icon className="size-4.5" />
              {n.label}
            </Link>
          ))}
        </nav>
        <div className={cn("mt-4 flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold", online ? "bg-success/12 text-success" : "bg-warning/15 text-warning")}>
          {online ? <Wifi className="size-4" /> : <WifiOff className="size-4" />}
          {online ? "En ligne" : "Hors connexion — tout reste disponible"}
        </div>
      </aside>

      <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-border bg-background/85 px-4 py-3 backdrop-blur-md lg:hidden">
        <Link to="/" className="flex min-w-0 items-center gap-2.5">
          <Logo className="size-9" />
          <div className="min-w-0">
            <div className="truncate font-display text-base font-semibold leading-tight">Campus Companion</div>
            <div className="truncate text-[11px] text-muted-foreground">Mon université organisée</div>
          </div>
        </Link>
        <span className={cn("flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold", online ? "bg-success/12 text-success" : "bg-warning/15 text-warning")}>
          {online ? <Wifi className="size-3.5" /> : <WifiOff className="size-3.5" />}
          {online ? "En ligne" : "Hors ligne"}
        </span>
      </header>

      <main className="mx-auto w-full min-w-0 max-w-6xl px-4 pb-28 pt-5 sm:px-6 lg:pb-10 lg:pl-72 lg:pr-8 lg:pt-8 xl:max-w-none">{children}</main>

      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden" aria-label="Navigation mobile">
        {NAV.filter((n) => MOBILE_MAIN.includes(n.to)).map((n) => (
          <Link key={n.to} to={n.to} className={cn("flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold", isActive(path, n.to) ? "text-primary" : "text-muted-foreground")}>
            <span className={cn("rounded-full px-3 py-1 transition-colors", isActive(path, n.to) && "bg-primary/12")}>
              <n.icon className="size-5" />
            </span>
            {n.label}
          </Link>
        ))}
        <button type="button" onClick={() => setMore(true)} className={cn("flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold", moreActive ? "text-primary" : "text-muted-foreground")}>
          <span className={cn("rounded-full px-3 py-1", moreActive && "bg-primary/12")}>
            <MoreHorizontal className="size-5" />
          </span>
          Plus
        </button>
      </nav>

      <Sheet open={more} onOpenChange={setMore}>
        <SheetContent side="bottom" className="rounded-t-3xl pb-[calc(env(safe-area-inset-bottom)+1rem)]">
          <SheetHeader>
            <SheetTitle>Toutes les rubriques</SheetTitle>
          </SheetHeader>
          <div className="grid grid-cols-3 gap-2 px-4">
            {NAV.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                onClick={() => setMore(false)}
                className={cn("flex flex-col items-center gap-1.5 rounded-2xl border border-border p-3 text-xs font-semibold", isActive(path, n.to) ? "bg-primary text-primary-foreground" : "bg-card text-foreground")}
              >
                <n.icon className="size-5" />
                {n.label}
              </Link>
            ))}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

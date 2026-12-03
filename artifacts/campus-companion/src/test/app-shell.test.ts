import { describe, expect, it } from "vitest";
import { NAV } from "@/components/cc/AppShell";

describe("navigation principale", () => {
  it("expose les neuf rubriques dans la barre mobile et le menu ordinateur", () => {
    expect(NAV.map(({ label, to }) => [label, to])).toEqual([
      ["Accueil", "/"],
      ["Agenda", "/agenda"],
      ["Mes cours", "/cours"],
      ["Travaux", "/travaux"],
      ["Révisions", "/revisions"],
      ["Académie", "/academie"],
      ["Bibliothèque", "/bibliotheque"],
      ["Statistiques", "/statistiques"],
      ["Paramètres", "/parametres"],
    ]);
  });
});

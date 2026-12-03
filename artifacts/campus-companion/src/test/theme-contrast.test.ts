import { readFileSync } from "node:fs";
import { fileURLToPath, URL } from "node:url";
import { describe, expect, it } from "vitest";

const stylesheet = readFileSync(
  fileURLToPath(new URL("../styles.css", import.meta.url)),
  "utf8",
);

const contrastPairs = [
  ["foreground", "background"],
  ["card-foreground", "card"],
  ["popover-foreground", "popover"],
  ["primary-foreground", "primary"],
  ["secondary-foreground", "secondary"],
  ["muted-foreground", "muted"],
  ["accent-foreground", "accent"],
  ["destructive-foreground", "destructive"],
  ["highlight-foreground", "highlight"],
  ["sidebar-foreground", "sidebar"],
  ["sidebar-primary-foreground", "sidebar-primary"],
  ["sidebar-accent-foreground", "sidebar-accent"],
] as const;

const exactPalettes = {
  soft: ["#243B70", "#829BD0", "#D7EFFF", "#E6E6FA", "#FBFCFC", "#D9B382"],
  lavender: ["#49416D", "#A99BCB", "#DCD6F5", "#D7EFFF", "#FAF9FF", "#C6B8AD"],
  kawaii: ["#F2A7C3", "#FFC6A8", "#FFE38F", "#A8DCC5", "#C9B6EC", "#D7EFFF", "#FFFAF4"],
} as const;

function themeTokens(theme: string, dark: boolean) {
  const selector = `[data-theme="${theme}"]${dark ? ".dark" : ""}`;
  const escapedSelector = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const block = stylesheet.match(
    new RegExp(`${escapedSelector}\\s*\\{([^}]*)\\}`),
  )?.[1];
  expect(block, `Bloc CSS manquant : ${selector}`).toBeTruthy();

  return Object.fromEntries(
    [...block!.matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)].map((match) => [
      match[1]!,
      match[2]!.trim(),
    ]),
  ) as Record<string, string>;
}

function toRgb(color: string): [number, number, number] {
  if (color.startsWith("#")) {
    let hex = color.slice(1);
    if (hex.length === 3) hex = [...hex].map((digit) => digit + digit).join("");
    const channels = hex.match(/.{2}/g);
    if (!channels || channels.length !== 3) throw new Error(`Couleur invalide : ${color}`);
    return channels.map((channel) => Number.parseInt(channel, 16) / 255) as [
      number,
      number,
      number,
    ];
  }

  const match = color.match(
    /oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*[\d.]+)?\s*\)/,
  );
  if (!match) throw new Error(`Couleur non prise en charge : ${color}`);
  const [lightness, chroma, hue] = match.slice(1).map(Number);
  const a = chroma! * Math.cos((hue! * Math.PI) / 180);
  const b = chroma! * Math.sin((hue! * Math.PI) / 180);
  const l = (lightness! + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness! - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness! - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const linear = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((channel) => Math.max(0, Math.min(1, channel)));

  return linear.map((channel) =>
    channel <= 0.0031308
      ? 12.92 * channel
      : 1.055 * channel ** (1 / 2.4) - 0.055,
  ) as [number, number, number];
}

function luminance(color: string) {
  const channels = toRgb(color).map((channel) =>
    channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
  );
  return channels[0]! * 0.2126 + channels[1]! * 0.7152 + channels[2]! * 0.0722;
}

function contrastRatio(foreground: string, background: string) {
  const first = luminance(foreground);
  const second = luminance(background);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

describe("contrastes WCAG AA des thèmes", () => {
  it.each(Object.entries(exactPalettes))(
    "conserve exactement la palette %s",
    (theme, colors) => {
      const tokens = themeTokens(theme, false);
      const themeColors =
        theme === "soft"
          ? [
              tokens.primary,
              tokens["chart-2"],
              tokens.secondary,
              tokens.muted,
              tokens.background,
              tokens.highlight,
            ]
          : theme === "lavender"
            ? [
                tokens.primary,
                tokens.secondary,
                tokens.muted,
                tokens.accent,
                tokens.background,
                tokens.highlight,
              ]
            : [
                tokens.primary,
                tokens.secondary,
                tokens.highlight,
                tokens.accent,
                tokens["chart-5"],
                "#D7EFFF",
                tokens.background,
              ];
      expect(themeColors).toEqual(colors);
    },
  );

  it.each(["soft", "lavender", "kawaii"])(
    "maintient au moins 4,5:1 pour les couleurs de texte %s en clair et en sombre",
    (theme) => {
      for (const dark of [false, true]) {
        const tokens = themeTokens(theme, dark);
        for (const [foregroundKey, backgroundKey] of contrastPairs) {
          const ratio = contrastRatio(
            tokens[foregroundKey]!,
            tokens[backgroundKey]!,
          );
          expect(
            ratio,
            `${theme}${dark ? " sombre" : " clair"}: ${foregroundKey}/${backgroundKey} = ${ratio.toFixed(2)}:1`,
          ).toBeGreaterThanOrEqual(4.5);
        }
      }
    },
  );
});

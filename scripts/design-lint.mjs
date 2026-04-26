import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const designPath = path.join(root, "DESIGN.md");
const globalsPath = path.join(root, "styles", "globals.css");
const sourceDirs = ["pages", "components"];

function readText(filePath) {
  return readFileSync(filePath, "utf8");
}

function parseFrontmatter(markdown) {
  const match = markdown.match(/^---\n([\s\S]*?)\n---/);
  if (!match) {
    throw new Error("DESIGN.md is missing YAML frontmatter.");
  }
  return match[1];
}

function parseColorTokens(frontmatter) {
  const lines = frontmatter.split(/\r?\n/);
  const colors = new Map();
  let inColors = false;

  for (const line of lines) {
    if (/^\S/.test(line)) {
      inColors = line.trim() === "colors:";
      continue;
    }

    if (!inColors) {
      continue;
    }

    const match = line.match(/^\s{2}([a-z0-9-]+):\s*["']?(#[0-9a-fA-F]{6})["']?\s*$/);
    if (match) {
      colors.set(match[1], match[2].toUpperCase());
    }
  }

  if (colors.size === 0) {
    throw new Error("DESIGN.md frontmatter does not declare color tokens.");
  }

  return colors;
}

function extractCssBlock(css, selector) {
  const match = css.match(new RegExp(`${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\{([\\s\\S]*?)\\}`));
  return match?.[1] ?? "";
}

function hasVariable(block, variableName) {
  return new RegExp(`${variableName}\\s*:`).test(block);
}

function walkFiles(dir) {
  const fullDir = path.join(root, dir);
  const results = [];

  function walk(current) {
    for (const entry of readdirSync(current)) {
      const fullPath = path.join(current, entry);
      const stat = statSync(fullPath);
      if (stat.isDirectory()) {
        walk(fullPath);
      } else if (/\.(tsx?|jsx?)$/.test(entry)) {
        results.push(fullPath);
      }
    }
  }

  walk(fullDir);
  return results;
}

const design = readText(designPath);
const globals = readText(globalsPath);
const colors = parseColorTokens(parseFrontmatter(design));
const rootBlock = extractCssBlock(globals, ":root");
const themeBlock = extractCssBlock(globals, "@theme inline");
const failures = [];

for (const token of colors.keys()) {
  const variableName = `--color-wrc-${token}`;
  if (!hasVariable(rootBlock, variableName)) {
    failures.push(`Missing ${variableName} in :root.`);
  }
  if (!hasVariable(themeBlock, variableName)) {
    failures.push(`Missing ${variableName} in @theme inline.`);
  }
}

for (const directory of sourceDirs) {
  for (const filePath of walkFiles(directory)) {
    const source = readText(filePath);
    for (const [token, hex] of colors.entries()) {
      const escapedHex = hex.replace("#", "\\#");
      const matcher = new RegExp(`(?:bg|text)-\\[${escapedHex}\\]`, "i");
      if (matcher.test(source)) {
        console.warn(
          `[design-lint] ${path.relative(root, filePath)} uses arbitrary color ${hex} matching ${token}.`
        );
      }
    }
  }
}

if (failures.length > 0) {
  for (const failure of failures) {
    console.error(`[design-lint] ${failure}`);
  }
  process.exit(1);
}

console.log(`[design-lint] ${colors.size} color tokens are wired in globals.css.`);

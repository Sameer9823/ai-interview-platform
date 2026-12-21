import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();
const IMPORT_PATTERN = /(?:import|export)\s+(?:[^"';\n]*?\s+from\s+)?["']([^"']+)["']/g;

function specifiers(file: string): string[] {
  const source = readFileSync(file, "utf8");
  return [...source.matchAll(IMPORT_PATTERN)].map((match) => match[1]).filter((specifier): specifier is string => Boolean(specifier));
}

function resolve(specifier: string, from: string): string | null {
  if (specifier.startsWith(".")) {
    const base = path.resolve(path.dirname(from), specifier);
    const candidates = [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts")];
    return candidates.find((candidate) => existsSync(candidate) && statSync(candidate).isFile()) ?? null;
  }
  if (specifier.startsWith("@/")) return path.join(root, specifier.slice(2));
  return null;
}

function collect(file: string, seen: Set<string>, state: { serverOnly: boolean }, depth = 0): void {
  if (seen.has(file) || depth > 8) return;
  seen.add(file);

  for (const specifier of specifiers(file)) {
    if (specifier === "server-only") {
      state.serverOnly = true;
      continue;
    }
    const resolved = resolve(specifier, file);
    if (resolved) collect(resolved, seen, state, depth + 1);
  }
}

describe("prisma seed scripts", () => {
  it("run outside the Next.js server-only graph", () => {
    for (const seed of ["prisma/seed.ts", "prisma/seed-english.ts"]) {
      const state = { serverOnly: false };
      collect(path.join(root, seed), new Set<string>(), state);
      expect(state.serverOnly, `${seed} must not import server-only or a module that does`).toBe(false);
    }
  });
});

import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();

describe("prisma seed scripts", () => {
  it("runs the primary seed as server-only under the react-server condition", () => {
    const source = readFileSync(path.join(root, "prisma/seed.ts"), "utf8");
    expect(source.split(/\r?\n/)[0]).toBe('import "server-only";');

    const pkg = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));
    for (const command of [pkg.prisma.seed, pkg.scripts["db:seed"]]) {
      expect(command).toContain("-C react-server");
      expect(command).toContain("prisma/seed.ts");
    }
  });

  it("keeps the English seed outside the server-only graph", () => {
    const source = readFileSync(path.join(root, "prisma/seed-english.ts"), "utf8");
    expect(source).not.toContain("server-only");
  });
});

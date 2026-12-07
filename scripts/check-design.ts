import fs from "fs";
import path from "path";

interface Rule {
  id: string;
  label: string;
  regex: RegExp;
}

const RULES: Rule[] = [
  {
    id: "no-gradients",
    label: "Degradados directos (usar bg-brand / bg-mesh / text-brand)",
    regex: /bg-gradient-|bg-linear-|bg-radial|linear-gradient|radial-gradient/g,
  },
  {
    id: "no-backdrop-blur",
    label: "Blur directo (usar la utilidad oficial surface-glass)",
    regex: /backdrop-blur/g,
  },
  {
    id: "no-blur-orbs",
    label: "Orbes difusos (blur-2xl / blur-3xl)",
    regex: /blur-(?:2xl|3xl)/g,
  },
  {
    id: "no-glass-card",
    label: "Clase legada .glass-card",
    regex: /\bglass-card\b/g,
  },
  {
    id: "no-premium-gradient",
    label: "Clase legada .premium-gradient",
    regex: /\bpremium-gradient\b/g,
  },
  {
    id: "no-arbitrary-text-px",
    label: "Tamaño de texto arbitrario text-[Npx]",
    regex: /text-\[\d+px\]/g,
  },
  {
    id: "no-arbitrary-shadow",
    label: "Sombra arbitraria shadow-[...]",
    regex: /shadow-\[/g,
  },
  {
    id: "no-hover-scale",
    label: "Escalado en hover (hover:scale)",
    regex: /hover:scale/g,
  },
  {
    id: "no-hardcoded-opacity-neutrals",
    label: "Colores neutros/opacidad hardcodeados (bg|border|text)-(zinc|white|black)/",
    regex: /(?:bg|border|text)-(?:zinc|white|black)\//g,
  },
  {
    id: "no-oversized-radius",
    label: "Radios excesivos (rounded-3xl / rounded-4xl)",
    regex: /rounded-(?:3xl|4xl)/g,
  },
];

const VALID_EXT = new Set([".ts", ".tsx", ".css"]);
const IGNORE_SEGMENTS = new Set(["node_modules", ".next", "emails", "pdfx"]);

function collectFiles(targetPath: string, out: string[]) {
  const resolved = path.resolve(process.cwd(), targetPath);
  if (!fs.existsSync(resolved)) {
    console.warn(`[design:check] Ruta no encontrada: ${targetPath}`);
    return;
  }

  const stat = fs.statSync(resolved);
  if (stat.isFile()) {
    if (VALID_EXT.has(path.extname(resolved))) {
      out.push(resolved);
    }
    return;
  }

  if (stat.isDirectory()) {
    for (const entry of fs.readdirSync(resolved, { withFileTypes: true })) {
      if (IGNORE_SEGMENTS.has(entry.name)) continue;
      collectFiles(path.join(targetPath, entry.name), out);
    }
  }
}

function main() {
  const args = process.argv.slice(2);
  const strict = args.includes("--strict");
  const filesFlagIdx = args.indexOf("--files");

  let targets: string[] = ["src"];
  if (filesFlagIdx !== -1) {
    targets = args.slice(filesFlagIdx + 1).filter((a) => !a.startsWith("--"));
  }

  const files: string[] = [];
  for (const t of targets) {
    collectFiles(t, files);
  }

  const uniqueFiles = Array.from(new Set(files)).sort();
  const countsByRule = new Map<string, number>();
  const violations: { file: string; line: number; rule: string; match: string }[] = [];

  for (const filePath of uniqueFiles) {
    // globals.css es la única fuente autorizada de efectos (utilidades oficiales Pulse)
    if (filesFlagIdx === -1 && filePath.endsWith(`${path.sep}globals.css`)) continue;

    const content = fs.readFileSync(filePath, "utf8");
    const lines = content.split(/\r?\n/);

    lines.forEach((lineText, idx) => {
      for (const rule of RULES) {
        rule.regex.lastIndex = 0;
        let m: RegExpExecArray | null;
        while ((m = rule.regex.exec(lineText)) !== null) {
          countsByRule.set(rule.id, (countsByRule.get(rule.id) || 0) + 1);
          violations.push({
            file: path.relative(process.cwd(), filePath).replace(/\\/g, "/"),
            line: idx + 1,
            rule: rule.id,
            match: m[0],
          });
        }
      }
    });
  }

  console.log(
    `\n[Pulse Design Check] Archivos analizados: ${uniqueFiles.length} | Violaciones: ${violations.length}`
  );

  if (violations.length > 0) {
    console.log("\nResumen por regla:");
    for (const rule of RULES) {
      const count = countsByRule.get(rule.id) || 0;
      if (count > 0) {
        console.log(`  - ${rule.id} (${rule.label}): ${count}`);
      }
    }

    if (strict) {
      console.log("\nDetalle:");
      for (const v of violations.slice(0, 50)) {
        console.log(`  ${v.file}:${v.line} [${v.rule}] -> ${v.match}`);
      }
      if (violations.length > 50) {
        console.log(`  ... y ${violations.length - 50} más.`);
      }
      process.exit(1);
    }
  } else {
    console.log("✓ 0 violaciones encontradas.");
  }

  process.exit(0);
}

main();

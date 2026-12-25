import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { prepareDiagramSource } from "../src/engine/plantuml";

function printHelp(): void {
  console.log(`Vectora CLI v0.1.0

Usage:
  vectora transpile <input.puml> [-o <output.mmd>]
  vectora check <input.mmd|input.puml>
  vectora --help

Commands:
  transpile   Convert a PlantUML (@startuml) file into clean Mermaid syntax offline.
  check       Detect dialect and validate non-empty diagram source for CI pipelines.
`);
}

function main(): void {
  const args = process.argv.slice(2);
  if (args.length === 0 || args.includes("-h") || args.includes("--help")) {
    printHelp();
    process.exit(0);
  }

  const cmd = args[0];
  const inputPath = args[1];

  if (!inputPath) {
    console.error(`Missing input file for command "${cmd}".`);
    process.exit(1);
  }

  const absInput = resolve(process.cwd(), inputPath);
  const source = readFileSync(absInput, "utf8");
  const result = prepareDiagramSource(source);

  if (cmd === "transpile") {
    const outIdx = args.indexOf("-o");
    const outFile = outIdx >= 0 ? args[outIdx + 1] : undefined;
    if (outFile) {
      writeFileSync(resolve(process.cwd(), outFile), result.mermaidCode + "\n", "utf8");
      console.log(`Transpiled (${result.dialect} -> mermaid): ${outFile}`);
    } else {
      process.stdout.write(result.mermaidCode + "\n");
    }
    return;
  }

  if (cmd === "check") {
    if (!result.mermaidCode.trim()) {
      console.error(`Diagram "${inputPath}" produced empty output.`);
      process.exit(1);
    }
    console.log(`OK [${result.dialect}] ${inputPath} (${result.mermaidCode.split(/\r?\n/).length} lines)`);
    return;
  }

  console.error(`Unknown command "${cmd}". Run "vectora --help" for usage.`);
  process.exit(1);
}

main();

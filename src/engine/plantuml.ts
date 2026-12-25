export type DiagramDialect = "mermaid" | "plantuml";

export interface TranspileResult {
  dialect: DiagramDialect;
  mermaidCode: string;
  warnings: string[];
}

const MERMAID_HEADS = [
  "graph ",
  "flowchart ",
  "sequencediagram",
  "classdiagram",
  "statediagram",
  "erdiagram",
  "gantt",
  "pie",
  "gitgraph",
  "mindmap",
  "timeline",
  "journey",
  "quadrantchart",
  "requirementdiagram",
  "c4context",
  "c4container",
  "c4component",
  "c4dynamic",
  "c4deployment",
  "sankey-beta",
  "xychart-beta",
  "block-beta",
  "packet-beta",
  "architecture-beta",
];

export function detectDialect(source: string): DiagramDialect {
  const trimmed = source.trim();
  if (!trimmed) return "mermaid";
  if (/^@startuml\b/im.test(trimmed)) return "plantuml";

  const firstMeaningful = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .find((l) => l.length > 0 && !l.startsWith("%%") && !l.startsWith("'"));

  if (!firstMeaningful) return "mermaid";
  const lower = firstMeaningful.toLowerCase();
  if (MERMAID_HEADS.some((h) => lower.startsWith(h))) {
    return "mermaid";
  }
  if (
    /^(participant|actor|skinparam|hide\s+footbox|autonumber|class\s+|interface\s+|abstract\s+class|\[\*\]\s*-->)/i.test(
      firstMeaningful
    )
  ) {
    return "plantuml";
  }
  return "mermaid";
}

export function prepareDiagramSource(source: string): TranspileResult {
  const dialect = detectDialect(source);
  if (dialect === "mermaid") {
    return { dialect: "mermaid", mermaidCode: source, warnings: [] };
  }
  return transpilePlantUmlToMermaid(source);
}

export function transpilePlantUmlToMermaid(source: string): TranspileResult {
  const warnings: string[] = [];
  const rawLines = source.split(/\r?\n/);

  // Strip @startuml / @enduml, comments, and skinparam blocks
  const lines: string[] = [];
  let inSkinparamBlock = false;
  for (const raw of rawLines) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    if (/^@startuml\b/i.test(trimmed) || /^@enduml\b/i.test(trimmed)) continue;
    if (trimmed.startsWith("'")) continue;
    if (/^!theme\b|^!include\b|^hide\s+|^show\s+|^title\s+/i.test(trimmed)) {
      continue;
    }
    if (/^skinparam\b/i.test(trimmed)) {
      if (trimmed.includes("{") && !trimmed.includes("}")) {
        inSkinparamBlock = true;
      }
      continue;
    }
    if (inSkinparamBlock) {
      if (trimmed.includes("}")) inSkinparamBlock = false;
      continue;
    }
    lines.push(trimmed);
  }

  const joined = lines.join("\n");

  if (/\[\*\]\s*-->|-->\s*\[\*\]/.test(joined)) {
    return {
      dialect: "plantuml",
      mermaidCode: transpileStateDiagram(lines),
      warnings,
    };
  }

  const isClass =
    /^\s*(class|interface|abstract\s+class|enum)\s+/m.test(joined) ||
    /(<\|--|--\|>|\*--|--\*|o--|--o|\.\.\|>|<\|\.\.)/.test(joined);

  if (isClass) {
    return {
      dialect: "plantuml",
      mermaidCode: transpileClassDiagram(lines),
      warnings,
    };
  }

  return {
    dialect: "plantuml",
    mermaidCode: transpileSequenceDiagram(lines),
    warnings,
  };
}

function transpileSequenceDiagram(lines: string[]): string {
  const out: string[] = ["sequenceDiagram"];

  for (const line of lines) {
    if (/^autonumber$/i.test(line)) {
      out.push("  autonumber");
      continue;
    }

    // Participant / Actor / Database / Control / Entity declarations
    const decl = line.match(
      /^(participant|actor|database|boundary|control|entity|collections)\s+(?:"([^"]+)"\s+as\s+(\w+)|(\w+)(?:\s+as\s+"([^"]+)")?)/i
    );
    if (decl) {
      const kind = decl[1].toLowerCase() === "actor" ? "actor" : "participant";
      if (decl[2] && decl[3]) {
        out.push(`  ${kind} ${decl[3]} as ${decl[2]}`);
      } else if (decl[4] && decl[5]) {
        out.push(`  ${kind} ${decl[4]} as ${decl[5]}`);
      } else if (decl[4]) {
        out.push(`  ${kind} ${decl[4]}`);
      }
      continue;
    }

    // Activate / Deactivate
    const act = line.match(/^(activate|deactivate)\s+(\w+)/i);
    if (act) {
      out.push(`  ${act[1].toLowerCase()} ${act[2]}`);
      continue;
    }

    // Control blocks: alt / else / opt / loop / par / break / critical / end
    if (/^end$/i.test(line)) {
      out.push("  end");
      continue;
    }
    const blk = line.match(/^(alt|else|opt|loop|par|and|break|critical)\b(.*)$/i);
    if (blk) {
      const kw = blk[1].toLowerCase();
      const label = blk[2].trim();
      out.push(label ? `  ${kw} ${label}` : `  ${kw}`);
      continue;
    }
    const grp = line.match(/^group\s+(.+)$/i);
    if (grp) {
      out.push(`  opt ${grp[1].trim()}`);
      continue;
    }

    // Notes: note right of A: text | note left of A: text | note over A,B: text
    const note = line.match(/^note\s+(left of|right of|over)\s+([^:]+):\s*(.+)$/i);
    if (note) {
      const pos = note[1].toLowerCase();
      const target = note[2].trim();
      const text = note[3].trim();
      out.push(`  Note ${pos} ${target}: ${text}`);
      continue;
    }

    // Dividers == Title == -> Note over
    const div = line.match(/^==\s*(.+?)\s*==$/);
    if (div) {
      out.push(`  %% ${div[1]}`);
      continue;
    }

    // Arrows: A -> B : msg | A --> B : msg | A ->> B : msg | A <-- B : msg
    const arrow = line.match(
      /^([\w"]+)(?:\s*)(<--|-->>|-->|->>|<-|->)(?:\s*)([\w"]+)(?:\s*:\s*(.*))?$/
    );
    if (arrow) {
      let lhs = arrow[1].replace(/"/g, "");
      let op = arrow[2];
      let rhs = arrow[3].replace(/"/g, "");
      const msg = (arrow[4] ?? "").trim();

      if (op === "<-" || op === "<--") {
        const tmp = lhs;
        lhs = rhs;
        rhs = tmp;
        op = op === "<--" ? "-->>" : "->>";
      } else if (op === "->") {
        op = "->>";
      } else if (op === "-->") {
        op = "-->>";
      }
      out.push(`  ${lhs}${op}${rhs}: ${msg}`);
      continue;
    }
  }

  return out.join("\n");
}

function transpileClassDiagram(lines: string[]): string {
  const out: string[] = ["classDiagram"];
  let inBlock = false;
  let currentClass = "";

  for (const line of lines) {
    if (inBlock) {
      if (line === "}") {
        out.push("  }");
        inBlock = false;
        currentClass = "";
      } else if (line !== "--" && line !== "==") {
        out.push(`    ${line}`);
      }
      continue;
    }

    const clsStart = line.match(
      /^(abstract\s+class|class|interface|enum)\s+"?([\w.]+)"?(?:\s+as\s+(\w+))?(?:\s*<<([^>]+)>>)?\s*(\{)?$/i
    );
    if (clsStart) {
      const kind = clsStart[1].toLowerCase();
      const name = (clsStart[3] || clsStart[2]).replace(/\./g, "_");
      const openBrace = Boolean(clsStart[5]);
      const stereotype =
        clsStart[4] ||
        (kind === "interface"
          ? "interface"
          : kind === "enum"
            ? "enumeration"
            : kind.startsWith("abstract")
              ? "abstract"
              : "");

      if (openBrace) {
        out.push(`  class ${name} {`);
        if (stereotype) {
          out.push(`    <<${stereotype}>>`);
        }
        inBlock = true;
        currentClass = name;
      } else {
        out.push(`  class ${name}`);
        if (stereotype) {
          out.push(`  <<${stereotype}>> ${name}`);
        }
      }
      continue;
    }

    // Class member shortcut: ClassName : +method()
    const member = line.match(/^(\w+)\s*:\s*([+\-#~].+)$/);
    if (member) {
      out.push(`  ${member[1]} : ${member[2]}`);
      continue;
    }

    // Relationships
    const rel = line.match(
      /^([\w]+)\s+(?:"([^"]+)"\s+)?(<\|--|--\|>|\*--|--\*|o--|--o|\.\.\|>|<\|\.\.|\.\.>|<--|-->|--|\.\.)\s+(?:"([^"]+)"\s+)?([\w]+)(?:\s*:\s*(.*))?$/
    );
    if (rel) {
      const a = rel[1];
      const multA = rel[2] ? `"${rel[2]}" ` : "";
      const op = rel[3];
      const multB = rel[4] ? `"${rel[4]}" ` : "";
      const b = rel[5];
      const label = rel[6] ? ` : ${rel[6].trim()}` : "";
      out.push(`  ${a} ${multA}${op} ${multB}${b}${label}`);
      continue;
    }
  }

  if (inBlock && currentClass) {
    out.push("  }");
  }

  return out.join("\n");
}

function transpileStateDiagram(lines: string[]): string {
  const out: string[] = ["stateDiagram-v2"];
  for (const line of lines) {
    const alias = line.match(/^state\s+"([^"]+)"\s+as\s+(\w+)$/i);
    if (alias) {
      out.push(`  state "${alias[1]}" as ${alias[2]}`);
      continue;
    }
    const trans = line.match(/^(\[\*\]|\w+)\s*-->\s*(\[\*\]|\w+)(?:\s*:\s*(.*))?$/);
    if (trans) {
      const label = trans[3] ? ` : ${trans[3].trim()}` : "";
      out.push(`  ${trans[1]} --> ${trans[2]}${label}`);
      continue;
    }
  }
  return out.join("\n");
}

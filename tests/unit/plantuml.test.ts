import { describe, expect, it } from "vitest";
import {
  detectDialect,
  prepareDiagramSource,
  transpilePlantUmlToMermaid,
} from "../../src/engine/plantuml";
import { DIAGRAM_TEMPLATES } from "../../src/engine/templates";
import { THEME_LIST } from "../../src/engine/themes";

describe("PlantUML to Mermaid transpiler", () => {
  it("detects Mermaid and PlantUML dialects accurately", () => {
    expect(detectDialect("sequenceDiagram\n  A->>B: ping")).toBe("mermaid");
    expect(detectDialect("flowchart LR\n  A --> B")).toBe("mermaid");
    expect(detectDialect("@startuml\nAlice -> Bob: Hello\n@enduml")).toBe("plantuml");
    expect(detectDialect("participant Web\nWeb -> API: GET /health")).toBe("plantuml");
  });

  it("transpiles PlantUML sequence diagrams with participants, alt blocks, and notes", () => {
    const puml = `@startuml
skinparam backgroundColor #FFFFFF
autonumber
actor User
participant "API Gateway" as GW
User -> GW : POST /login
alt valid
  GW --> User : 200 OK
else invalid
  GW --> User : 401
end
note right of GW: stateless JWT
@enduml`;

    const res = transpilePlantUmlToMermaid(puml);
    expect(res.dialect).toBe("plantuml");
    expect(res.mermaidCode).toContain("sequenceDiagram");
    expect(res.mermaidCode).toContain("autonumber");
    expect(res.mermaidCode).toContain("actor User");
    expect(res.mermaidCode).toContain("participant GW as API Gateway");
    expect(res.mermaidCode).toContain("User->>GW: POST /login");
    expect(res.mermaidCode).toContain("GW-->>User: 200 OK");
    expect(res.mermaidCode).toContain("Note right of GW: stateless JWT");
    expect(res.mermaidCode).not.toContain("skinparam");
  });

  it("transpiles PlantUML class diagrams with interfaces and relationships", () => {
    const puml = `@startuml
interface Repository {
  +findById(id: UUID)
}
class SqlRepository {
  -pool: Pool
  +findById(id: UUID)
}
Repository <|.. SqlRepository
@enduml`;

    const res = prepareDiagramSource(puml);
    expect(res.dialect).toBe("plantuml");
    expect(res.mermaidCode).toContain("classDiagram");
    expect(res.mermaidCode).toContain("class Repository {");
    expect(res.mermaidCode).toContain("<<interface>>");
    expect(res.mermaidCode).toContain("Repository <|.. SqlRepository");
  });

  it("transpiles PlantUML state diagrams", () => {
    const puml = `@startuml
[*] --> Idle
Idle --> Active : start
Active --> [*]
@enduml`;

    const res = prepareDiagramSource(puml);
    expect(res.mermaidCode).toContain("stateDiagram-v2");
    expect(res.mermaidCode).toContain("[*] --> Idle");
    expect(res.mermaidCode).toContain("Idle --> Active : start");
  });

  it("provides 4 themes and 7 verified templates", () => {
    expect(THEME_LIST.length).toBe(4);
    expect(DIAGRAM_TEMPLATES.length).toBe(7);
    for (const tpl of DIAGRAM_TEMPLATES) {
      const prepared = prepareDiagramSource(tpl.code);
      expect(prepared.mermaidCode.trim().length).toBeGreaterThan(10);
    }
  });
});

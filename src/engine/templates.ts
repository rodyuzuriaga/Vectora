export interface DiagramTemplate {
  id: string;
  name: string;
  category: string;
  summary: string;
  code: string;
}

export const DIAGRAM_TEMPLATES: DiagramTemplate[] = [
  {
    id: "sequence",
    name: "Sequence",
    category: "UML",
    summary: "OAuth2 PKCE authentication handshake between client, gateway, and identity provider.",
    code: `sequenceDiagram
  autonumber
  actor Client
  participant Gateway as API Gateway
  participant Auth as Identity Service
  participant DB as Session Store

  Client->>Gateway: POST /oauth/token (code, verifier)
  Gateway->>Auth: Verify PKCE challenge
  Auth->>DB: Fetch authorization grant
  DB-->>Auth: Grant record (valid)
  alt Challenge matches
    Auth-->>Gateway: Signed JWT + Refresh Token
    Gateway-->>Client: 200 OK (access_token)
  else Challenge mismatch
    Auth-->>Gateway: 401 Invalid Grant
    Gateway-->>Client: 401 Unauthorized
  end`,
  },
  {
    id: "class",
    name: "UML Class",
    category: "UML",
    summary: "Domain model for an order ledger with interfaces, composition, and typed signatures.",
    code: `classDiagram
  class Order {
    +UUID id
    +OrderStatus status
    +Money total()
    +void commit()
  }
  class LineItem {
    +String sku
    +int quantity
    +Money unitPrice
  }
  class PaymentGateway {
    <<interface>>
    +Receipt charge(Money amount)
    +void refund(UUID receiptId)
  }
  class StripeAdapter {
    -String apiKey
    +Receipt charge(Money amount)
    +void refund(UUID receiptId)
  }
  Order "1" *-- "1..*" LineItem : contains
  Order --> PaymentGateway : settles via
  PaymentGateway <|.. StripeAdapter`,
  },
  {
    id: "er",
    name: "Entity Relationship",
    category: "Database",
    summary: "Normalized multi-tenant schema for workspaces, documents, and audit revisions.",
    code: `erDiagram
  WORKSPACE ||--o{ MEMBER : includes
  WORKSPACE ||--o{ DOCUMENT : owns
  DOCUMENT ||--o{ REVISION : tracks
  MEMBER ||--o{ REVISION : authors

  WORKSPACE {
    uuid id PK
    string slug UK
    timestamp created_at
  }
  MEMBER {
    uuid id PK
    uuid workspace_id FK
    string email UK
    string role
  }
  DOCUMENT {
    uuid id PK
    uuid workspace_id FK
    string title
    string dialect
  }
  REVISION {
    uuid id PK
    uuid document_id FK
    uuid author_id FK
    text source
    timestamp saved_at
  }`,
  },
  {
    id: "flowchart",
    name: "Flowchart",
    category: "Process",
    summary: "Release pipeline decision flow with build, static checks, and artifact promotion.",
    code: `flowchart LR
  Commit([Git Push]) --> Lint[Typecheck & Lint]
  Lint --> Unit[Unit Tests]
  Unit --> E2E[Playwright E2E]
  E2E --> Gate{All Checks Pass?}
  Gate -->|Yes| Build[Bundle Web + CLI + Desktop]
  Gate -->|No| Fail([Block Merge])
  Build --> Sign[SHA256 & Release Assets]
  Sign --> Deploy([Publish GitHub Release])`,
  },
  {
    id: "architecture",
    name: "System Architecture",
    category: "Systems",
    summary: "Edge ingestion, queue workers, and storage tiers for an event analytics service.",
    code: `flowchart TB
  subgraph Edge[Edge Layer]
    Web[Web Client]
    CLI[CLI Client]
  end

  subgraph Core[Compute Layer]
    Ingress[Reverse Proxy]
    API[API Service]
    Worker[Async Worker Pool]
  end

  subgraph Data[Storage Layer]
    PG[(PostgreSQL)]
    Queue[(Event Queue)]
    Obj[(Object Storage)]
  end

  Web --> Ingress
  CLI --> Ingress
  Ingress --> API
  API --> PG
  API --> Queue
  Queue --> Worker
  Worker --> PG
  Worker --> Obj`,
  },
  {
    id: "state",
    name: "State Machine",
    category: "UML",
    summary: "Lifecycle transitions for a distributed background job with retries and dead-lettering.",
    code: `stateDiagram-v2
  [*] --> Queued
  Queued --> Running : worker_claim
  Running --> Succeeded : exit_0
  Running --> Retrying : transient_error
  Retrying --> Queued : backoff_elapsed
  Retrying --> DeadLetter : max_attempts
  Succeeded --> [*]
  DeadLetter --> [*]`,
  },
  {
    id: "plantuml",
    name: "PlantUML Syntax",
    category: "PlantUML",
    summary: "Native @startuml sequence diagram transpiled offline without Java or Graphviz.",
    code: `@startuml
autonumber
actor Engineer
participant "Vectora CLI" as CLI
participant "Transpiler" as Engine
participant "SVG Renderer" as Render

Engineer -> CLI : vectora export auth.puml -o auth.png
CLI -> Engine : parse(@startuml)
Engine --> CLI : normalized Mermaid AST
CLI -> Render : render(theme=paper, scale=4)
Render --> Engineer : auth.png (4x Retina, 0 watermarks)
@enduml`,
  },
];

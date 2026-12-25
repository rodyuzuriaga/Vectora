<p align="center">
    <a href="https://github.com/rodyuzuriaga/Vectora" target="_blank">
        <img width="80" src="./public/vectora.svg" alt="Vectora Logo">
    </a>
</p>

<h1 align="center">Vectora</h1>

<p align="center">
    Offline technical diagram studio and CLI exporter for Mermaid and PlantUML with 4x PNG, vector SVG, and PDF output without watermarks or Java.
</p>

<p align="center">
    <a href="https://github.com/rodyuzuriaga/Vectora/releases"><img src="https://img.shields.io/github/v/release/rodyuzuriaga/Vectora?color=18181b&include_prereleases&label=release&style=flat-square" alt="Release"></a>
    &nbsp;
    <a href="https://www.typescriptlang.org"><img src="https://img.shields.io/badge/TypeScript-5.7-3178c6?style=flat-square" alt="TypeScript"></a>
    &nbsp;
    <a href="https://v2.tauri.app"><img src="https://img.shields.io/badge/Tauri-v2-47b3d9?style=flat-square" alt="Tauri v2"></a>
    &nbsp;
    <a href="https://github.com/rodyuzuriaga/Vectora/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/rodyuzuriaga/Vectora/ci.yml?branch=main&style=flat-square&label=ci" alt="CI Status"></a>
    &nbsp;
    <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-f4f4f5?style=flat-square" alt="MIT License"></a>
</p>

<br>

## Overview

Vectora is a local diagramming workspace built for engineers, researchers, and students who want clean UML and architecture exports without subscriptions, watermarks, browser lock in, or a local JVM installation. It renders Mermaid natively offline and includes a built in PlantUML (`@startuml`) transpiler for sequence, class, and state diagrams.

## Capabilities

| Capability | Details |
| :--- | :--- |
| Offline Rendering | Renders Mermaid v11 diagrams completely locally with zero remote servers. |
| PlantUML Transpiler | Automatically detects `@startuml` blocks and transpiles sequence, class, and state diagrams into Mermaid syntax without Java or Graphviz. |
| Editorial Themes | Four calibrated canvas themes: Obsidian, Vellum, Blueprint, and Archival. |
| Clean Export Suite | One click export to vector SVG, 4x Retina PNG (solid or transparent), PDF print output, and clipboard PNG copy. |
| Multi Document Workspace | Local auto saved tabs, drag and drop file import (`.mmd`, `.puml`, `.txt`), 7 starter templates, and interactive zoom and pan canvas. |
| Command Line Interface | Validate diagrams in CI pipelines or transpile PlantUML files from the terminal with `vectora check` and `vectora transpile`. |

## Quick Start

### Web Studio (Local)

```bash
npm ci
npm run dev
```

### CLI Usage

```bash
npm run build:cli
node dist-cli/index.js transpile diagram.puml -o diagram.mmd
node dist-cli/index.js check diagram.mmd
```

### Verification

```bash
npm run build
npm run test:unit
npm run test:e2e
```

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Ctrl+S` / `Cmd+S` | Export vector SVG |
| `Ctrl+E` / `Cmd+E` | Export 4x PNG |
| `Tab` | Insert two space indent in editor |

## License

MIT License. See [LICENSE](./LICENSE) for details.

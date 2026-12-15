---
name: swift-profile-init
description: "Scans a Swift/iOS repository to draft and update its local Project Profile."
disable-model-invocation: true
metadata:
  version: "2.0.0"
---

# Swift Profile Init (`$swift-profile-init`)

Generates or updates a compact `profile.md` capturing build systems, `ios_min`, Swift concurrency settings, architectural zones (`BDUI`, `Native SwiftUI`, `UIKit Hybrid`), `shared_ui_roots`, and linters so every `swift-super-review` skill starts Phase 0 with verified project facts.

All other `swift-super-review` skills still run zero-config without a profile, but a verified `profile.md` accelerates Phase 0 and locks target, zone, and reuse boundaries deterministically.

## Hard Guardrails

- **Default zero-footprint path:** write to `~/.codex/swift-craft/<project-slug>/profile.md`, resolved via exact project lookup + `git-common-dir` `SHA-256` per [project-memory.md](references/shared/project-memory.md). Leave zero files and zero `.gitignore` edits inside the work repository.
- **Explicit `--in-repo` opt-in:** write `.super-review/profile.md` inside the work repository **only** when the user explicitly passes `--in-repo` and confirms the exact draft. Never stage or commit it.
- **Read-only scanning & approval gate:** never modify application code, build manifests, linter configs, `AGENTS.md`, or `.gitignore`, and never run builds or install dependencies. Preview the full Russian draft (or diff against an existing `profile.md`) and write **only** after explicit user approval (`да / правки / отмена`).
- **Mandatory Russian user output:** present all drafts, diffs, questions, and dialogue strictly in **Russian** (keeping Swift symbols, file paths, and config keys in English) unless the user explicitly asks for another language.

## Execution

1. If the user asks for help, briefly explain the default `~/.codex/swift-craft/<project-slug>/profile.md` path and the `--in-repo` `.super-review/profile.md` option in Russian, then stop.
2. Resolve `<project-slug>` and the write target per [project-memory.md](references/shared/project-memory.md), then execute [workflow.md](references/workflow.md) using [phase0-profile.md](references/shared/phase0-profile.md) and [version-gates.md](references/shared/version-gates.md).
3. Format the compact draft per [profile-template.md](assets/profile-template.md), present it in Russian with exact source files and any `unknown` fields, and wait for explicit approval before writing.

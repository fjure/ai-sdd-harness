## Why

Synchrone Adapter kennen keinen Abbruch.

## What Changes

Agent, Modell, Rolle, Auftrag und Umgebung trennen und Fähigkeiten vor dem asynchronen Lauf prüfen.

## Capabilities

### New Capabilities
- `prepare-agent-runtime` – Agentenlauf vorbereiten

## Impact

Lokaler Workflow und Regressionstests. Externe Ausführung und produktive Identitäten bleiben ausgeschlossen.

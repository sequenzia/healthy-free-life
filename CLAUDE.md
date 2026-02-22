# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Healthy Free Life — a health/wellness web application. This is a greenfield project; no framework or source code has been established yet.

## Tooling Context

- **Deployment target:** Vercel
- **Testing:** Playwright (browser testing via MCP plugin)
- **Language:** TypeScript (LSP plugin enabled)
- **`.gitignore` hints:** Astro (`.astro/`), Next.js (`.next/`, `out/`), Node.js (`node_modules/`, `dist/`)
- **Documentation:** Context7 MCP server enabled for fetching latest library docs

## Enabled Claude Plugins

- `frontend-design` — for building UI components/pages
- `typescript-lsp` — for type checking and IDE features
- `playwright` — for browser automation and testing
- `vercel` — for deployment

## Conventions

- Use Conventional Commits: `type(scope): description`
- Fetch latest docs via Context7 before implementing with external libraries

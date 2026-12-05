# linzer-examples-ffapp-shared

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

Shared Contracts, Design Tokens, Typed API Client, Client Core & Web UI Design System for **Linzer Examples Full Featured Application** (**Linzer Hub**).

Orchestrated by [`linzer-examples-ffapp`](https://github.com/orlinzer/linzer-examples-ffapp) — see the [Usage & Getting Started Guide](https://github.com/orlinzer/linzer-examples-ffapp/blob/dev/docs/usage/README.md).

---

## Package Layers (`ADR-005`)

Strict unidirectional dependency rules enforced via `dependency-cruiser` (`.dependency-cruiser.cjs`):

| Layer      | Package             | Module Format | Role                                                                                     |
| ---------- | ------------------- | ------------- | ---------------------------------------------------------------------------------------- |
| `Layer 0`  | `@ffapp/contracts`  | Dual ESM+CJS  | Zero internal deps — Zod schemas, health/meta/config DTOs & RFC 9457 types               |
| `Layer 1a` | `@ffapp/tokens`     | ESM           | Design tokens (`CSS` custom properties + React Native theme helper `@ffapp/tokens/rn`)   |
| `Layer 1b` | `@ffapp/api-client` | ESM           | Typed `openapi-fetch` client + RFC 9457 error parser + generated OpenAPI types           |
| `Layer 2`  | `@ffapp/core`       | ESM           | EN/HE i18n catalog & RTL helper, privacy consent store, offline outbox store, query keys |
| `Layer 3`  | `@ffapp/ui-web`     | ESM           | Shared React web UI primitives & `SystemStatusDashboard`                                 |

---

## Prerequisites

- **Node.js `24` LTS** & **npm**

---

## Usage & Scripts

```sh
# Install dependencies across all 5 workspaces
npm ci

# Build all packages in layer order (contracts -> tokens -> api-client -> core -> ui-web)
npm run build

# Run full verification (build + typecheck + depcruise boundary check + Vitest)
npm run verify

# Individual checks
npm run typecheck
npm run lint:boundaries
npm test
```

### Regenerating OpenAPI Types (`@ffapp/api-client`)

When `../linzer-examples-ffapp-gw/openapi.json` changes:

```sh
npm run codegen -w @ffapp/api-client
npm run verify
```

---

## License

This repository is licensed under the [MIT License](./LICENSE).

# Technology Stack

Atacama is built using bleeding-edge technologies to guarantee maximum performance and developer experience. The stack is strictly divided into Frontend, Desktop Runtime, and Download Engine.

## Frontend

The user interface is powered by SvelteKit, strictly utilizing modern paradigms:

- **Framework:** SvelteKit 2
- **UI Engine:** Svelte 5 (Runes Mode exclusively)
- **Language:** TypeScript (Strict typing enforced)
- **Styling:** Tailwind CSS 4 (Utility-first styling, no ad-hoc CSS files except for root variables)

## Desktop Runtime

- **Framework:** Tauri v2
- **Language:** Rust (Backend logic, RPC management, and Sidecar spawning)
- **Benefits:** Extreme lightweight binary sizes (no Chromium/Node.js bundle) and near-zero idle memory footprint.

## Download Engine

- **Engine:** Aria2
- **Communication:** JSON-RPC (WebSocket / HTTP RPC protocols)
- **Deployment:** Handled natively as a Tauri Sidecar (`externalBin`).

## Assets & Styling

- **Typography:** Dynamic CSS variables (Tailwind 4 `@theme`) allowing custom fonts (defaults to system/Plus Jakarta Sans).
- **Icons:** Minimalist typographic text-based icons and pure CSS. `@fortawesome/fontawesome-free` is retained only selectively for specific legacy components.
- **Design System:** We employ the **Atacama Interactive Design** system, which features minimalist flat surfaces, fluid morphing shapes (`atacama-shape-morph`), and elegant glassmorphism. For a comprehensive guide on our design philosophy, Monet color palette, and proprietary CSS classes, please refer to the [DESIGN.md](./DESIGN.md) document.

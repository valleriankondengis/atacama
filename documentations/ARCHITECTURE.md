# Application Architecture

Atacama utilizes a hybrid architecture, bridging a modern web frontend with a high-performance native backend through Tauri.

## High-Level Flow

```text
User Interface (SvelteKit)
       │
       ▼  (Tauri IPC)
Tauri Rust Backend
       │
       ▼  (Tauri Shell Plugin)
Aria2 Process Sidecar
       │
       ▼  (JSON-RPC / WebSockets)
Download Engine Core
```

## 1. Frontend Layer (SvelteKit)

The frontend handles all state rendering and user interactions. Instead of doing heavy lifting, it delegates filesystem operations and process management to Tauri commands.

- **RPC Client (`src/lib/services/aria2.ts`)**: This module contains the direct logic to communicate with the Aria2 JSON-RPC server (sending URLs, pausing, fetching progress).
- **Global State (`src/lib/state/appState.svelte.ts`)**: Svelte 5 runes (`$state()`) are used here to hold the active task list. The RPC client pushes data into this state, and the Svelte UI components react instantly to these changes.

## 2. Tauri IPC Layer (Rust)

The `src-tauri/src/commands/` module acts as the glue. The commands are registered in `lib.rs` and expose specific capabilities to SvelteKit via `#[tauri::command]`:

- Managing Aria2 configurations (`aria2.conf`).
- Spawning the Aria2 binary using Tauri's Sidecar API.
- Handling OS-level file opening (`explorer`, `open`, `xdg-open`).
- Managing safe and zero-footprint deletions (moving files to the system trash via `move_to_trash`).
- Securely copying, isolating, and managing privacy-focused session cookies (`cookies.txt`) in an internal AppData sandbox.

## 3. The Aria2 Sidecar

Aria2 is not bundled haphazardly; it is integrated as a Tauri **Sidecar** (`externalBin`).

- When the app is built, Tauri intelligently injects only the executable that matches the target OS (e.g., `.exe` for Windows).
- When the app launches, Tauri securely spawns the sidecar as a background child process.
- The Sidecar listens on a local port (default 6800), waiting for JSON-RPC commands from the Frontend.

## 4. State Management

Aria2 handles download sessions autonomously. It constantly writes to a `session.txt` file and a `dht.dat` file in the user's `AppData` directory. If the frontend crashes or is closed, the Rust backend gracefully kills the Aria2 child process, guaranteeing no orphan background processes are left running.

## 5. Plugin Architecture

Plugins in Atacama run directly in the SvelteKit browser environment without sandboxing. This provides unrestricted access to the DOM and global `window.AtacamaAPI`.

- **Dynamic Routing**: Plugins can inject full-screen custom UI views into the application using the `registerPageView` API. SvelteKit handles this dynamically by routing to `src/routes/plugin/[id]/+page.svelte` and utilizing `use:injectHtml` to render the plugin's raw HTML payload.
- **Lifecycle Optimization**: To prevent memory leaks in single-page applications (SPA), plugin views utilize declarative lifecycle hooks (`onMount` and `onUnmount`), allowing the plugin's core JavaScript (`index.js`) to attach event listeners efficiently without executing redundant `<script>` tags upon navigation.

## 6. Torrent Download Flow & Zero-Footprint Management

Atacama implements a highly custom Torrent tracking flow to ensure a clean UI and zero background orphans.

- **Metadata Resolution (`src/lib/services/torrent.ts`)**:
  When a magnet link is added, Aria2 initially creates a `[METADATA]` task. `torrent.ts` intercepts this, extracts the display name (`dn`) from the magnet URL, and seamlessly updates the UI to show `Fetching metadata...` along with the actual torrent name. It also handles custom tracker injection (`bt-tracker`) natively.
- **Zero-Footprint Lifecycle (`src/lib/services/aria2.ts`)**:
  Unlike traditional clients that keep stopped or finished torrents lingering in the daemon (causing orphan memory usage), Atacama implements a "Zero-Footprint" policy. When a task is fully stopped or finished, it is completely `forceRemove`'d from the Aria2 memory space.
- **Metadata Persistence**:
  Before a task is purged from Aria2, `aria2.ts` extracts the entire rich JSON payload and stores it inside `localStorage` (`atacama_custom_finished_tasks`). This allows the `InfoCard` to still read Peers, Trackers, and Hash information for finished downloads without keeping the daemon burdened.

# Atacama Plugin API Reference

The Atacama Plugin API is exposed globally via the `window.AtacamaAPI` object. This document details the complete set of methods, properties, and hooks available to developers.

> [!CAUTION]
> **Severe Security Implication**
> Atacama uses a **Direct Injection** architecture. Plugins have unrestricted access to the application's DOM, API, and Tauri filesystem backend. Users should be warned never to install plugins from untrusted sources, as plugins can read API keys, steal session data, or wipe hard drives via `system.executePluginBinary`.

---

## 📊 State API (`AtacamaAPI.state`)

Provides safe, read-only getters to access Atacama's global application state (`appState.svelte.ts`).

- `activeTasks`: Array of currently active Aria2 download tasks.
- `waitingTasks`: Array of tasks waiting in the queue.
- `finishedTasks`: Array of completed or failed tasks.
- `isConnected`: Boolean indicating if the Aria2 JSON-RPC connection is alive.
- `isAddModalOpen`: Boolean indicating if the Add Download modal is currently visible.
- `addModalUrl`: String holding the pre-filled URL passed to the Add Modal.

```javascript
const activeCount = window.AtacamaAPI.state.activeTasks.length;
```

---

## 🚀 Services API (`AtacamaAPI.services`)

Exposes direct bindings to the internal Aria2 daemon for managing downloads.

### `download(url: string, options?: object): Promise<string | null>`

Sends a URL to the Aria2 engine. You can pass Aria2-specific headers or custom output filenames via the `options` object (e.g., `{ header: ['User-Agent: Mozilla'], out: 'file.mp4' }`). Returns the task GID.

### `pause(gid: string): Promise<void>`

Pauses an active task by its GID.

### `resume(gid: string): Promise<void>`

Resumes a paused task by its GID.

### `remove(gid: string): Promise<void>`

Force-removes a task and deletes its temporary `.aria2` files. Due to Atacama's **Zero-Footprint Architecture**, calling `remove` or stopping a finished task will completely wipe it from the Aria2 memory space. However, Atacama's internal wrapper will intercept this and persist the rich metadata (Peers, Trackers, InfoHash) to `localStorage` before destruction, allowing the UI to retain the history smoothly.

---

## 📡 Events API (`AtacamaAPI.events`)

A dedicated Event Emitter implementation for cross-plugin and system communication.

- `on(eventName: string, callback: Function)`: Subscribes to an event.
- `off(eventName: string, callback: Function)`: Unsubscribes from an event.
- `emit(eventName: string, data?: any)`: Dispatches a custom event to all plugins.

**Built-in System Events:**

- `'download_complete'`: Fired when a task completes. Data contains the task metadata.
- `'download_error'`: Fired when a task fails. Data contains the task metadata.
- `'deep_link'`: Fired when the OS redirects to the application via `atacama://` protocol. Data contains the full URL string. Useful for OAuth2 callbacks.

---

## ⚙️ System API (`AtacamaAPI.system`)

Provides access to application metadata, filesystem operations, and process spawning.

### Hardware & OS Info

- `getOsInfo(): Promise<any>`: Returns OS and architecture details.
- `getHardwareInfo(): Promise<any>`: Returns detailed hardware specifications (GPU, CPU, RAM) useful for scaling FFmpeg thread limits (Windows only).

### File & Directory Management

- `getDownloadsDir(): Promise<string>`: Returns the absolute path to the user's currently configured download directory (uses forward slashes `/`).
- `deleteFile(path: string): Promise<void>`: Moves a file to the system trash.
- `renameFile(oldPath: string, newPath: string): Promise<void>`: Renames or moves a file.
- `moveToTrash(filePath: string): Promise<void>`: Moves a file to the system trash.
- `openUrl(url: string): Promise<void>`: Opens a URL in the user's default external browser.

### Binary Execution & Background Servers

- `executePluginBinary(pluginId: string, binaryName: string, args: string[]): Promise<any>`: Executes a bundled binary synchronously and returns stdout/stderr.
- `spawnPluginBinary(pluginId: string, binaryName: string, args: string[], onOutput: (output: any) => void): Promise<number>`: Spawns a binary asynchronously and streams its output.
- `startLocalServer(port: number, onMessage: (msg: string) => void): Promise<void>`: Spawns a background TCP listener in Rust on `127.0.0.1:{port}`. Listens for incoming HTTP requests and passes the raw HTTP string payload to your callback. Perfect for bridging Atacama with Browser Extensions.

### Plugin Configuration & I/O

- `readPluginConfig(pluginId: string): Promise<any>`: Reads the JSON configuration for the plugin.
- `savePluginConfig(pluginId: string, config: any): Promise<void>`: Saves the JSON configuration to disk.
- `readPluginManifest(pluginId: string): Promise<any>`: Reads the plugin's `manifest.json`.
- `savePluginFile(pluginId: string, filename: string, bytes: number[]): Promise<void>`: Saves raw bytes into the plugin's directory.
- `savePluginFileBase64(pluginId: string, filename: string, base64Data: string): Promise<void>`: Writes base64 binary data to the plugin's directory.
- `getPluginAssetUrl(pluginId: string, fileName: string): Promise<string>`: Returns an `asset://` protocol URL resolving to a file inside your plugin's directory.
- `writeGlobalCookieFile(content: string): Promise<void>`: Writes the global `cookies.txt` file used by Aria2 for authenticated downloads.

### Task Management

- `waitForTask(gid: string): Promise<any>`: Polls Aria2 until a task GID reaches `complete`, `error`, or `removed`. Always verify the final status!
- `addPostProcessingTask(task: any)`: Adds a "Virtual Task" to the UI for tracking FFmpeg progress.
- `updatePostProcessingTask(gid: string, updateFn: (task: any) => void)`: Updates a virtual task.
- `removePostProcessingTask(gid: string)`: Removes a virtual task.
- `addFinishedTask(task: any)`: Inserts a custom task directly into the Finished history UI.

### `openPluginSettings(pluginId: string, pluginPath: string, settingsFileName: string)`

Opens a centered overlay modal dynamically injecting your `settings.html` into the DOM.

---

## 🧩 UI Hook API (`AtacamaAPI.ui`)

Allows you to inject custom Svelte components, pages, or intercept URLs.

### `registerPageView(pluginId: string, iconClass: string, tooltip: string, html: string, options?: object)`

Registers a full-page custom dashboard view (`/plugin/[id]`) and adds an icon to the Sidebar. `options` can include `onMount(container)` and `onUnmount()` hooks.

### `registerHook(slotName: string, renderCallback: Function)`

Injects content into a named slot (e.g., `'sidebar_bottom'`).

### `getHooks(slotName: string): Function[]`

Returns all registered hooks for a given slot.

### URL Interceptors

- `registerUrlInterceptor(regex: RegExp, handler: Function)`: Registers a global clipboard/input URL interceptor. If a user pastes a URL matching the regex, your handler fires instead of Aria2.
- `interceptUrl(url: string): boolean`: Internally called by Atacama to check against interceptors.

### Dialogs & Cleanup

- `showConfirmDialog(title: string, message: string): Promise<boolean>`: Spawns the native Atacama Confirm modal and resolves with the user's choice.
- `openAddModal(url?: string)`: Programmatically opens the "Add Download" modal. If a URL is provided, it automatically pre-fills the input field.
- `onClosePluginSettings(cleanupFn: Function)`: Registers a cleanup function that fires when the user closes your plugin's Settings modal.

### Icon Utilities

- `createIconHtml(iconUrlOrClass: string, classes?: string): string`: Intelligently generates the optimal HTML (SVG masks, `<img>`, or `<i>`) for rendering icons.
- `createSvgMaskHtml(iconUrl: string, classes?: string): string`: Generates a CSS mask `<div>` for SVGs to match dynamic theme colors.

### Native Component Instantiation

These allow you to mount native Svelte components inside your raw `settings.html` pages:

- `createCustomDropdown(targetEl: HTMLElement, options: {value: string, label: string}[], initialValue: string, onChange?: (val: string) => void)`
- `createCustomNumberInput(targetEl: HTMLElement, initialValue: string | number, options?: object, onChange?: (val: string | number) => void)`

---

## 🎨 Theme API (`AtacamaAPI.theme`)

Allows you to dynamically alter the look and feel of the entire application.

### `setPrimaryColor(hexColor: string, foregroundColor?: string)`

The most powerful theme method. It automatically generates a full 11-shade palette (from 50 to 950) based on a single HEX color using modern CSS `color-mix()`.

```javascript
window.AtacamaAPI.theme.setPrimaryColor('#8b5cf6', 'white');
```

### `setPrimaryPalette(palette: Record<number, string>)`

Allows granular control over every shade of the primary color. You must provide an object mapping shades (50-950) to color values.

### `setVariable(name: string, value: string)`

A low-level utility to manually set any CSS variable on the document root.

### `injectCSS(id: string, css: string)`

Injects raw CSS rules into the document inside a unique `<style id="...">` tag.

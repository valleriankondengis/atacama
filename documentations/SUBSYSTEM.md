# Aria2 Subsystem

The core of Atacama's downloading power relies on the `aria2c` binary. Rather than forcing users to install dependencies, Atacama bundles and manages this binary entirely on its own.

## The Sidecar Approach

Atacama utilizes Tauri's **Sidecar** architecture. The compiled binaries are stored in `src-tauri/bin/` and named according to OS target triples (e.g., `aria2c-x86_64-pc-windows-msvc.exe`). When Tauri builds the application, it selectively bundles _only_ the binary matching the target OS.

## Runtime Management

1. **Startup:** On initialization, `src-tauri/src/commands/aria2.rs` executes `app.shell().sidecar("aria2c")`.
2. **Data Directory:** The engine runs strictly within the OS's safe AppData directory.
   - **Config:** `aria2.conf`
   - **Session:** `session.txt` (Saves active downloads every 60 seconds).
   - **DHT:** `dht.dat` (Tracks Torrent nodes).
3. **Daemon Mode & RPC Interface:** Aria2 is launched as a headless daemon process (`enable-rpc=true`). The connection is maintained via JSON-RPC (over HTTP/WebSocket), meaning all commands (pause, resume, add URI) are sent silently via RPC.
4. **Shutdown:** When the user closes Atacama, the Rust backend explicitly triggers a `child.kill()` command to prevent zombie processes from consuming system resources in the background.

## Default Configuration

When initialized for the first time, Atacama writes a highly optimized default `aria2.conf` configuration. It features:

- RPC listening on port 6800.
- `max-concurrent-downloads=5`
- `split=16` and `max-connection-per-server=16` for maximum speed.
- Fully enabled DHT, IPv6, and Async DNS.
- **Zero-Bloat Tracker Policy:** No hardcoded or auto-fetched trackers. Users have full autonomy to manually input their preferred trackers, ensuring maximum privacy and immunity from external repository failures (link rot).

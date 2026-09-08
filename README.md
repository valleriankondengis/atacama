# Atacama

[![SvelteKit](https://img.shields.io/badge/SvelteKit-2-ff3e00?logo=svelte)](https://kit.svelte.dev)
[![Tauri](https://img.shields.io/badge/Tauri-2-24c8db?logo=tauri)](https://v2.tauri.app/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-38b2ac?logo=tailwindcss)](https://tailwindcss.com/)
[![Aria2](https://img.shields.io/badge/Engine-Aria2-000000)](https://aria2.github.io/)

Atacama is fast, lightweight, modular and beautiful desktop download manager.

By bridging the extreme performance of the **Aria2 download engine** with a native **Rust/Tauri** backend and a sleek, beautiful **Svelte 5** frontend design, Atacama offers a premium downloading experience with a modular and extensible feature set.

---

## 📸 Screenshots

### Add Download Page

![Add Download Page](screenshots/Screenshot%202026-09-08%20222305.png)

### Downloads Page

![Downloads Page](screenshots/Screenshot%202026-09-08%20222350.png)

### Finished Page

![Finished Page](screenshots/Screenshot%202026-09-08%20222521.png)

### About Page

![About Page](screenshots/Screenshot%202026-09-08%20222537.png)

### Settings Page

#### General

![Settings - General](screenshots/Screenshot%202026-09-08%20222549.png)

#### Connection

![Settings - Connection](screenshots/Screenshot%202026-09-08%20222605.png)

#### Torrent

![Settings - Torrent](screenshots/Screenshot%202026-09-08%20222622.png)

#### Advanced

![Settings - Advanced](screenshots/Screenshot%202026-09-08%20222639.png)

#### Plugins

![Settings - Plugins](screenshots/Screenshot%202026-09-08%20222656.png)

### Security Warning

![Security Warning](screenshots/Screenshot%202026-09-08%20222715.png)


---

## 📚 Documentation Index

To keep our repository clean, we have extensively documented every aspect of Atacama's architecture, features, and guidelines in the `documentations/` folder. Please select a topic below to learn more:

### Overview & Capabilities

- [✨ Features](documentations/FEATURES.md) - Discover all supported protocols, download engine capabilities, and UI features.
- [🛠️ Tech Stack](documentations/TECHSTACK.md) - Learn about the modern frameworks and libraries powering Atacama.

### Architecture & Design

- [🏗️ Architecture Flow](documentations/ARCHITECTURE.md) - Understand how Svelte, Tauri, and Aria2 communicate securely via JSON-RPC.
- [⚙️ Subsystem (Aria2)](documentations/SUBSYSTEM.md) - Deep dive into how the embedded Aria2 engine runs as a sidecar process.
- [📂 Project Structure](documentations/STRUCTURE.md) - A high-level map of the codebase routing and component locations.

### Development & Guidelines

- [💻 Codebase Rules](documentations/CODEBASE.md) - Mandatory styling, accessibility (a11y), and TypeScript rules for the project.
- [🚀 Building & Compiling](documentations/BUILD.md) - How to compile the Rust binary, spin up dev mode, and generate OS-level icons.
- [🤝 Contributing](documentations/CONTRIBUTING.md) - How to run linting/checks and submit your Pull Requests to the repository.
- [🙏 Credits](documentations/CREDITS.md) - Open-source acknowledgements for Svelte, Tauri, and Aria2.

### Extensibility & Plugins

- [🧩 Plugin System](documentations/PLUGINS.md) - Guide on how to build and install UI and Theme plugins for Atacama.
- [🔌 API Reference](documentations/API.md) - Documentation for the global `AtacamaAPI` available to plugin developers.

---

### Prerequisites

Because this is a Tauri native application, `npm install` alone is **NOT** enough. You must prepare your system for Rust and C++ compilation:

1. **Node.js**: v20 or later.
2. **Rust**: The latest stable Rust toolchain (install via `rustup`).
3. **OS-Specific Build Tools**:
   - **Windows**: You MUST install the [Visual Studio C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) and the Windows SDK. Ensure your Rust toolchain is set to `stable-x86_64-pc-windows-msvc`. Failure to do this will result in DLL linking errors (e.g., missing `WebView2Loader.dll`).
   - **macOS**: Install Xcode Command Line Tools (`xcode-select --install`).
   - **Linux**: You must install `webkit2gtk-4.1` and build essentials depending on your distribution.
     <details>
     <summary><strong>Debian / Ubuntu</strong></summary>

     ```bash
     sudo apt update
     sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget file libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev
     ```

     </details>

     <details>
     <summary><strong>Arch Linux</strong></summary>

     ```bash
     sudo pacman -Syu
     sudo pacman -S --needed webkit2gtk-4.1 base-devel curl wget file openssl appmenu-gtk-module libappindicator-gtk3 librsvg xdotool
     ```

     </details>

     <details>
     <summary><strong>Fedora</strong></summary>

     ```bash
     sudo dnf check-update
     sudo dnf install webkit2gtk4.1-devel openssl-devel curl wget file libappindicator-gtk3-devel librsvg2-devel libxdo-devel
     sudo dnf group install "c-development"
     ```

     </details>

     <details>
     <summary><strong>Gentoo</strong></summary>

     ```bash
     sudo emerge --ask net-libs/webkit-gtk:4.1 dev-libs/libayatana-appindicator net-misc/curl net-misc/wget sys-apps/file
     ```

     </details>

     <details>
     <summary><strong>OSTree</strong></summary>

     ```bash
     sudo rpm-ostree install webkit2gtk4.1-devel openssl-devel curl wget file libappindicator-gtk3-devel librsvg2-devel libxdo-devel gcc gcc-c++ make
     sudo systemctl reboot
     ```

     </details>

     <details>
     <summary><strong>openSUSE</strong></summary>

     ```bash
     sudo zypper up
     sudo zypper in webkit2gtk3-devel libopenssl-devel curl wget file libappindicator3-1 librsvg-devel
     sudo zypper in -t pattern devel_basis
     ```

     </details>

     <details>
     <summary><strong>Alpine</strong></summary>

     ```bash
     sudo apk add build-base webkit2gtk-4.1-dev curl wget file openssl libayatana-appindicator-dev librsvg
     ```

     </details>

   > For more detailed or up-to-date instructions, please refer to the [Official Tauri v2 Prerequisites Documentation](https://v2.tauri.app/start/prerequisites/).

---

### Quick Start

Want to try it out immediately? Ensure you have fulfilled the prerequisites above, then run:

1. **Clone the repository:**

   ```bash
   git clone https://github.com/valleriankondengis/atacama.git
   ```

2. **Navigate into the directory:**

   ```bash
   cd atacama
   ```

3. **Install the dependencies:**
   _(You can also use `pnpm`, `yarn`, or `bun`)_

   ```bash
   npm install
   ```

4. **Start the development server:**
   ```bash
   npm run tauri dev
   ```

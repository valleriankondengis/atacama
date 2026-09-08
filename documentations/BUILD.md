# Building & Compiling

This guide explains how to compile and build Atacama for your operating system. Because Atacama is built on SvelteKit and Tauri, the build process requires Node.js and Rust.

## Prerequisites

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

4. **Sidecar Binaries**: Atacama relies on `aria2c` binaries. We store these natively in `src-tauri/bin/`. They are tracked by Git, so upon cloning, they will already be present and no manual binary download is needed!

## Development Mode

To spin up the SvelteKit frontend alongside the Tauri backend in watch mode:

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

> [!NOTE]
> Vite is configured to ignore the `src-tauri` folder to prevent `EBUSY` file locking errors on Windows.

## The Icon Workflow

Atacama maintains strict separation between web frontend icons and compiled OS-level desktop icons. To generate application icons properly:

1. **Prepare Master Logo**: Create a high-resolution, square logo with a transparent background (e.g., `1024x1024.png`). Name this file `master-logo.png` and place it in the root folder (or wherever convenient).
2. **Frontend Icon**: Copy that file into `static/favicon.png`. This handles the SvelteKit frontend rendering.
3. **OS Desktop Icons**: Run the official Tauri generator:
   ```bash
   npm run tauri icon master-logo.png
   ```
   _This command will slice, optimize, and generate all required `.ico`, `.icns`, and `.png` files, placing them automatically into the `src-tauri/icons/` directory. Do not place icons in `src-tauri` manually._

## Compiling for Production

To build the final standalone binary or installer (e.g., `.msi`, `.exe`, `.dmg`, `.AppImage`):

```bash
npm run tauri build
```

### Optimizations

The production build is explicitly optimized for minimal size. The `Cargo.toml` is configured with:

- `lto = true` (Link-Time Optimization)
- `opt-level = "s"` (Optimize for size)
- `strip = true` (Strips debug symbols)

This guarantees your final binary is extremely lightweight compared to Electron-based alternatives.

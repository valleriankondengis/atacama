# Atacama Plugin System Guide

Atacama features a lightweight, flexible, and powerful Plugin System that allows developers to extend the application's functionality, customize the user interface, and hook into core events.

## How Plugins Work

Plugins in Atacama are simple JavaScript modules loaded dynamically at runtime. When a plugin is enabled, Atacama evaluates its `index.js` file within the application's context.

Because plugins run directly in the application's window, they have access to the global `window.AtacamaAPI` object, which provides safe, structured methods to interact with the app.

## Plugin Structure

A standard Atacama plugin consists of a folder containing two mandatory files:

```text
my-plugin/
├── manifest.json   # Plugin metadata and permissions
├── index.js        # The core plugin code
├── style.css       # Plugin specific styles (compiled Tailwind or standard CSS)
└── bin/            # (Optional) Bundled executables (e.g., aria2c.exe)
```

### 1. `manifest.json`

The manifest file tells Atacama about your plugin.

```json
{
	"id": "my-awesome-plugin",
	"name": "My Awesome Plugin",
	"version": "1.0.0",
	"description": "Does something amazing in Atacama.",
	"author": "Your Name",
	"main": "index.js",
	"icon": "icon.png",
	"permissions": ["ui", "theme", "events"]
}
```

- **id**: A unique identifier for your plugin. Use lowercase letters and hyphens.
- **name**: The display name shown in the Settings menu.
- **version**: Semantic versioning (e.g., 1.0.0).
- **icon**: _(Optional)_ The filename of an image (e.g., `icon.png`) located in your plugin folder. This will be displayed as a thumbnail in the main Plugins list and seamlessly injected into the header of your custom Settings Modal, enhancing your developer branding and aesthetics. If omitted, Atacama will fall back to a minimalist "EXT" typographic badge.
- **settingsUI**: _(Optional)_ The filename of an HTML file (e.g., `settings.html`) located in your plugin folder. If provided, Atacama will display a Settings (⚙️) button next to your plugin. Clicking it will spawn a native Modal Overlay and directly inject your HTML file into the DOM. This acts as a dedicated configuration panel for your plugin.

### Full-Page Plugin Dashboards vs Settings Modals

Atacama provides two different mechanisms for plugin User Interfaces:

1. **Settings Modal (`settingsUI` in manifest)**: A quick overlay modal perfect for configuring simple preferences, API keys, or basic toggles.
2. **Plugin Pages (`window.AtacamaAPI.ui.registerPageView`)**: A powerful API that lets your plugin inject a dedicated icon directly into the main application Sidebar. When clicked, it opens a full-screen, dedicated URL route (`/plugin/[id]`) rendering your custom HTML. This is ideal for complex plugins like analytics dashboards, media players, or bulk task managers. Use the `onMount` and `onUnmount` lifecycle hooks when registering your page to securely manage memory and event listeners.

- **permissions**: An array of API modules your plugin needs access to (e.g., `ui`, `theme`, `events`). _Note: Permissions are currently informational but will be enforced in future updates._

### 2. Bundled Binaries (`bin/`)

If your plugin requires executing external CLI tools (like FFmpeg or yt-dlp), you can bundle them by placing the `.exe` (or Linux/macOS equivalents) inside a `bin/` folder in your plugin directory.
You can then execute them natively via the `AtacamaAPI.system` API without worrying about system PATH variables.

### 3. Plugin Styling (`style.css`)

To maintain a secure and modular architecture, Atacama **does not** scan or compile plugin directories during its core application build. This means any custom CSS, specific Tailwind arbitrary values (like `w-[314px]`), or unique classes must be provided by the plugin itself.

Every plugin must include a `style.css` file.

- When your plugin is accessed via a Settings Modal (`settingsUI`) or a full Page View (`registerPageView`), Atacama **automatically injects** a `<link rel="stylesheet">` pointing to your `style.css`.
- **URL Interceptors & Dynamic DOM Injection:** If your plugin intercepts URLs and injects custom popup modals directly into the DOM via `index.js`, Atacama cannot automatically inject the CSS. You **must** manually fetch your asset URL and include the `<link>` tag in your HTML string, like this:

```javascript
const styleUrl =
	(await window.AtacamaAPI.system.getPluginAssetUrl('my-plugin', 'style.css')) + '?t=' + Date.now();
const modalHtml = `
    <link rel="stylesheet" href="${styleUrl}">
    <div id="my-modal" class="...">...</div>
`;
document.body.insertAdjacentHTML('beforeend', modalHtml);
```

### 4. `index.js`

This is where your code lives. It will be executed as soon as the plugin is loaded.

```javascript
// Ensure AtacamaAPI is available before executing
if (window.AtacamaAPI) {
	console.log('My awesome plugin has loaded!');

	// Example: Change the primary color
	window.AtacamaAPI.theme.setPrimaryColor('#10b981', 'white');
}
```

## Installing Plugins

### For Users

Users can install plugins by going to **Settings > Plugins** and clicking **Add Plugin**. They select the `manifest.json` file of the plugin, and Atacama automatically copies it to the application's AppData directory.

### For Developers (Testing)

While developing a plugin, you can manually place your plugin folder into Atacama's plugin directory:

- **Windows**: `C:\Users\<YourUsername>\AppData\Roaming\com.valleriankondengis.atacama\plugins\`
- **Linux**: `~/.config/com.valleriankondengis.atacama/plugins/`
- **macOS**: `~/Library/Application Support/com.valleriankondengis.atacama/plugins/`

After modifying your `index.js`, simply click **Save Settings** in the Atacama app to reload the window and apply your changes instantly.

## The Atacama API

To interact with the application, you use `window.AtacamaAPI`.

For a comprehensive list of all available methods, hooks, and theme variables, please refer to the [API Documentation](./API.md).

## Best Practices

> [!CAUTION]
> **Severe Security Implication**
> Atacama's plugin architecture uses **Direct Injection**. Plugins execute directly in the main application's window context with full, unrestricted access to the application's DOM, state, and `window.AtacamaAPI`.
>
> A malicious plugin has the power to:
>
> - Read or steal sensitive user data, API keys, and download histories.
> - Execute arbitrary native CLI binaries (like `rm -rf` or malware) silently via `AtacamaAPI.system.executePluginBinary`.
> - Destroy the application state or corrupt the local file system.
>
> **Users must be extremely careful and only install plugins from highly trusted developers. There is NO sandbox.**

1. **Clean Up**: If your plugin injects DOM elements or adds event listeners directly to the `window` or `document`, ensure you don't cause memory leaks. Use the `window.AtacamaAPI.ui.onClosePluginSettings()` hook to properly destroy Svelte components when the settings modal closes.
2. **Use the Theme API**: Do not hardcode colors in your injected CSS if possible. Use the `AtacamaAPI.theme` methods to ensure your plugin respects the user's color scheme and dark/light modes.
3. **Prefix CSS IDs/Classes**: When injecting `<style>` tags or DOM elements, prefix your IDs and classes with your plugin ID to avoid conflicting with Atacama's core styling (e.g., `id="my-plugin-container"`).
4. **Beware of Tailwind CSS Purging & Plugin CSS Independence**: Atacama's core app bundle includes standard Tailwind classes, but it will **not** compile your plugin's code. If you use custom CSS or arbitrary Tailwind classes in your plugin, you must compile your own `style.css` using the Tailwind CLI targeting your plugin's HTML/JS files, and bundle that `style.css` with your plugin. Atacama will inject your `style.css` into your plugin UI automatically (or manually if you are using dynamic popup injections).
5. **Beware of Aria2 Race Conditions & Task Verification**: When delegating downloads to Aria2, and then waiting for them using `AtacamaAPI.system.waitForTask(gid)`, **you must verify the final status**. If a user pauses your plugin's download in the UI and then attempts to restart it by using the plugin again, Aria2 will instantly reject the new task (because the file is locked by the paused task). This causes `waitForTask` to instantly resolve with an `error` state. If you execute heavy post-processing tasks (like FFmpeg) blindly after `waitForTask` without checking if the task was actually `complete`, you will attempt to remux an incomplete/corrupted file! Always verify `task.status === 'complete'` before proceeding.
6. **Cross-Platform Paths**: Always use forward slashes (`/`) for file paths in your plugin's JavaScript code. Atacama's APIs (like `getDownloadsDir()`) are normalized to return forward slashes, even on Windows. The underlying Rust backend handles converting these to backslashes when necessary for OS-level interactions (like opening file explorers or moving items to the trash). Mixing slashes or manually adding backslashes (`\`) will cause path resolution bugs.
7. **Icons & Styling**: Atacama natively bundles and preloads **Font Awesome 6 (Free)**. This means you can freely use standard `<i class="fa-solid fa-star"></i>` tags directly inside your `index.js` injected UI components without needing to load any external libraries. If you prefer to use a different icon library (e.g., Material Icons, Lucide) or custom web fonts for your `settings.html` modal, you are fully permitted to import them via standard `<link rel="stylesheet">` CDN tags inside your HTML file. **Warning on Custom UI Fonts:** If your plugin injects CSS to override the main application typography, be extremely careful **NOT** to target the `<i>` tag or elements with `[class*="fa"]` generically. Doing so will forcefully overwrite the Font Awesome font-family and break all application icons, turning them into empty squares. To completely replace the application's icons with a different icon font, you must inject your replacement logic comprehensively across all icon instances.
8. **Clean Up Temporary Files**: If your plugin delegates multiple sub-tasks to Aria2 (like downloading raw video, audio, and subtitles separately before muxing them with FFmpeg), ALWAYS ensure you use `AtacamaAPI.system.deleteFile` to clean up the temporary files after your post-processing is complete, or `renameFile` to save them. Failure to implement a cleanup routine will permanently bloat the user's hard drive with gigantic raw media chunks.
9. **Hardware Awareness**: Use `AtacamaAPI.system.getHardwareInfo()` to intelligently scale your plugin's resource usage. If your plugin performs heavy computation (like FFmpeg re-encoding), you can dynamically adjust the thread counts or warn the user about hardware limitations based on their actual CPU, GPU, VRAM, and RAM specifications.

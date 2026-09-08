use base64::{engine::general_purpose, Engine as _};
use tauri::{AppHandle, Emitter};

#[derive(Clone, serde::Serialize)]
pub struct ProcessOutput {
    stream: String,
    line: String,
}

#[tauri::command]
// Spawns a bundled plugin binary asynchronously and streams stdout/stderr back to the frontend.
pub async fn spawn_plugin_binary(
    app: tauri::AppHandle,
    plugin_id: String,
    binary_name: String,
    args: Vec<String>,
    on_output: tauri::ipc::Channel<ProcessOutput>,
) -> Result<i32, String> {
    use std::io::BufRead;
    let plugins_dir = get_plugins_dir(app.clone())?;
    let path = std::path::Path::new(&plugins_dir);

    let mut bin_path = path.join(&plugin_id).join("bin").join(&binary_name);

    // Auto-append OS-specific executable extensions
    #[cfg(target_os = "windows")]
    {
        if !bin_path.to_string_lossy().ends_with(".exe") {
            bin_path.set_extension("exe");
        }
    }

    if !bin_path.exists() {
        return Err(format!("Binary not found: {}", bin_path.display()));
    }

    let mut child = std::process::Command::new(bin_path)
        .args(args)
        .stdout(std::process::Stdio::piped())
        .stderr(std::process::Stdio::piped())
        .spawn()
        .map_err(|e| e.to_string())?;

    let stdout = child.stdout.take().unwrap();
    let stderr = child.stderr.take().unwrap();

    let on_output_clone = on_output.clone();
    let out_thread = std::thread::spawn(move || {
        let reader = std::io::BufReader::new(stdout);
        for line in reader.lines() {
            if let Ok(l) = line {
                let _ = on_output_clone.send(ProcessOutput {
                    stream: "stdout".into(),
                    line: l,
                });
            }
        }
    });

    let err_thread = std::thread::spawn(move || {
        let reader = std::io::BufReader::new(stderr);
        for line in reader.lines() {
            if let Ok(l) = line {
                let _ = on_output.send(ProcessOutput {
                    stream: "stderr".into(),
                    line: l,
                });
            }
        }
    });

    let _ = out_thread.join();
    let _ = err_thread.join();

    let status = child.wait().map_err(|e| e.to_string())?;
    Ok(status.code().unwrap_or(-1))
}

#[tauri::command]
// Executes a bundled plugin binary synchronously and returns the final payload output.
pub async fn execute_plugin_binary(
    app: tauri::AppHandle,
    plugin_id: String,
    binary_name: String,
    args: Vec<String>,
) -> Result<serde_json::Value, String> {
    let plugins_dir = get_plugins_dir(app.clone())?;
    let path = std::path::Path::new(&plugins_dir);

    let mut bin_path = path.join(&plugin_id).join("bin").join(&binary_name);

    #[cfg(target_os = "windows")]
    {
        if !bin_path.to_string_lossy().ends_with(".exe") {
            bin_path.set_extension("exe");
        }
    }

    if !bin_path.exists() {
        return Err(format!("Binary not found: {}", bin_path.display()));
    }

    let output = std::process::Command::new(bin_path)
        .args(args)
        .output()
        .map_err(|e| e.to_string())?;

    Ok(serde_json::json!({
        "stdout": String::from_utf8_lossy(&output.stdout).to_string(),
        "stderr": String::from_utf8_lossy(&output.stderr).to_string(),
        "code": output.status.code().unwrap_or(-1)
    }))
}

#[tauri::command]
// Returns the root plugin directory within the isolated AppData sandbox.
pub fn get_plugins_dir(app: AppHandle) -> Result<String, String> {
    use tauri::Manager;
    let app_data_dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    let plugins_dir = app_data_dir.join("plugins");
    
    if !plugins_dir.exists() {
        std::fs::create_dir_all(&plugins_dir)
            .map_err(|e| format!("Failed to create plugins directory: {}", e))?;
    }
    
    Ok(plugins_dir.display().to_string().replace("\\", "/"))
}

#[tauri::command]
// Scans the plugin directory and aggregates manifest data alongside current enable/disable states.
pub fn list_plugins(app: AppHandle) -> Result<serde_json::Value, String> {
    let plugins_dir = get_plugins_dir(app.clone())?;
    let path = std::path::Path::new(&plugins_dir);

    let state_file = path.join("plugins_state.json");
    let mut state: serde_json::Value = serde_json::json!({});
    
    if state_file.exists() {
        if let Ok(content) = std::fs::read_to_string(&state_file) {
            if let Ok(parsed) = serde_json::from_str(&content) {
                state = parsed;
            }
        }
    }

    let mut plugins = Vec::new();

    if let Ok(entries) = std::fs::read_dir(path) {
        for entry in entries.flatten() {
            if let Ok(file_type) = entry.file_type() {
                if file_type.is_dir() {
                    let manifest_path = entry.path().join("manifest.json");
                    if manifest_path.exists() {
                        if let Ok(content) = std::fs::read_to_string(&manifest_path) {
                            if let Ok(mut manifest) =
                                serde_json::from_str::<serde_json::Value>(&content)
                            {
                                let id = manifest["id"].as_str().unwrap_or("").to_string();
                                let enabled =
                                    state.get(&id).and_then(|v| v.as_bool()).unwrap_or(false);

                                if let Some(obj) = manifest.as_object_mut() {
                                    obj.insert("enabled".to_string(), serde_json::json!(enabled));
                                    obj.insert(
                                        "path".to_string(),
                                        serde_json::json!(entry
                                            .path()
                                            .display()
                                            .to_string()
                                            .replace("\\", "/")),
                                    );
                                    plugins.push(manifest);
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    Ok(serde_json::json!(plugins))
}

#[tauri::command]
// Recursively copies a plugin directory into the internal AppData sandbox.
pub fn import_plugin(app: AppHandle, source_path: String) -> Result<String, String> {
    let source = std::path::Path::new(&source_path);
    if !source.exists() || !source.is_dir() {
        return Err("Invalid source path or not a directory".into());
    }

    let manifest_path = source.join("manifest.json");
    if !manifest_path.exists() {
        return Err("Not a valid plugin: missing manifest.json".into());
    }

    let plugins_dir = get_plugins_dir(app.clone())?;
    let dest_dir = std::path::Path::new(&plugins_dir).join(source.file_name().unwrap_or_default());

    fn copy_dir_all(
        src: impl AsRef<std::path::Path>,
        dst: impl AsRef<std::path::Path>,
    ) -> std::io::Result<()> {
        std::fs::create_dir_all(&dst)?;
        for entry in std::fs::read_dir(src)? {
            let entry = entry?;
            let ty = entry.file_type()?;
            if ty.is_dir() {
                copy_dir_all(entry.path(), dst.as_ref().join(entry.file_name()))?;
            } else {
                std::fs::copy(entry.path(), dst.as_ref().join(entry.file_name()))?;
            }
        }
        Ok(())
    }

    copy_dir_all(source, &dest_dir).map_err(|e| format!("Failed to copy plugin: {}", e))?;

    Ok("Plugin imported successfully".into())
}

#[tauri::command]
// Removes a plugin entirely from the system payload based on its manifest ID.
pub fn delete_plugin(app: AppHandle, id: String) -> Result<(), String> {
    let plugins_dir = get_plugins_dir(app.clone())?;
    let path = std::path::Path::new(&plugins_dir);

    if let Ok(entries) = std::fs::read_dir(path) {
        for entry in entries.flatten() {
            if entry.file_type().unwrap().is_dir() {
                let manifest_path = entry.path().join("manifest.json");
                if manifest_path.exists() {
                    if let Ok(content) = std::fs::read_to_string(&manifest_path) {
                        if let Ok(manifest) = serde_json::from_str::<serde_json::Value>(&content) {
                            if manifest["id"].as_str() == Some(&id) {
                                std::fs::remove_dir_all(entry.path()).map_err(|e| e.to_string())?;
                                return Ok(());
                            }
                        }
                    }
                }
            }
        }
    }
    Err("Plugin not found".into())
}

#[tauri::command]
// Updates the local state cache toggling plugin execution on/off.
pub fn toggle_plugin_state(app: AppHandle, id: String, is_enabled: bool) -> Result<(), String> {
    let plugins_dir = get_plugins_dir(app.clone())?;
    let path = std::path::Path::new(&plugins_dir);
    let state_file = path.join("plugins_state.json");

    let mut state: serde_json::Value = serde_json::json!({});
    if state_file.exists() {
        if let Ok(content) = std::fs::read_to_string(&state_file) {
            if let Ok(parsed) = serde_json::from_str(&content) {
                state = parsed;
            }
        }
    }

    if let Some(obj) = state.as_object_mut() {
        obj.insert(id, serde_json::json!(is_enabled));
    }

    std::fs::write(&state_file, serde_json::to_string_pretty(&state).unwrap())
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
// Retrieves configuration metadata defined within a specific plugin directory.
pub fn read_plugin_config(app: AppHandle, plugin_id: String) -> Result<serde_json::Value, String> {
    let plugins_dir = get_plugins_dir(app.clone())?;
    let path = std::path::Path::new(&plugins_dir);

    if let Ok(entries) = std::fs::read_dir(path) {
        for entry in entries.flatten() {
            if entry.file_type().unwrap().is_dir() {
                let manifest_path = entry.path().join("manifest.json");
                if manifest_path.exists() {
                    if let Ok(content) = std::fs::read_to_string(&manifest_path) {
                        if let Ok(manifest) = serde_json::from_str::<serde_json::Value>(&content) {
                            if manifest["id"].as_str() == Some(&plugin_id) {
                                let config_path = entry.path().join("config.json");
                                if config_path.exists() {
                                    if let Ok(config_content) =
                                        std::fs::read_to_string(&config_path)
                                    {
                                        if let Ok(config_parsed) =
                                            serde_json::from_str(&config_content)
                                        {
                                            return Ok(config_parsed);
                                        }
                                    }
                                }
                                return Ok(serde_json::json!({}));
                            }
                        }
                    }
                }
            }
        }
    }
    Ok(serde_json::json!({}))
}

#[tauri::command]
// Persists configuration settings for a specific plugin to its isolated sandbox directory.
pub fn save_plugin_config(
    app: AppHandle,
    plugin_id: String,
    config: serde_json::Value,
) -> Result<(), String> {
    let plugins_dir = get_plugins_dir(app.clone())?;
    let path = std::path::Path::new(&plugins_dir);

    if let Ok(entries) = std::fs::read_dir(path) {
        for entry in entries.flatten() {
            if entry.file_type().unwrap().is_dir() {
                let manifest_path = entry.path().join("manifest.json");
                if manifest_path.exists() {
                    if let Ok(content) = std::fs::read_to_string(&manifest_path) {
                        if let Ok(manifest) = serde_json::from_str::<serde_json::Value>(&content) {
                            if manifest["id"].as_str() == Some(&plugin_id) {
                                let config_path = entry.path().join("config.json");
                                std::fs::write(
                                    &config_path,
                                    serde_json::to_string_pretty(&config).unwrap(),
                                )
                                .map_err(|e| e.to_string())?;
                                return Ok(());
                            }
                        }
                    }
                }
            }
        }
    }
    Err("Plugin not found".into())
}

#[tauri::command]
// Writes a raw byte stream directly into a plugin's local directory hierarchy.
pub fn save_plugin_file(
    app: AppHandle,
    plugin_id: String,
    filename: String,
    bytes: Vec<u8>,
) -> Result<(), String> {
    let plugins_dir = get_plugins_dir(app.clone())?;
    let path = std::path::Path::new(&plugins_dir);

    if let Ok(entries) = std::fs::read_dir(path) {
        for entry in entries.flatten() {
            if entry.file_type().unwrap().is_dir() {
                let manifest_path = entry.path().join("manifest.json");
                if manifest_path.exists() {
                    if let Ok(content) = std::fs::read_to_string(&manifest_path) {
                        if let Ok(manifest) = serde_json::from_str::<serde_json::Value>(&content) {
                            if manifest["id"].as_str() == Some(&plugin_id) {
                                // Sanitize filename to prevent invalid characters or directory traversal
                                let safe_filename = std::path::Path::new(&filename)
                                    .file_name()
                                    .unwrap_or_default()
                                    .to_string_lossy()
                                    .to_string();

                                if safe_filename.is_empty() {
                                    return Err("Invalid filename".into());
                                }

                                let dest_path = entry.path().join(&safe_filename);
                                std::fs::write(&dest_path, bytes)
                                    .map_err(|e| format!("Failed to write file: {}", e))?;
                                return Ok(());
                            }
                        }
                    }
                }
            }
        }
    }
    Err("Plugin not found".into())
}

#[tauri::command]
// Writes a base64 encoded data string as raw bytes into a plugin's local directory.
pub fn save_plugin_file_base64(
    app: AppHandle,
    plugin_id: String,
    filename: String,
    base64_data: String,
) -> Result<(), String> {
    let plugins_dir = get_plugins_dir(app.clone())?;
    let path = std::path::Path::new(&plugins_dir);

    // Extract base64 payload from Data URL prefix format if present
    let base64_content = if let Some(idx) = base64_data.find(',') {
        &base64_data[idx + 1..]
    } else {
        &base64_data
    };

    let bytes = general_purpose::STANDARD
        .decode(base64_content)
        .map_err(|e| format!("Failed to decode base64: {}", e))?;

    if let Ok(entries) = std::fs::read_dir(path) {
        for entry in entries.flatten() {
            if entry.file_type().unwrap().is_dir() {
                let manifest_path = entry.path().join("manifest.json");
                if manifest_path.exists() {
                    if let Ok(content) = std::fs::read_to_string(&manifest_path) {
                        if let Ok(manifest) = serde_json::from_str::<serde_json::Value>(&content) {
                            if manifest["id"].as_str() == Some(&plugin_id) {
                                let safe_filename = std::path::Path::new(&filename)
                                    .file_name()
                                    .unwrap_or_default()
                                    .to_string_lossy()
                                    .to_string();

                                if safe_filename.is_empty() {
                                    return Err("Invalid filename".into());
                                }

                                let dest_path = entry.path().join(&safe_filename);
                                std::fs::write(&dest_path, bytes)
                                    .map_err(|e| format!("Failed to write file: {}", e))?;
                                return Ok(());
                            }
                        }
                    }
                }
            }
        }
    }
    Err("Plugin not found".into())
}

#[tauri::command]
// Spawns a background TCP listener to bridge Atacama with external browser extensions.
pub fn start_plugin_server(app: tauri::AppHandle, port: u16) -> Result<(), String> {
    use std::io::{Read, Write};
    use std::net::TcpListener;

    std::thread::spawn(move || {
        let addr = format!("127.0.0.1:{}", port);
        if let Ok(listener) = TcpListener::bind(&addr) {
            eprintln!("[Plugin Server] Listening on {}", addr);
            for stream in listener.incoming() {
                if let Ok(mut stream) = stream {
                    let mut buffer = [0; 8192];
                    if let Ok(size) = stream.read(&mut buffer) {
                        let request = String::from_utf8_lossy(&buffer[..size]).to_string();
                        // Dispatch fetch result to frontend
                        let _ = app.emit("plugin-server-request", request);
                        
                        // Respond with HTTP 200 OK and CORS headers for extension cross-talk
                        let response = "HTTP/1.1 200 OK\r\nAccess-Control-Allow-Origin: *\r\nAccess-Control-Allow-Methods: GET, POST, OPTIONS\r\nAccess-Control-Allow-Headers: Content-Type\r\nContent-Type: text/plain\r\nConnection: close\r\n\r\nOK";
                        let _ = stream.write_all(response.as_bytes());
                    }
                }
            }
        } else {
            eprintln!("[Plugin Server] Failed to bind to {}", addr);
        }
    });
    Ok(())
}
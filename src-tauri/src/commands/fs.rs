use std::process::Command;

#[tauri::command]
// Opens the native OS file explorer and safely selects the target file,
// or opens the fallback directory if the specific file does not exist.
pub fn open_file_directory(file_path: String, fallback_dir: String) -> Result<(), String> {
    let _path = std::path::Path::new(&file_path);
    let _fallback = std::path::Path::new(&fallback_dir);

    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        // Normalize paths for strict Windows Explorer compatibility
        let norm_path = file_path.replace("/", "\\");
        let norm_fallback = fallback_dir.replace("/", "\\");
        let p = std::path::Path::new(&norm_path);
        let fb = std::path::Path::new(&norm_fallback);

        eprintln!(
            "[open_file_directory] file_path='{}' norm_path='{}' exists={} is_file={}",
            file_path,
            norm_path,
            p.exists(),
            p.is_file()
        );
        eprintln!(
            "[open_file_directory] fallback_dir='{}' norm_fallback='{}' exists={}",
            fallback_dir,
            norm_fallback,
            fb.exists()
        );

        if p.exists() && p.is_file() {
            // Use raw_arg to maintain Explorer's argument formatting for file selection
            Command::new("explorer")
                .raw_arg(format!("/select,\"{}\"", norm_path))
                .spawn()
                .map_err(|e| e.to_string())?;
        } else if p.exists() && p.is_dir() {
            Command::new("explorer")
                .raw_arg(format!("\"{}\"", norm_path))
                .spawn()
                .map_err(|e| e.to_string())?;
        } else if fb.exists() {
            Command::new("explorer")
                .raw_arg(format!("\"{}\"", norm_fallback))
                .spawn()
                .map_err(|e| e.to_string())?;
        } else {
            return Err(format!(
                "Directory not found on system. file_path='{}', fallback='{}'",
                norm_path, norm_fallback
            ));
        }
    }

    #[cfg(target_os = "macos")]
    {
        if _path.exists() && _path.is_file() {
            Command::new("open")
                .arg("-R")
                .arg(_path)
                .spawn()
                .map_err(|e| e.to_string())?;
        } else if _path.exists() && _path.is_dir() {
            Command::new("open")
                .arg(_path)
                .spawn()
                .map_err(|e| e.to_string())?;
        } else if _fallback.exists() {
            Command::new("open")
                .arg(_fallback)
                .spawn()
                .map_err(|e| e.to_string())?;
        } else {
            return Err("Directory not found on system".to_string());
        }
    }

    #[cfg(target_os = "linux")]
    {
        if _path.exists() && _path.is_file() {
            let parent_dir = _path.parent().unwrap_or(_fallback);
            Command::new("xdg-open")
                .arg(parent_dir)
                .spawn()
                .map_err(|e| e.to_string())?;
        } else if _path.exists() && _path.is_dir() {
            Command::new("xdg-open")
                .arg(_path)
                .spawn()
                .map_err(|e| e.to_string())?;
        } else if _fallback.exists() {
            Command::new("xdg-open")
                .arg(_fallback)
                .spawn()
                .map_err(|e| e.to_string())?;
        } else {
            return Err("Directory not found on system".to_string());
        }
    }

    Ok(())
}

#[tauri::command]
// Moves a file and its associated .aria2 metadata to the OS Trash/Recycle Bin securely.
// Part of the Zero-Footprint deletion architecture.
pub fn move_to_trash(file_path: String) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    let normalized = file_path.replace("/", "\\");

    #[cfg(not(target_os = "windows"))]
    let normalized = file_path.clone();

    let path = std::path::Path::new(&normalized);

    eprintln!(
        "[move_to_trash] file_path='{}' normalized='{}' exists={}",
        file_path,
        normalized,
        path.exists()
    );

    if path.exists() {
        if let Err(e) = trash::delete(path) {
            return Err(format!("Failed to move file to trash: {}", e));
        }
    } else {
        // Treat missing files as successful deletion to prevent UI blocking
        eprintln!("[move_to_trash] File already missing, treating as success.");
    }

    // Clean up associated .aria2 metadata files
    let aria2_path = format!("{}.aria2", normalized);
    let a_path = std::path::Path::new(&aria2_path);
    if a_path.exists() {
        let _ = trash::delete(a_path);
    }

    Ok(())
}

#[tauri::command]
pub fn read_file_bytes(path: String) -> Result<Vec<u8>, String> {
    std::fs::read(&path).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn delete_file(file_path: String) -> Result<(), String> {
    let path = std::path::Path::new(&file_path);
    if path.exists() {
        std::fs::remove_file(path).map_err(|e| format!("Failed to delete file: {}", e))?;
    }
    Ok(())
}

#[tauri::command]
pub fn rename_file(old_path: String, new_path: String) -> Result<(), String> {
    std::fs::rename(&old_path, &new_path).map_err(|e| e.to_string())
}

#[tauri::command]
// Retrieves the system's default Downloads directory and normalizes it to use forward slashes.
pub fn get_downloads_dir(app: tauri::AppHandle) -> Result<String, String> {
    use tauri::Manager;
    let download_dir = app.path().download_dir().map_err(|e| e.to_string())?;
    Ok(download_dir.display().to_string().replace("\\", "/"))
}
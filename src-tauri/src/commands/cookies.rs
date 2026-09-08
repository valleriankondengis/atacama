use tauri::AppHandle;

#[tauri::command]
// Securely imports a global cookie file into the isolated AppData sandbox.
pub fn import_cookie_file(app: AppHandle, source_path: String) -> Result<String, String> {
    use tauri::Manager;
    let app_data_dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    let dest_path = app_data_dir.join("cookies.txt");

    std::fs::copy(&source_path, &dest_path)
        .map_err(|e| format!("Failed to copy cookies file: {}", e))?;

    Ok(dest_path.display().to_string().replace("\\", "/"))
}

#[tauri::command]
// Imports single-session cookies and appends a timestamp to prevent overwriting.
pub fn import_session_cookie(app: AppHandle, source_path: String) -> Result<String, String> {
    use tauri::Manager;
    let app_data_dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    let sessions_dir = app_data_dir.join("sessions");
    
    if !sessions_dir.exists() {
        std::fs::create_dir_all(&sessions_dir).map_err(|e| e.to_string())?;
    }
    
    let timestamp = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap_or_default()
        .as_millis();
    let dest_path = sessions_dir.join(format!("cookie_{}.txt", timestamp));

    std::fs::copy(&source_path, &dest_path)
        .map_err(|e| format!("Failed to copy session cookies file: {}", e))?;

    Ok(dest_path.display().to_string().replace("\\", "/"))
}

#[tauri::command]
// Completely purges the global cookie file from the system for user privacy.
pub fn delete_cookie_file(app: AppHandle) -> Result<(), String> {
    use tauri::Manager;
    let app_data_dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    let dest_path = app_data_dir.join("cookies.txt");

    if dest_path.exists() {
        std::fs::remove_file(&dest_path)
            .map_err(|e| format!("Failed to delete cookies file: {}", e))?;
    }

    Ok(())
}

#[tauri::command]
// Writes raw cookie data directly into the isolated sandbox file.
pub fn write_cookie_file(app: AppHandle, content: String) -> Result<(), String> {
    use tauri::Manager;
    let app_data_dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    let dest_path = app_data_dir.join("cookies.txt");

    std::fs::write(&dest_path, content)
        .map_err(|e| format!("Failed to write cookies file: {}", e))?;

    Ok(())
}

#[tauri::command]
// Returns the absolute path of the global sandbox cookie file.
pub fn get_cookie_path(app: AppHandle) -> Result<String, String> {
    use tauri::Manager;
    let app_dir = app
        .path()
        .app_data_dir()
        .unwrap_or_else(|_| std::path::PathBuf::from("."));
    Ok(app_dir.join("cookies.txt").to_string_lossy().into_owned())
}
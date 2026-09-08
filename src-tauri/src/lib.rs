// Prevent console window generation on Windows for release builds.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod commands;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_deep_link::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_opener::init())
        .manage(commands::aria2::Aria2State(std::sync::Mutex::new(None)))
        // Handle window destruction (Titlebar Close)
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::Destroyed = event {
                use tauri::Manager;
                // Use try_state to safely access state during teardown and prevent panics
                if let Some(state) = window.try_state::<commands::aria2::Aria2State>() {
                    if let Ok(mut process_lock) = state.0.lock() {
                        if let Some(child) = process_lock.take() {
                            let _ = child.kill();
                        }
                    }
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            commands::aria2::start_aria2_engine,
            commands::aria2::read_aria2_conf,
            commands::aria2::save_aria2_conf,
            commands::aria2::get_default_conf,
            commands::fs::open_file_directory,
            commands::fs::move_to_trash,
            commands::fs::read_file_bytes,
            commands::fs::delete_file,
            commands::fs::rename_file,
            commands::fs::get_downloads_dir,
            commands::os::get_os_info,
            commands::os::get_hardware_info,
            commands::cookies::import_cookie_file,
            commands::cookies::import_session_cookie,
            commands::cookies::delete_cookie_file,
            commands::cookies::write_cookie_file,
            commands::cookies::get_cookie_path,
            commands::plugins::spawn_plugin_binary,
            commands::plugins::execute_plugin_binary,
            commands::plugins::get_plugins_dir,
            commands::plugins::list_plugins,
            commands::plugins::import_plugin,
            commands::plugins::delete_plugin,
            commands::plugins::toggle_plugin_state,
            commands::plugins::read_plugin_config,
            commands::plugins::save_plugin_config,
            commands::plugins::save_plugin_file,
            commands::plugins::save_plugin_file_base64,
            commands::plugins::start_plugin_server
        ])
        .build(tauri::generate_context!())
        .expect("error while building tauri application")
        // Handle OS-level exit requests (Taskbar Close, SIGTERM)
        .run(|app_handle, event| {
            match event {
                tauri::RunEvent::ExitRequested { .. } | tauri::RunEvent::Exit => {
                    use tauri::Manager;
                    if let Some(state) = app_handle.try_state::<commands::aria2::Aria2State>() {
                        if let Ok(mut process_lock) = state.0.lock() {
                            if let Some(child) = process_lock.take() {
                                let _ = child.kill();
                            }
                        }
                    }
                }
                _ => {}
            }
        });
}
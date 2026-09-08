use std::fs;
use std::sync::Mutex;
use tauri::{AppHandle, Manager};
use tauri_plugin_shell::process::CommandChild;
use tauri_plugin_shell::ShellExt;

// Holds the global lock for the Aria2 sidecar process to ensure only one instance runs.
pub struct Aria2State(pub Mutex<Option<CommandChild>>);

// Highly optimized default configuration for maximum speed and zero-bloat tracker policy.
const DEFAULT_CONF: &str = r#"enable-rpc=true
rpc-allow-origin-all=true
rpc-listen-all=false
max-concurrent-downloads=5
max-overall-download-limit=0
max-overall-upload-limit=0
rpc-listen-port=6800
split=16
max-connection-per-server=16
min-split-size=20M
enable-dht=true
enable-dht6=true
enable-peer-exchange=true
bt-enable-lpd=true
bt-require-crypto=false
listen-port=6881-6999
dht-listen-port=6881-6999
seed-ratio=0.0
file-allocation=none
disk-cache=64M
disable-ipv6=false
async-dns=true
check-certificate=false
continue=true
user-agent=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36
dht-entry-point=dht.transmissionbt.com:6881
bt-tracker="#;

#[tauri::command]
// Initializes the Aria2 daemon. Creates required directories, session files,
// and spawns the binary as a Tauri sidecar to prevent zombie processes.
pub fn start_aria2_engine(app: AppHandle, state: tauri::State<Aria2State>) -> Result<String, String> {
    let app_data_dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    
    // Ensure the isolated AppData sandbox exists
    if !app_data_dir.exists() {
        fs::create_dir_all(&app_data_dir).map_err(|e| e.to_string())?;
    }

    let session_path = app_data_dir.join("session.txt");
    if !session_path.exists() {
        fs::write(&session_path, "").map_err(|e| format!("Failed to create session.txt: {}", e))?;
    }

    let conf_path = app_data_dir.join("aria2.conf");
    let dht_path = app_data_dir.join("dht.dat");
    let download_dir = app.path().download_dir().map_err(|e| e.to_string())?;

    // Generate default configuration on first run
    if !conf_path.exists() {
        let full_conf = format!(
            "{}\ndir={}\ndht-file-path={}\ninput-file={}\nsave-session={}\nsave-session-interval=60", 
            DEFAULT_CONF, 
            download_dir.display(),
            dht_path.display(),
            session_path.display(),
            session_path.display()
        );
        fs::write(&conf_path, full_conf)
            .map_err(|e| format!("Failed to write aria2.conf: {}", e))?;
    } else {
        // Append session configuration if missing to ensure state persistence
        let current_conf = fs::read_to_string(&conf_path).unwrap_or_default();
        if !current_conf.contains("input-file=") {
            let append_conf = format!(
                "\ninput-file={}\nsave-session={}\nsave-session-interval=60\ncontinue=true",
                session_path.display(),
                session_path.display()
            );
            fs::write(&conf_path, current_conf + &append_conf).unwrap_or_default();
        }
    }

    // Gracefully kill any existing daemon instance before spawning a new one
    if let Ok(mut process_lock) = state.0.lock() {
        if let Some(child) = process_lock.take() {
            let _ = child.kill();
        }
    }

    let sidecar_command = app
        .shell()
        .sidecar("aria2c")
        .map_err(|e| format!("Failed to create sidecar command: {}", e))?;

    let (_rx, child) = sidecar_command
        .arg(format!("--conf-path={}", conf_path.display()))
        .spawn()
        .map_err(|e| format!("Failed to execute Aria2 sidecar: {}", e))?;

    if let Ok(mut process_lock) = state.0.lock() {
        *process_lock = Some(child);
    }

    Ok(format!("Aria2 engine sidecar active"))
}

#[tauri::command]
// Retrieves the current aria2.conf as a string for frontend consumption.
pub fn read_aria2_conf(app: AppHandle) -> Result<String, String> {
    let app_data_dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    let conf_path = app_data_dir.join("aria2.conf");
    fs::read_to_string(&conf_path).map_err(|e| format!("Failed to read conf: {}", e))
}

#[tauri::command]
// Writes updated configuration back to disk. Requires engine restart to apply static settings.
pub fn save_aria2_conf(app: AppHandle, conf: String) -> Result<(), String> {
    let app_data_dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    let conf_path = app_data_dir.join("aria2.conf");
    fs::write(&conf_path, conf).map_err(|e| format!("Failed to write conf: {}", e))
}

#[tauri::command]
// Constructs the default aria2 config payload dynamically based on the system's download path.
pub fn get_default_conf(app: AppHandle) -> Result<String, String> {
    let app_data_dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    let session_path = app_data_dir.join("session.txt");
    let dht_path = app_data_dir.join("dht.dat");
    let download_dir = app
        .path()
        .download_dir()
        .unwrap_or_else(|_| std::path::PathBuf::from(""));

    let full_conf = format!(
        "{}\ndir={}\ndht-file-path={}\ninput-file={}\nsave-session={}\nsave-session-interval=60",
        DEFAULT_CONF,
        download_dir.display(),
        dht_path.display(),
        session_path.display(),
        session_path.display()
    );
    Ok(full_conf)
}
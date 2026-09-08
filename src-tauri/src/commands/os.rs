#[tauri::command]
// Retrieves basic OS and architecture information.
pub async fn get_os_info() -> Result<serde_json::Value, String> {
    use sysinfo::System;
    Ok(serde_json::json!({
        "osType": System::name().unwrap_or_else(|| std::env::consts::OS.to_string()),
        "version": System::os_version().unwrap_or_else(|| "".to_string()),
        "arch": std::env::consts::ARCH
    }))
}

#[tauri::command]
// Retrieves detailed hardware statistics (CPU, GPU, RAM, VRAM). 
// Used by plugins to intelligently scale resource usage (e.g., FFmpeg thread counts).
pub async fn get_hardware_info() -> Result<serde_json::Value, String> {
    #[cfg(target_os = "windows")]
    {
        use std::process::Command;
        let ps_script = r#"
            $gpus = Get-CimInstance Win32_VideoController
            $gpuName = ($gpus.Name | Out-String).Trim().Replace("`r`n", ", ")
            $vram = [Math]::Round(($gpus | Measure-Object -Property AdapterRAM -Sum).Sum / 1GB)
            $ram = [Math]::Round((Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory / 1GB)
            $cpus = Get-CimInstance Win32_Processor
            $cpuName = ($cpus.Name | Out-String).Trim().Replace("`r`n", ", ")
            $cores = ($cpus | Measure-Object -Property NumberOfCores -Sum).Sum
            $storage = [Math]::Round(((Get-CimInstance Win32_LogicalDisk | Where-Object DriveType -eq 3) | Measure-Object -Property Size -Sum).Sum / 1GB)
            Write-Output "$gpuName|$vram|$ram|$cpuName|$storage|$cores"
        "#;

        if let Ok(output) = Command::new("powershell")
            .args(&["-NoProfile", "-Command", ps_script])
            .output()
        {
            let out_str = String::from_utf8_lossy(&output.stdout);
            let parts: Vec<&str> = out_str.trim().split('|').collect();
            if parts.len() >= 6 {
                let ram_gb: u64 = parts[2].parse().unwrap_or(0);
                let cores: usize = parts[5].parse().unwrap_or(4);
                return Ok(serde_json::json!({
                    "gpu": parts[0],
                    "vram": parts[1].to_string() + " GB",
                    "ram": parts[2].to_string() + " GB",
                    "cpu": parts[3],
                    "storage": parts[4].to_string() + " GB",

                    "cpuModel": parts[3],
                    "cpuCores": cores,
                    "totalMemory": ram_gb * 1024 * 1024 * 1024
                }));
            }
        }
    }

    // Fallback statistics retrieval for Linux/macOS environments using sysinfo
    use sysinfo::{CpuRefreshKind, MemoryRefreshKind, RefreshKind, System};
    let mut sys = System::new_with_specifics(
        RefreshKind::nothing()
            .with_cpu(CpuRefreshKind::everything())
            .with_memory(MemoryRefreshKind::everything()),
    );
    std::thread::sleep(sysinfo::MINIMUM_CPU_UPDATE_INTERVAL);
    sys.refresh_cpu_usage();
    let cpus = sys.cpus();
    let cpu_model = if !cpus.is_empty() {
        cpus[0].brand().to_string()
    } else {
        "Unknown CPU".to_string()
    };
    let cores = sysinfo::System::physical_core_count().unwrap_or(cpus.len());
    let memory = sys.total_memory();
    let memory_gb = memory / (1024 * 1024 * 1024);

    Ok(serde_json::json!({
        "gpu": "Unknown GPU",
        "vram": "? GB",
        "ram": memory_gb.to_string() + " GB",
        "cpu": cpu_model,
        "storage": "? GB",

        "cpuModel": cpu_model,
        "cpuCores": cores,
        "totalMemory": memory
    }))
}
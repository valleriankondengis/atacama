// Prevent console window generation on Windows for release builds.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    atacama_lib::run()
}

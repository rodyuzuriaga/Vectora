#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

#[tauri::command]
async fn save_file_with_dialog(
    default_name: String,
    filter_name: String,
    extension: String,
    data: Vec<u8>,
) -> Result<Option<String>, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let picked = rfd::FileDialog::new()
            .set_file_name(&default_name)
            .add_filter(&filter_name, &[&extension])
            .save_file();

        match picked {
            Some(mut path) => {
                if path.extension().is_none() && !extension.is_empty() {
                    path.set_extension(&extension);
                }
                std::fs::write(&path, &data).map_err(|e| e.to_string())?;
                Ok(Some(path.to_string_lossy().into_owned()))
            }
            None => Ok(None),
        }
    })
    .await
    .map_err(|e| e.to_string())?
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![save_file_with_dialog])
        .run(tauri::generate_context!())
        .expect("error while running Vectora");
}

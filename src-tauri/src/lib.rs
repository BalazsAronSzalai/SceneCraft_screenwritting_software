#[tauri::command]
fn parse_fountain(content: String) -> Result<String, String> {
  Ok(scx_core::parse_fountain(&content))
}

#[tauri::command]
fn parse_scx(xml_content: String) -> Result<String, String> {
  Ok(scx_core::parse_scx(&xml_content))
}

#[tauri::command]
fn compile_scx(json_content: String) -> Result<String, String> {
  Ok(scx_core::compile_scx(&json_content))
}

#[tauri::command]
fn generate_pdf(json_content: String, watermark_text: String) -> Result<Vec<u8>, String> {
  Ok(scx_core::generate_pdf(&json_content, &watermark_text))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .plugin(tauri_plugin_log::Builder::default().build())
    .invoke_handler(tauri::generate_handler![
      parse_fountain,
      parse_scx,
      compile_scx,
      generate_pdf
    ])
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}

use base64::{Engine, engine::general_purpose::STANDARD};
use rfd::AsyncFileDialog;
use serde::Serialize;
use std::{
    fs::File,
    io::{Read, Write},
    path::{Path, PathBuf},
};
use tauri::Manager;

const LIMIT: usize = 64 * 1024 * 1024;
const FORMATS: &[&str] = &[
    "ai", "pdf", "svg", "jun", "json", "png", "jpg", "jpeg", "webp",
];

#[derive(Serialize)]
pub(crate) struct Artwork {
    name: String,
    data: String,
}

fn read_file(path: &Path) -> Result<Vec<u8>, String> {
    let file = File::open(path).map_err(|e| e.to_string())?;
    if !file.metadata().map_err(|e| e.to_string())?.is_file() {
        return Err("invalid".into());
    }
    let mut bytes = Vec::new();
    file.take((LIMIT + 1) as u64)
        .read_to_end(&mut bytes)
        .map_err(|e| e.to_string())?;
    if bytes.len() > LIMIT {
        return Err("limit".into());
    }
    Ok(bytes)
}

fn persist(path: &Path, bytes: &[u8]) -> Result<(), String> {
    if bytes.len() > LIMIT {
        return Err("limit".into());
    }
    let dir = path.parent().ok_or("invalid")?;
    let mut tmp = tempfile::NamedTempFile::new_in(dir).map_err(|e| e.to_string())?;
    tmp.write_all(bytes).map_err(|e| e.to_string())?;
    tmp.as_file().sync_all().map_err(|e| e.to_string())?;
    tmp.persist(path).map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub(crate) async fn open_artwork() -> Result<Option<Artwork>, String> {
    let Some(file) = AsyncFileDialog::new()
        .add_filter("Artwork", FORMATS)
        .pick_file()
        .await
    else {
        return Ok(None);
    };
    let name = file.file_name();
    let data = STANDARD.encode(read_file(file.path())?);
    Ok(Some(Artwork { name, data }))
}

#[tauri::command]
pub(crate) async fn save_artwork(
    name: String,
    format: String,
    data: String,
) -> Result<bool, String> {
    if !matches!(format.as_str(), "jun" | "svg" | "png") || name.contains(['/', '\\', ':']) {
        return Err("invalid".into());
    }
    let Some(file) = AsyncFileDialog::new()
        .add_filter(format.to_uppercase(), &[format.as_str()])
        .set_file_name(format!("{name}.{format}"))
        .save_file()
        .await
    else {
        return Ok(false);
    };
    let mut path = file.path().to_path_buf();
    if path.extension().is_none() {
        path.set_extension(&format);
        if path.exists() {
            return Err("exists".into());
        }
    }
    if !path
        .extension()
        .and_then(|ext| ext.to_str())
        .is_some_and(|ext| ext.eq_ignore_ascii_case(&format))
    {
        return Err("invalid".into());
    }
    let bytes = STANDARD.decode(data).map_err(|_| "invalid")?;
    persist(&path, &bytes)?;
    Ok(true)
}

fn session_path(app: &tauri::AppHandle, id: Option<&str>) -> Result<PathBuf, String> {
    let dir = app.path().app_local_data_dir().map_err(|e| e.to_string())?;
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    match id {
        None => Ok(dir.join("tabs.json")),
        Some(id) if id.len() == 32 && id.bytes().all(|b| b.is_ascii_hexdigit()) => {
            Ok(dir.join(format!("recovery-{id}.jun")))
        }
        _ => Err("invalid".into()),
    }
}

#[tauri::command]
pub(crate) async fn save_session(
    app: tauri::AppHandle,
    project: String,
    id: Option<String>,
    closed: Option<Vec<String>>,
) -> Result<(), String> {
    persist(&session_path(&app, id.as_deref())?, project.as_bytes())?;
    if id.is_none() {
        for key in closed.unwrap_or_default() {
            let path = session_path(&app, Some(&key))?;
            if let Err(e) = std::fs::remove_file(path) {
                if e.kind() != std::io::ErrorKind::NotFound {
                    return Err(e.to_string());
                }
            }
        }
    }
    Ok(())
}

#[tauri::command]
pub(crate) async fn load_session(
    app: tauri::AppHandle,
    id: Option<String>,
) -> Result<Option<String>, String> {
    let mut path = session_path(&app, id.as_deref())?;
    if id.is_none() && !path.exists() {
        path.set_file_name("recovery.jun");
    }
    if !path.exists() {
        return Ok(None);
    }
    String::from_utf8(read_file(&path)?)
        .map(Some)
        .map_err(|_| "invalid".into())
}

use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct FileEntry {
    pub name: String,
    pub path: String,
    pub is_dir: bool,
    pub size_bytes: Option<u64>,
    pub cached_size_bytes: Option<u64>,
    pub modified_at: i64,
    pub created_at: i64,
    pub extension: Option<String>,
    pub is_hidden: bool,
    pub is_readonly: bool,
}

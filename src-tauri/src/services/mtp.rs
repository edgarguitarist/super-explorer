//! Celulares y otros dispositivos MTP vía Windows Portable Devices (WPD), la misma API
//! que usa el Explorador de Windows. No tienen letra de unidad, así que se exponen con
//! rutas virtuales: `mtp:\<dispositivo>\<almacenamiento>\<carpeta>\...`.
//! `mtp:` solo lista los dispositivos conectados.

use crate::models::{DiskInfo, DriveInfo, FileEntry};
use std::collections::HashMap;
use std::io::Write;
use std::path::PathBuf;
use std::sync::{Arc, Condvar, Mutex, OnceLock};
use std::time::Duration;
use windows::core::{implement, Interface, Ref, GUID, HRESULT, HSTRING, PWSTR};
use windows::Win32::Devices::PortableDevices::*;
use windows::Win32::Foundation::{PROPERTYKEY, S_FALSE};
use windows::Win32::System::Com::StructuredStorage::PropVariantClear;
use windows::Win32::System::Com::*;
use windows::Win32::System::Variant::VT_DATE;

pub const ROOT: &str = "mtp:";

pub fn is_mtp(path: &str) -> bool {
    path.get(..ROOT.len()).is_some_and(|p| p.eq_ignore_ascii_case(ROOT))
}

/// Segmentos tras `mtp:` (el primero es el dispositivo).
fn segments(path: &str) -> Vec<String> {
    path.get(ROOT.len()..)
        .unwrap_or("")
        .split(['\\', '/'])
        .filter(|s| !s.is_empty())
        .map(str::to_string)
        .collect()
}

fn join(segs: &[String]) -> String {
    std::iter::once(ROOT.to_string()).chain(segs.iter().cloned()).collect::<Vec<_>>().join("\\")
}

/// Un nombre de MTP puede traer `\` o `/`, que romperían la ruta virtual.
fn clean_name(name: &str) -> String {
    name.replace(['\\', '/'], "-")
}

fn err(e: windows::core::Error) -> String {
    format!("Error MTP: {}", e.message())
}

// ── Caché ruta → id de objeto ────────────────────────────────────────────────
// Los ids de MTP no son rutas: para llegar a una carpeta hay que bajar nivel a nivel
// buscando por nombre. Se recuerda cada hijo listado para no repetir el recorrido.

fn id_cache() -> &'static Mutex<HashMap<String, String>> {
    static CACHE: OnceLock<Mutex<HashMap<String, String>>> = OnceLock::new();
    CACHE.get_or_init(|| Mutex::new(HashMap::new()))
}

fn cache_get(path: &str) -> Option<String> {
    id_cache().lock().ok()?.get(&path.to_lowercase()).cloned()
}

fn cache_put(path: &str, id: &str) {
    if let Ok(mut c) = id_cache().lock() {
        c.insert(path.to_lowercase(), id.to_string());
    }
}

fn cache_clear() {
    if let Ok(mut c) = id_cache().lock() {
        c.clear();
    }
}

// ── COM ──────────────────────────────────────────────────────────────────────

/// Corre `f` en un hilo con COM inicializado (MTA), fuera del hilo de la UI.
pub async fn run<T, F>(f: F) -> Result<T, String>
where
    T: Send + 'static,
    F: FnOnce() -> Result<T, String> + Send + 'static,
{
    tauri::async_runtime::spawn_blocking(move || unsafe {
        let hr = CoInitializeEx(None, COINIT_MULTITHREADED);
        let result = f();
        if hr.is_ok() {
            CoUninitialize();
        }
        result
    })
    .await
    .map_err(|e| format!("Error MTP: {}", e))?
}

/// Si una ruta cacheada quedó vieja (celular reconectado), se reintenta desde cero.
fn with_retry<T>(f: impl Fn() -> Result<T, String>) -> Result<T, String> {
    f().or_else(|_| {
        cache_clear();
        f()
    })
}

unsafe fn take_pwstr(p: PWSTR) -> String {
    if p.is_null() {
        return String::new();
    }
    let s = p.to_string().unwrap_or_default();
    CoTaskMemFree(Some(p.0 as *const _));
    s
}

struct Device {
    pnp_id: String,
    name: String,
}

unsafe fn devices() -> Result<Vec<Device>, String> {
    let mgr: IPortableDeviceManager =
        CoCreateInstance(&PortableDeviceManager, None, CLSCTX_INPROC_SERVER).map_err(err)?;
    let _ = mgr.RefreshDeviceList();
    let mut count = 0u32;
    mgr.GetDevices(std::ptr::null_mut(), &mut count).map_err(err)?;
    if count == 0 {
        return Ok(Vec::new());
    }
    let mut ids = vec![PWSTR::null(); count as usize];
    mgr.GetDevices(ids.as_mut_ptr(), &mut count).map_err(err)?;

    Ok(ids
        .into_iter()
        .take(count as usize)
        .map(|p| {
            let pnp_id = take_pwstr(p);
            let name = friendly_name(&mgr, &pnp_id).unwrap_or_else(|| pnp_id.clone());
            Device { pnp_id, name: clean_name(&name) }
        })
        .collect())
}

unsafe fn friendly_name(mgr: &IPortableDeviceManager, pnp_id: &str) -> Option<String> {
    let id = HSTRING::from(pnp_id);
    let mut len = 0u32;
    mgr.GetDeviceFriendlyName(&id, PWSTR::null(), &mut len).ok()?;
    let mut buf = vec![0u16; len as usize];
    mgr.GetDeviceFriendlyName(&id, PWSTR(buf.as_mut_ptr()), &mut len).ok()?;
    let end = buf.iter().position(|&c| c == 0).unwrap_or(buf.len());
    Some(String::from_utf16_lossy(&buf[..end])).filter(|s| !s.is_empty())
}

struct Obj {
    id: String,
    name: String,
    is_dir: bool,
    size: Option<u64>,
    modified: i64,
    created: i64,
}

struct Session {
    content: IPortableDeviceContent,
    props: IPortableDeviceProperties,
    keys: IPortableDeviceKeyCollection,
}

impl Session {
    unsafe fn open(dev: &Device) -> Result<Self, String> {
        let device: IPortableDevice =
            CoCreateInstance(&PortableDeviceFTM, None, CLSCTX_INPROC_SERVER).map_err(err)?;
        let info: IPortableDeviceValues =
            CoCreateInstance(&PortableDeviceValues, None, CLSCTX_INPROC_SERVER).map_err(err)?;
        info.SetStringValue(&WPD_CLIENT_NAME, &HSTRING::from("Super Explorer")).map_err(err)?;
        device.Open(&HSTRING::from(dev.pnp_id.as_str()), &info).map_err(err)?;

        let content = device.Content().map_err(err)?;
        let props = content.Properties().map_err(err)?;
        let keys = key_collection(&[
            WPD_OBJECT_ID,
            WPD_OBJECT_NAME,
            WPD_OBJECT_ORIGINAL_FILE_NAME,
            WPD_OBJECT_CONTENT_TYPE,
            WPD_OBJECT_SIZE,
            WPD_OBJECT_DATE_MODIFIED,
            WPD_OBJECT_DATE_CREATED,
        ])?;
        Ok(Self { content, props, keys })
    }

    unsafe fn child_ids(&self, parent_id: &str) -> Result<Vec<String>, String> {
        let en = self
            .content
            .EnumObjects(0, &HSTRING::from(parent_id), None)
            .map_err(err)?;
        let mut ids = Vec::new();
        loop {
            let mut batch = [PWSTR::null(); 128];
            let mut fetched = 0u32;
            let hr = en.Next(&mut batch, &mut fetched);
            hr.ok().map_err(err)?;
            ids.extend(batch[..fetched as usize].iter().map(|p| take_pwstr(*p)));
            if hr == S_FALSE || fetched == 0 {
                return Ok(ids);
            }
        }
    }

    unsafe fn object(&self, id: &str) -> Result<Obj, String> {
        let vals = self.props.GetValues(&HSTRING::from(id), &self.keys).map_err(err)?;
        Ok(to_obj(&vals, id))
    }

    /// Lista los hijos de `parent_id` y los deja en la caché bajo `parent_path`.
    unsafe fn children(&self, parent_id: &str, parent_path: &str) -> Result<Vec<Obj>, String> {
        let objs = match self.children_bulk(parent_id) {
            Ok(objs) if !objs.is_empty() => objs,
            // Sin consulta en bloque (o carpeta vacía): objeto por objeto.
            _ => self
                .child_ids(parent_id)?
                .iter()
                // Un objeto que no responde (p. ej. borrado a mitad del listado) no tumba la carpeta.
                .filter_map(|id| self.object(id).ok())
                .collect(),
        };
        for obj in &objs {
            cache_put(&format!("{}\\{}", parent_path, obj.name), &obj.id);
        }
        Ok(objs)
    }

    /// Todos los hijos con sus propiedades en una sola consulta al celular.
    /// Objeto por objeto, DCIM\Camera con 3.800 fotos tardaba 44 s.
    unsafe fn children_bulk(&self, parent_id: &str) -> Result<Vec<Obj>, String> {
        let bulk: IPortableDevicePropertiesBulk = self.props.cast().map_err(err)?;
        let state = Arc::new(BulkState::default());
        let callback: IPortableDevicePropertiesBulkCallback =
            BulkCallback { state: state.clone() }.into();
        let ctx = bulk
            .QueueGetValuesByObjectFormat(
                &WPD_OBJECT_FORMAT_ALL,
                &HSTRING::from(parent_id),
                1,
                &self.keys,
                &callback,
            )
            .map_err(err)?;
        bulk.Start(&ctx).map_err(err)?;

        let (lock, cvar) = &state.done;
        let guard = lock.lock().map_err(|e| e.to_string())?;
        let (guard, timeout) = cvar
            .wait_timeout_while(guard, Duration::from_secs(120), |end| end.is_none())
            .map_err(|e| e.to_string())?;
        if timeout.timed_out() {
            let _ = bulk.Cancel(&ctx);
            return Err("El celular no respondió".to_string());
        }
        if let Some(hr) = *guard {
            hr.ok().map_err(err)?;
        }
        let props = std::mem::take(&mut *state.results.lock().map_err(|e| e.to_string())?);
        Ok(props
            .into_iter()
            .filter(|(id, _)| id != parent_id)
            .map(|(id, p)| p.into_obj(id))
            .collect())
    }

    unsafe fn storage(&self, id: &str) -> Result<(u64, u64), String> {
        let keys = key_collection(&[WPD_STORAGE_CAPACITY, WPD_STORAGE_FREE_SPACE_IN_BYTES])?;
        let vals = self.props.GetValues(&HSTRING::from(id), &keys).map_err(err)?;
        Ok((
            vals.GetUnsignedLargeIntegerValue(&WPD_STORAGE_CAPACITY).unwrap_or(0),
            vals.GetUnsignedLargeIntegerValue(&WPD_STORAGE_FREE_SPACE_IN_BYTES).unwrap_or(0),
        ))
    }
}

#[derive(Default)]
struct BulkState {
    results: Mutex<HashMap<String, Props>>,
    done: (Mutex<Option<HRESULT>>, Condvar),
}

#[implement(IPortableDevicePropertiesBulkCallback)]
struct BulkCallback {
    state: Arc<BulkState>,
}

impl IPortableDevicePropertiesBulkCallback_Impl for BulkCallback_Impl {
    fn OnStart(&self, _ctx: *const GUID) -> windows::core::Result<()> {
        Ok(())
    }

    fn OnProgress(
        &self,
        _ctx: *const GUID,
        results: Ref<'_, IPortableDeviceValuesCollection>,
    ) -> windows::core::Result<()> {
        let Some(results) = results.as_ref() else { return Ok(()) };
        let mut count = 0u32;
        unsafe { results.GetCount(&mut count)? };
        let Ok(mut out) = self.state.results.lock() else { return Ok(()) };
        for i in 0..count {
            let vals = unsafe { results.GetAt(i)? };
            let Some(id) = (unsafe { str_value(&vals, &WPD_OBJECT_ID) }) else { continue };
            unsafe { out.entry(id).or_default().merge(&vals) };
        }
        Ok(())
    }

    fn OnEnd(&self, _ctx: *const GUID, status: HRESULT) -> windows::core::Result<()> {
        let (lock, cvar) = &self.state.done;
        if let Ok(mut end) = lock.lock() {
            *end = Some(status);
            cvar.notify_all();
        }
        Ok(())
    }
}

unsafe fn str_value(vals: &IPortableDeviceValues, key: &PROPERTYKEY) -> Option<String> {
    vals.GetStringValue(key).ok().map(|p| take_pwstr(p)).filter(|s| !s.is_empty())
}

/// Propiedades de un objeto. En la consulta en bloque Android manda cada propiedad
/// en un registro aparte, así que se van juntando por id.
#[derive(Default)]
struct Props {
    original: Option<String>,
    name: Option<String>,
    kind: Option<GUID>,
    size: Option<u64>,
    modified: Option<i64>,
    created: Option<i64>,
}

impl Props {
    unsafe fn merge(&mut self, vals: &IPortableDeviceValues) {
        self.original = str_value(vals, &WPD_OBJECT_ORIGINAL_FILE_NAME).or(self.original.take());
        self.name = str_value(vals, &WPD_OBJECT_NAME).or(self.name.take());
        self.kind = vals.GetGuidValue(&WPD_OBJECT_CONTENT_TYPE).ok().or(self.kind);
        self.size = vals.GetUnsignedLargeIntegerValue(&WPD_OBJECT_SIZE).ok().or(self.size);
        self.modified = date(vals, &WPD_OBJECT_DATE_MODIFIED).or(self.modified);
        self.created = date(vals, &WPD_OBJECT_DATE_CREATED).or(self.created);
    }

    fn into_obj(self, id: String) -> Obj {
        let is_dir = matches!(self.kind, Some(k) if k == WPD_CONTENT_TYPE_FOLDER || k == WPD_CONTENT_TYPE_FUNCTIONAL_OBJECT);
        let name = self.original.or(self.name).unwrap_or_else(|| id.clone());
        Obj {
            id,
            name: clean_name(&name),
            is_dir,
            size: if is_dir { None } else { self.size },
            modified: self.modified.unwrap_or(0),
            created: self.created.unwrap_or(0),
        }
    }
}

unsafe fn to_obj(vals: &IPortableDeviceValues, id: &str) -> Obj {
    let mut props = Props::default();
    props.merge(vals);
    props.into_obj(id.to_string())
}

unsafe fn key_collection(list: &[PROPERTYKEY]) -> Result<IPortableDeviceKeyCollection, String> {
    let keys: IPortableDeviceKeyCollection =
        CoCreateInstance(&PortableDeviceKeyCollection, None, CLSCTX_INPROC_SERVER).map_err(err)?;
    for key in list {
        keys.Add(key).map_err(err)?;
    }
    Ok(keys)
}

/// Fecha VT_DATE (hora local del celular) → segundos Unix.
unsafe fn date(vals: &IPortableDeviceValues, key: &PROPERTYKEY) -> Option<i64> {
    let mut pv = vals.GetValue(key).ok()?;
    let inner = &pv.Anonymous.Anonymous;
    let ts = (inner.vt == VT_DATE).then(|| {
        let local = ((inner.Anonymous.date - 25569.0) * 86400.0) as i64;
        local - chrono::Local::now().offset().local_minus_utc() as i64
    });
    let _ = PropVariantClear(&mut pv);
    ts
}

/// Abre el dispositivo de la ruta y baja hasta su objeto. Devuelve la sesión y el id.
unsafe fn resolve(path: &str) -> Result<(Session, String), String> {
    let segs = segments(path);
    let dev_name = segs.first().ok_or("Ruta de celular sin dispositivo")?;
    let dev = devices()?
        .into_iter()
        .find(|d| d.name.eq_ignore_ascii_case(dev_name))
        .ok_or_else(|| format!("El dispositivo «{}» no está conectado", dev_name))?;
    let session = Session::open(&dev)?;

    let mut id = "DEVICE".to_string();
    for depth in 1..segs.len() {
        let here = join(&segs[..=depth]);
        id = match cache_get(&here) {
            Some(cached) => cached,
            None => {
                session.children(&id, &join(&segs[..depth]))?;
                cache_get(&here).ok_or_else(|| format!("No existe: {}", here))?
            }
        };
    }
    Ok((session, id))
}

// ── API pública ──────────────────────────────────────────────────────────────

pub fn list(path: &str) -> Result<Vec<FileEntry>, String> {
    let segs = segments(path);
    if segs.is_empty() {
        let devs = unsafe { devices()? };
        return Ok(devs
            .into_iter()
            .map(|d| folder_entry(&d.name, &join(&[d.name.clone()])))
            .collect());
    }
    let base = join(&segs);
    with_retry(|| unsafe {
        let (session, id) = resolve(&base)?;
        Ok(session
            .children(&id, &base)?
            .into_iter()
            .map(|o| to_entry(o, &base))
            .collect())
    })
}

/// Un `DriveInfo` por cada almacenamiento de cada celular conectado.
pub fn drives() -> Result<Vec<DriveInfo>, String> {
    let mut out = Vec::new();
    for dev in unsafe { devices()? } {
        // Un celular bloqueado o en modo "solo carga" no debe ocultar los discos.
        let Ok(session) = (unsafe { Session::open(&dev) }) else { continue };
        let dev_path = join(&[dev.name.clone()]);
        let Ok(storages) = (unsafe { session.children("DEVICE", &dev_path) }) else { continue };
        for st in storages {
            let (total, free) = unsafe { session.storage(&st.id) }.unwrap_or((0, 0));
            out.push(DriveInfo {
                name: format!("{} · {}", dev.name, st.name),
                mount_point: format!("{}\\{}", dev_path, st.name),
                total_bytes: total,
                available_bytes: free,
                used_bytes: total.saturating_sub(free),
                drive_type: "Celular".to_string(),
            });
        }
    }
    Ok(out)
}

/// Capacidad del almacenamiento que contiene `path`.
pub fn disk_info(path: &str) -> Result<DiskInfo, String> {
    let segs = segments(path);
    if segs.len() < 2 {
        return Err("La ruta no está dentro de un almacenamiento".to_string());
    }
    let storage = join(&segs[..2]);
    let (total, free) = with_retry(|| unsafe {
        let (session, id) = resolve(&storage)?;
        session.storage(&id)
    })?;
    let used = total.saturating_sub(free);
    Ok(DiskInfo {
        total_bytes: total,
        available_bytes: free,
        used_bytes: used,
        used_percent: if total > 0 { used as f64 / total as f64 * 100.0 } else { 0.0 },
    })
}

/// Copia el archivo del celular a la carpeta temporal y devuelve la ruta local.
/// Si ya está copiado con el mismo tamaño, no lo vuelve a bajar.
pub fn fetch(path: &str) -> Result<String, String> {
    let segs = segments(path);
    let local = segs
        .iter()
        .fold(std::env::temp_dir().join("super-explorer-mtp"), |p, s| {
            p.join(s.replace(['<', '>', ':', '"', '|', '?', '*'], "_"))
        });

    with_retry(|| unsafe {
        let (session, id) = resolve(path)?;
        let obj = session.object(&id)?;
        if obj.is_dir {
            return Err("Es una carpeta".to_string());
        }
        if let (Ok(meta), Some(size)) = (std::fs::metadata(&local), obj.size) {
            if meta.len() == size {
                return Ok(local.to_string_lossy().to_string());
            }
        }
        download(&session, &id, &local)?;
        Ok(local.to_string_lossy().to_string())
    })
}

unsafe fn download(session: &Session, id: &str, local: &PathBuf) -> Result<(), String> {
    let resources = session.content.Transfer().map_err(err)?;
    let mut optimal = 0u32;
    let mut stream: Option<IStream> = None;
    resources
        .GetStream(&HSTRING::from(id), &WPD_RESOURCE_DEFAULT, STGM_READ.0, &mut optimal, &mut stream)
        .map_err(err)?;
    let stream = stream.ok_or("El celular no entregó el archivo")?;

    if let Some(dir) = local.parent() {
        std::fs::create_dir_all(dir).map_err(|e| e.to_string())?;
    }
    // Se escribe a .part y se renombra al final: una copia cortada nunca pasa por completa.
    let part = local.with_extension("part");
    let mut file = std::fs::File::create(&part).map_err(|e| e.to_string())?;
    let mut buf = vec![0u8; optimal.clamp(64 * 1024, 4 * 1024 * 1024) as usize];
    loop {
        let mut read = 0u32;
        stream
            .Read(buf.as_mut_ptr().cast(), buf.len() as u32, Some(&mut read))
            .ok()
            .map_err(err)?;
        if read == 0 {
            break;
        }
        file.write_all(&buf[..read as usize]).map_err(|e| e.to_string())?;
    }
    drop(file);
    std::fs::rename(&part, local).map_err(|e| e.to_string())
}

fn folder_entry(name: &str, path: &str) -> FileEntry {
    FileEntry {
        name: name.to_string(),
        path: path.to_string(),
        is_dir: true,
        size_bytes: None,
        cached_size_bytes: None,
        modified_at: 0,
        created_at: 0,
        extension: None,
        is_hidden: false,
        is_readonly: false,
    }
}

fn to_entry(o: Obj, parent: &str) -> FileEntry {
    let extension = if o.is_dir {
        None
    } else {
        std::path::Path::new(&o.name).extension().map(|e| e.to_string_lossy().to_lowercase())
    };
    FileEntry {
        path: format!("{}\\{}", parent, o.name),
        is_dir: o.is_dir,
        size_bytes: o.size,
        modified_at: o.modified,
        created_at: o.created,
        extension,
        // Convención de Android: lo que empieza con punto es oculto.
        is_hidden: o.name.starts_with('.'),
        ..folder_entry(&o.name, "")
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn prueba_detecta_rutas_mtp() {
        assert!(is_mtp("mtp:"));
        assert!(is_mtp("MTP:\\POCO\\Interno"));
        assert!(!is_mtp("C:\\Users"));
        assert!(!is_mtp("mt"));
        assert!(!is_mtp("ñp:"));
    }

    #[test]
    fn prueba_segmentos_y_join_son_inversos() {
        let segs = segments("mtp:\\POCO X7 Pro\\Interno\\DCIM\\");
        assert_eq!(segs, ["POCO X7 Pro", "Interno", "DCIM"]);
        assert_eq!(join(&segs), "mtp:\\POCO X7 Pro\\Interno\\DCIM");
        assert!(segments("mtp:").is_empty());
    }

    /// Necesita un celular conectado por USB: `cargo test mtp -- --ignored --nocapture`
    #[test]
    #[ignore]
    fn prueba_lista_celular_conectado() {
        let rt = tokio::runtime::Runtime::new().unwrap();
        rt.block_on(async {
            let drives = run(drives).await.unwrap();
            println!("{:#?}", drives);
            let first = drives.first().expect("no hay celular conectado");
            let path = first.mount_point.clone();
            let entries = run(move || list(&path)).await.unwrap();
            for e in &entries {
                println!("{} dir={} size={:?} mod={}", e.path, e.is_dir, e.size_bytes, e.modified_at);
            }
            assert!(!entries.is_empty());
        });
    }

    /// Lista DCIM\Camera (carpeta grande) y copia el primer archivo a la PC.
    #[test]
    #[ignore]
    fn prueba_copia_archivo_del_celular() {
        let rt = tokio::runtime::Runtime::new().unwrap();
        rt.block_on(async {
            let storage = run(drives).await.unwrap().remove(0).mount_point;
            let camera = format!("{}\\DCIM\\Camera", storage);
            let t = std::time::Instant::now();
            let entries = run(move || list(&camera)).await.unwrap();
            println!("Camera: {} archivos en {:?}", entries.len(), t.elapsed());

            let file = entries.iter().find(|e| !e.is_dir && e.size_bytes > Some(0)).expect("sin archivos");
            let (remote, size) = (file.path.clone(), file.size_bytes);
            let t = std::time::Instant::now();
            let local = run(move || fetch(&remote)).await.unwrap();
            println!("Copiado {} ({:?} bytes) en {:?}", local, size, t.elapsed());
            assert_eq!(std::fs::metadata(&local).unwrap().len(), size.unwrap());
        });
    }
}

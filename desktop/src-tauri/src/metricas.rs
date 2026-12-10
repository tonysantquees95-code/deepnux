// Faixa de uso do computador (CPU, memória, GPU) e "Liberar memória". Sem programas de fora: no Windows, CPU e memória vêm direto
// (kernel32) e a GPU do contador do próprio Windows lido por `typeperf` (um processo só, fica ligado enquanto o app está aberto).
// No Linux, CPU e memória vêm de /proc/stat e /proc/meminfo; a GPU, do sysfs (AMD) ou do `nvidia-smi` (NVIDIA), se existirem
// (placa de vídeo da Intel não informa uso: a faixa mostra "—").
use serde::Serialize;
use std::sync::Mutex;

#[derive(Serialize, Default, Clone, Debug)]
pub struct Metricas {
    /// 0..100; None = ainda medindo
    pub cpu: Option<u32>,
    pub ram_usada_mb: u64,
    pub ram_total_mb: u64,
    /// 0..100; None = o Windows desta máquina não informa
    pub gpu: Option<u32>,
}

static ULTIMA_GPU: Mutex<Option<u32>> = Mutex::new(None);
static GPU_LIGADA: Mutex<bool> = Mutex::new(false);

/// Maior valor entre as linhas CSV do typeperf (uma coluna por motor da GPU): `"hora","12.5","0.0"` -> 12.
pub fn gpu_da_linha(linha: &str) -> Option<u32> {
    let campos: Vec<&str> = linha.split(',').map(|c| c.trim().trim_matches('"')).collect();
    if campos.len() < 2 { return None; }
    let mut maior: Option<f64> = None;
    for c in &campos[1..] {
        if let Ok(v) = c.replace(',', ".").parse::<f64>() { maior = Some(maior.map_or(v, |m: f64| m.max(v))); }
    }
    maior.map(|v| v.round().clamp(0.0, 100.0) as u32)
}

/// Porcentagem de uso a partir de duas leituras de GetSystemTimes (ocioso, núcleo, usuário); o "núcleo" já inclui o ocioso.
pub fn cpu_entre(antes: (u64, u64, u64), depois: (u64, u64, u64)) -> Option<u32> {
    let ocioso = depois.0.saturating_sub(antes.0);
    let total = depois.1.saturating_sub(antes.1) + depois.2.saturating_sub(antes.2);
    if total == 0 { return None; }
    Some((((total.saturating_sub(ocioso)) as f64 / total as f64) * 100.0).round().clamp(0.0, 100.0) as u32)
}

/// Linux: primeira linha de /proc/stat (`cpu user nice system idle iowait irq softirq steal ...`) no mesmo formato do Windows
/// (ocioso, núcleo já com o ocioso, usuário), para o mesmo `cpu_entre`.
pub fn tempos_do_proc_stat(txt: &str) -> Option<(u64, u64, u64)> {
    let l = txt.lines().next()?;
    let mut c = l.split_whitespace();
    if c.next()? != "cpu" { return None; }
    let n: Vec<u64> = c.take(8).map(|x| x.parse().unwrap_or(0)).collect();
    if n.len() < 4 { return None; }
    let g = |i: usize| n.get(i).copied().unwrap_or(0);
    let ocioso = g(3) + g(4);
    Some((ocioso, g(2) + g(5) + g(6) + g(7) + ocioso, g(0) + g(1)))
}
/// Linux: (usada, total) em MB a partir de /proc/meminfo; "usada" = total - disponível (o cache de arquivos conta como livre).
pub fn memoria_do_meminfo(txt: &str) -> (u64, u64) {
    let kb = |nome: &str| txt.lines().find_map(|l| l.strip_prefix(nome)?.trim_start_matches(':').split_whitespace().next()?.parse::<u64>().ok());
    match (kb("MemTotal"), kb("MemAvailable")) { (Some(t), Some(d)) => (t.saturating_sub(d) / 1024, t / 1024), _ => (0, 0) }
}
/// Linux: uma linha do `nvidia-smi --query-gpu=utilization.gpu --format=csv,noheader,nounits` ("37" ou "37 %"); com várias placas vale a última linha lida.
pub fn gpu_do_nvidia(linha: &str) -> Option<u32> {
    linha.trim().trim_end_matches('%').trim().parse::<f64>().ok().map(|v| v.round().clamp(0.0, 100.0) as u32)
}

#[cfg(windows)]
mod sys {
    #[repr(C)] struct Ft { baixo: u32, alto: u32 }
    #[repr(C)] struct MemStatus { tam: u32, carga: u32, total_fis: u64, livre_fis: u64, total_pag: u64, livre_pag: u64, total_virt: u64, livre_virt: u64, livre_ext: u64 }
    extern "system" {
        fn GetSystemTimes(ocioso: *mut Ft, nucleo: *mut Ft, usuario: *mut Ft) -> i32;
        fn GlobalMemoryStatusEx(m: *mut MemStatus) -> i32;
        fn GetCurrentProcess() -> isize;
        fn K32EmptyWorkingSet(p: isize) -> i32;
    }
    fn u(f: &Ft) -> u64 { ((f.alto as u64) << 32) | f.baixo as u64 }
    pub fn tempos() -> Option<(u64, u64, u64)> {
        let mut a = Ft { baixo: 0, alto: 0 }; let mut b = Ft { baixo: 0, alto: 0 }; let mut c = Ft { baixo: 0, alto: 0 };
        if unsafe { GetSystemTimes(&mut a, &mut b, &mut c) } == 0 { None } else { Some((u(&a), u(&b), u(&c))) }
    }
    pub fn memoria() -> (u64, u64) {
        let mut m = MemStatus { tam: std::mem::size_of::<MemStatus>() as u32, carga: 0, total_fis: 0, livre_fis: 0, total_pag: 0, livre_pag: 0, total_virt: 0, livre_virt: 0, livre_ext: 0 };
        if unsafe { GlobalMemoryStatusEx(&mut m) } == 0 { return (0, 0); }
        ((m.total_fis - m.livre_fis) / 1_048_576, m.total_fis / 1_048_576)
    }
    pub fn encolher_este_programa() { unsafe { K32EmptyWorkingSet(GetCurrentProcess()); } }
}
#[cfg(not(windows))]
mod sys {
    pub fn tempos() -> Option<(u64, u64, u64)> { super::tempos_do_proc_stat(&std::fs::read_to_string("/proc/stat").ok()?) }
    pub fn memoria() -> (u64, u64) { std::fs::read_to_string("/proc/meminfo").map(|t| super::memoria_do_meminfo(&t)).unwrap_or((0, 0)) }
    pub fn encolher_este_programa() {}
    /// Placa AMD: `gpu_busy_percent` no sysfs (o maior entre as placas).
    pub fn gpu_amd() -> Option<u32> {
        let mut maior: Option<u32> = None;
        for e in std::fs::read_dir("/sys/class/drm").ok()?.flatten() {
            let n = e.file_name(); let n = n.to_string_lossy();
            if !n.starts_with("card") || n.contains('-') { continue; }
            if let Ok(t) = std::fs::read_to_string(e.path().join("device/gpu_busy_percent")) {
                if let Ok(v) = t.trim().parse::<u32>() { maior = Some(maior.map_or(v, |m| m.max(v)).min(100)); }
            }
        }
        maior
    }
}

static ANTES: Mutex<Option<(u64, u64, u64)>> = Mutex::new(None);

fn ligar_gpu() {
    #[cfg(not(windows))]
    {
        // NVIDIA: um `nvidia-smi -l 2` ligado enquanto o app está aberto (só se o programa existir; sem ele a GPU fica "—").
        let mut ligada = match GPU_LIGADA.lock() { Ok(g) => g, Err(_) => return };
        if *ligada { return; }
        *ligada = true;
        std::thread::spawn(|| {
            use std::io::{BufRead, BufReader};
            use std::process::{Command, Stdio};
            let filho = Command::new("nvidia-smi").args(["--query-gpu=utilization.gpu", "--format=csv,noheader,nounits", "-l", "2"])
                .stdout(Stdio::piped()).stderr(Stdio::null()).stdin(Stdio::null()).spawn();
            if let Ok(mut f) = filho {
                if let Some(out) = f.stdout.take() {
                    for l in BufReader::new(out).lines().map_while(Result::ok) {
                        if let Some(v) = gpu_do_nvidia(&l) { if let Ok(mut g) = ULTIMA_GPU.lock() { *g = Some(v); } }
                    }
                }
                let _ = f.wait();
            }
            // Sem nvidia-smi (ou ele terminou): não tenta de novo, para não gastar nada à toa.
        });
    }
    #[cfg(windows)]
    {
        let mut ligada = match GPU_LIGADA.lock() { Ok(g) => g, Err(_) => return };
        if *ligada { return; }
        *ligada = true;
        std::thread::spawn(|| {
            use std::io::{BufRead, BufReader};
            use std::os::windows::process::CommandExt;
            use std::process::{Command, Stdio};
            let filho = Command::new("typeperf.exe").args(["\\GPU Engine(*engtype_3D)\\Utilization Percentage", "-si", "2"])
                .creation_flags(0x0800_0000).stdout(Stdio::piped()).stderr(Stdio::null()).stdin(Stdio::null()).spawn();
            if let Ok(mut f) = filho {
                if let Some(out) = f.stdout.take() {
                    for l in BufReader::new(out).lines().map_while(Result::ok) {
                        if let Some(v) = gpu_da_linha(&l) { if let Ok(mut g) = ULTIMA_GPU.lock() { *g = Some(v); } }
                    }
                }
                let _ = f.wait();
            }
            if let Ok(mut l) = GPU_LIGADA.lock() { *l = false; }
        });
    }
}

pub fn ler() -> Metricas {
    ligar_gpu();
    let agora = sys::tempos();
    let cpu = match (agora, ANTES.lock().ok().and_then(|mut g| { let p = *g; *g = agora; p })) { (Some(d), Some(a)) => cpu_entre(a, d), _ => None };
    let (usada, total) = sys::memoria();
    #[cfg(not(windows))]
    let gpu = sys::gpu_amd().or_else(|| ULTIMA_GPU.lock().ok().and_then(|g| *g));
    #[cfg(windows)]
    let gpu = ULTIMA_GPU.lock().ok().and_then(|g| *g);
    Metricas { cpu, ram_usada_mb: usada, ram_total_mb: total, gpu }
}

/// Encolhe a memória do próprio DeepNux. (Os laboratórios e o emulador são encerrados pelo `main.rs`, só se a pessoa pedir.)
pub fn encolher() { sys::encolher_este_programa(); }

#[cfg(test)]
mod testes {
    use super::*;
    #[test]
    fn gpu_pega_o_maior_motor() {
        assert_eq!(gpu_da_linha("\"11/25/2026 10:00:00.123\",\"12.4\",\"0.000000\",\"61.6\""), Some(62));
        assert_eq!(gpu_da_linha("\"x\",\"250\""), Some(100));
        assert_eq!(gpu_da_linha("(PDH-CSV 4.0)"), None);
        assert_eq!(gpu_da_linha("\"x\",\"abc\""), None);
    }
    #[test]
    fn leituras_do_linux() {
        let a = tempos_do_proc_stat("cpu  100 10 50 800 40 5 5 0 0 0\ncpu0 1 1 1 1 1 1 1 0 0 0\n").unwrap();
        let b = tempos_do_proc_stat("cpu  200 10 100 900 40 5 5 0 0 0\n").unwrap();
        // entre as leituras: usuário +100, sistema +50, ocioso +100 => 150 de 250 ocupados = 60%
        assert_eq!(cpu_entre(a, b), Some(60));
        assert_eq!(tempos_do_proc_stat("intr 1 2 3"), None);
        assert_eq!(tempos_do_proc_stat("cpu  1 2"), None);
        assert_eq!(memoria_do_meminfo("MemTotal:        8192000 kB\nMemFree:  100 kB\nMemAvailable:   4096000 kB\n"), (4000, 8000));
        assert_eq!(memoria_do_meminfo("MemTotal: 100 kB\n"), (0, 0));
        assert_eq!(gpu_do_nvidia("37"), Some(37));
        assert_eq!(gpu_do_nvidia(" 5 % "), Some(5));
        assert_eq!(gpu_do_nvidia("[N/A]"), None);
    }
    #[test]
    fn cpu_entre_duas_leituras() {
        assert_eq!(cpu_entre((0, 0, 0), (50, 100, 100)), Some(75));
        assert_eq!(cpu_entre((0, 0, 0), (200, 100, 100)), Some(0));
        assert_eq!(cpu_entre((5, 5, 5), (5, 5, 5)), None);
    }
}

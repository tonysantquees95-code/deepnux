// Terminal do laboratório dentro de uma janela do DeepNux.
// Fala só com o Linux do laboratório (wsl.exe -d vynx-lab-<nome>, argumentos separados, nunca shell do Windows).
// Cada aba é uma sessão separada. O Linux ganha um terminal de verdade por `script` (pty dentro do laboratório); a tela é o xterm.js.
use std::collections::BTreeMap;
use std::io::{Read, Write};
use std::process::{Child, ChildStdin, Command, Stdio};
use std::sync::Mutex;
use tauri::{AppHandle, Emitter};

/// Uma sessão por aba. O número da aba vem da tela, nunca se repete e volta em cada evento.
struct Sessao { filho: Child, entrada: ChildStdin }
static SESSOES: Mutex<BTreeMap<u32, Sessao>> = Mutex::new(BTreeMap::new());
pub const MAXIMO_DE_ABAS: usize = 8;

/// No Linux o DeepNux roda direto no computador: o terminal é o da própria pessoa (nunca como root).
/// `projeto` já chega conferido (`projeto_valido`): só letras, números, ponto, hífen e sublinhado.
pub fn linha_de_partida_local(colunas: u16, linhas: u16, projeto: &str) -> String {
    let pasta = if projeto.is_empty() { "$HOME/vetorial".to_string() } else { format!("$HOME/vetorial/{projeto}") };
    format!("stty cols {colunas} rows {linhas}; export TERM=xterm-256color; export PATH=\"$HOME/.local/bin:$PATH\"; cd \"{pasta}\" 2>/dev/null || cd; clear\n")
}

/// Lê o `/proc/self/status`: o segundo número da linha `Uid:` é o usuário que vale (0 = root).
pub fn eh_root(status: &str) -> bool {
    status.lines().find_map(|l| l.strip_prefix("Uid:")).and_then(|r| r.split_whitespace().nth(1)).map(|u| u == "0").unwrap_or(true)
}

/// O comando que dá o terminal. `script` cria um pty de verdade; nenhum argumento tem espaço.
fn comando(completo: &str) -> Result<Command, String> {
    if cfg!(target_os = "linux") {
        let status = std::fs::read_to_string("/proc/self/status").map_err(|e| e.to_string())?;
        if eh_root(&status) { return Err("Abra o DeepNux com o seu usuário comum, nunca como administrador.".into()); }
        let mut c = Command::new("script");
        c.args(["-qf", "/dev/null"]);
        return Ok(c);
    }
    let mut c = Command::new("wsl.exe");
    c.args(["-d", completo, "-u", "root", "--", "script", "-qf", "/dev/null"]);
    #[cfg(windows)]
    { use std::os::windows::process::CommandExt; c.creation_flags(0x0800_0000); }
    Ok(c)
}

/// Limites do tamanho do terminal (colunas x linhas).
pub fn tamanho_valido(colunas: u16, linhas: u16) -> bool { (20..=400).contains(&colunas) && (5..=200).contains(&linhas) }

/// A primeira linha enviada ao Linux: tamanho, tipo do terminal, pasta dos projetos e limpa a tela. Só números entram do lado de fora.
pub fn linha_de_partida(colunas: u16, linhas: u16) -> String {
    format!("stty cols {colunas} rows {linhas}; export TERM=xterm-256color; cd /root/projetos 2>/dev/null; clear\n")
}

fn encerrar(mut s: Sessao) { let _ = s.filho.kill(); let _ = s.filho.wait(); }
pub fn fechar(aba: u32) {
    let s = SESSOES.lock().ok().and_then(|mut g| g.remove(&aba));
    if let Some(s) = s { encerrar(s); }
}
pub fn fechar_todas() {
    let todas = SESSOES.lock().map(|mut g| std::mem::take(&mut *g)).unwrap_or_default();
    for s in todas.into_values() { encerrar(s); }
}

pub fn abrir(app: AppHandle, aba: u32, completo: String, projeto: &str, colunas: u16, linhas: u16) -> Result<(), String> {
    if !tamanho_valido(colunas, linhas) { return Err("Tamanho de terminal inválido".into()); }
    if !crate::claude::projeto_valido(projeto) { return Err("Nome de projeto inválido".into()); }
    if SESSOES.lock().map(|g| g.len() >= MAXIMO_DE_ABAS || g.contains_key(&aba)).unwrap_or(true) { return Err(format!("São no máximo {MAXIMO_DE_ABAS} abas. Feche uma antes de abrir outra.")); }
    let mut c = comando(&completo)?;
    c.stdin(Stdio::piped()).stdout(Stdio::piped()).stderr(Stdio::piped());
    let mut filho = c.spawn().map_err(|e| format!("Não consegui abrir o terminal: {e}"))?;
    let mut entrada = filho.stdin.take().ok_or("Terminal sem entrada")?;
    let saida = filho.stdout.take().ok_or("Terminal sem saída")?;
    let erro = filho.stderr.take().ok_or("Terminal sem saída de erro")?;
    let partida = if cfg!(target_os = "linux") { linha_de_partida_local(colunas, linhas, projeto) } else { linha_de_partida(colunas, linhas) };
    entrada.write_all(partida.as_bytes()).map_err(|e| e.to_string())?;
    let _ = entrada.flush();
    if let Ok(mut g) = SESSOES.lock() { g.insert(aba, Sessao { filho, entrada }); }
    let app2 = app.clone();
    std::thread::spawn(move || copiar(&app2, aba, erro));
    std::thread::spawn(move || {
        copiar(&app, aba, saida);
        fechar(aba); // acabou sozinho (a pessoa digitou exit): não deixa processo parado
        let _ = app.emit("terminal-fim", aba);
    });
    Ok(())
}
fn copiar(app: &AppHandle, aba: u32, mut fonte: impl Read) {
    let mut buf = [0u8; 4096];
    loop {
        match fonte.read(&mut buf) {
            Ok(0) | Err(_) => break,
            Ok(n) => { let _ = app.emit("terminal-saida", (aba, buf[..n].to_vec())); }
        }
    }
}

pub fn escrever(aba: u32, dados: &str) -> Result<(), String> {
    if dados.len() > 65_536 { return Err("Texto grande demais".into()); }
    let mut g = SESSOES.lock().map_err(|_| "Terminal ocupado".to_string())?;
    let s = g.get_mut(&aba).ok_or("O terminal não está aberto")?;
    s.entrada.write_all(dados.as_bytes()).map_err(|e| e.to_string())?;
    s.entrada.flush().map_err(|e| e.to_string())
}

/// O terminal (`/dev/pts/N`) do programa que o `script` abriu.
fn pts_de(pid: u32) -> Option<std::path::PathBuf> {
    let filhos = std::fs::read_to_string(format!("/proc/{pid}/task/{pid}/children")).ok()?;
    let filho: u32 = filhos.split_whitespace().next()?.parse().ok()?;
    std::fs::read_link(format!("/proc/{filho}/fd/0")).ok().filter(|p| p.starts_with("/dev/pts/"))
}
/// A janela mudou de tamanho: avisa o terminal sem escrever nada nele (o programa aberto se redesenha). Só no Linux.
pub fn redimensionar(aba: u32, colunas: u16, linhas: u16) -> Result<(), String> {
    if !tamanho_valido(colunas, linhas) { return Err("Tamanho de terminal inválido".into()); }
    if !cfg!(target_os = "linux") { return Ok(()); }
    let Some(pid) = SESSOES.lock().ok().and_then(|g| g.get(&aba).map(|s| s.filho.id())) else { return Ok(()) };
    let Some(pts) = pts_de(pid) else { return Ok(()) };
    Command::new("stty").arg("-F").arg(pts).args(["cols", &colunas.to_string(), "rows", &linhas.to_string()])
        .stdin(Stdio::null()).stdout(Stdio::null()).stderr(Stdio::null()).status().map(|_| ()).map_err(|e| e.to_string())
}

#[cfg(test)]
mod testes {
    use super::*;
    #[test]
    fn root_e_recusado() {
        assert!(eh_root("Name:\tx\nUid:\t0\t0\t0\t0\n"));
        assert!(eh_root("Uid:\t1000\t0\t0\t0\n"));
        assert!(!eh_root("Uid:\t1000\t1000\t1000\t1000\n"));
        assert!(eh_root(""));
    }
    #[test]
    fn partida_local_fica_na_pasta_da_pessoa() {
        let l = linha_de_partida_local(100, 30, "");
        assert!(l.starts_with("stty cols 100 rows 30;")); assert!(!l.contains("/root")); assert!(l.contains(".local/bin:$PATH")); assert_eq!(l.matches('\n').count(), 1);
        assert!(linha_de_partida_local(100, 30, "vlop-clean").contains("cd \"$HOME/vetorial/vlop-clean\""));
    }
    #[cfg(target_os = "linux")]
    #[test]
    fn acha_o_terminal_do_script_e_muda_o_tamanho() {
        let mut f = Command::new("script").args(["-qf", "/dev/null"]).stdin(Stdio::piped()).stdout(Stdio::piped()).stderr(Stdio::null()).spawn().unwrap();
        let mut pts = None;
        for _ in 0..50 { pts = pts_de(f.id()); if pts.is_some() { break; } std::thread::sleep(std::time::Duration::from_millis(50)); }
        let pts = pts.expect("sem /dev/pts");
        assert!(Command::new("stty").arg("-F").arg(&pts).args(["cols", "133", "rows", "41"]).status().unwrap().success());
        let o = Command::new("stty").arg("-F").arg(&pts).arg("size").output().unwrap();
        assert_eq!(String::from_utf8_lossy(&o.stdout).trim(), "41 133");
        let _ = f.kill(); let _ = f.wait();
    }
    #[test]
    fn tamanho_dentro_dos_limites() {
        assert!(tamanho_valido(80, 24)); assert!(tamanho_valido(400, 200));
        assert!(!tamanho_valido(10, 24)); assert!(!tamanho_valido(80, 2)); assert!(!tamanho_valido(500, 24));
    }
    #[test]
    fn linha_de_partida_so_tem_numeros_do_lado_de_fora() {
        let l = linha_de_partida(120, 30);
        assert!(l.starts_with("stty cols 120 rows 30;")); assert!(l.ends_with("clear\n"));
        assert_eq!(l.matches('\n').count(), 1);
    }
}

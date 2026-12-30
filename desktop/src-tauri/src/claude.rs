// Claude ao vivo: conversa com o Claude Code do próprio Linux (stream-json), prévia do projeto, plugins e tradutor local.
// Nunca usa shell: programa e argumentos separados, valores conferidos aqui. Nunca roda como root.
use std::io::{BufRead, BufReader, Write};
use std::path::{Path, PathBuf};
use std::process::{Child, ChildStdin, Command, Stdio};
use std::sync::Mutex;
use tauri::{AppHandle, Emitter};

struct Sessao { filho: Child, entrada: ChildStdin }
static SESSAO: Mutex<Option<Sessao>> = Mutex::new(None);
static PREVIA: Mutex<Option<Child>> = Mutex::new(None);
pub const PORTA_DA_PREVIA: u16 = 4321;
const TRADUTOR: &str = include_str!("traduzir.py");

const REGRAS: &str = "Você está no DeepNux. A pessoa fala português: escreva em português simples. Nunca faça git commit nem git push sem ela pedir: o app tem um botão de aprovação depois que ela testa a prévia.";
const EQUIPE: &str = " Quando o pedido tiver partes independentes (telas, textos, código), divida entre subagentes em paralelo.";

pub fn projeto_valido(n: &str) -> bool {
    n.is_empty() || (n.len() <= 80 && !n.starts_with(['.', '-']) && n.chars().all(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '-' | '_')))
}
pub fn modo_valido(m: &str) -> bool { matches!(m, "default" | "acceptEdits" | "plan") }
pub fn modelo_valido(m: &str) -> bool { matches!(m, "opus" | "sonnet" | "haiku") }
pub fn sessao_valida(s: &str) -> bool { s.len() == 36 && s.chars().all(|c| c.is_ascii_hexdigit() || c == '-') && !s.starts_with('-') }
pub fn plugin_valido(p: &str) -> bool {
    p.len() <= 120 && !p.starts_with('-') && p.matches('@').count() == 1 && p.chars().all(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '-' | '_' | '@'))
}

pub fn casa() -> Result<PathBuf, String> {
    if !cfg!(target_os = "linux") { return Err("O Claude ao vivo funciona só no Linux".into()); }
    let status = std::fs::read_to_string("/proc/self/status").map_err(|e| e.to_string())?;
    if crate::terminal::eh_root(&status) { return Err("Abra o DeepNux com o seu usuário comum, nunca como administrador.".into()); }
    std::env::var_os("HOME").map(PathBuf::from).ok_or_else(|| "Sem pasta pessoal".into())
}
fn pasta(projeto: &str) -> Result<PathBuf, String> {
    if !projeto_valido(projeto) { return Err("Nome de projeto inválido".into()); }
    let p = casa()?.join("vetorial").join(projeto);
    if !p.is_dir() { return Err(format!("Não achei a pasta {}", p.display())); }
    Ok(p)
}
fn claude() -> Result<Command, String> {
    let casa = casa()?;
    let local = casa.join(".local/bin/claude");
    let mut c = Command::new(if local.is_file() { local } else { PathBuf::from("claude") });
    let path = std::env::var("PATH").unwrap_or_default();
    c.env("PATH", format!("{}:{path}", casa.join(".local/bin").display()));
    Ok(c)
}

/// Pastas com git dentro de ~/vetorial ("" é a própria ~/vetorial).
pub fn projetos() -> Result<Vec<String>, String> {
    let base = casa()?.join("vetorial");
    let mut v: Vec<String> = std::fs::read_dir(&base).map(|d| d.flatten()
        .filter(|e| e.path().join(".git").exists())
        .filter_map(|e| e.file_name().into_string().ok())
        .filter(|n| !n.is_empty() && projeto_valido(n)).collect()).unwrap_or_default();
    v.sort();
    if base.is_dir() { v.insert(0, String::new()); }
    Ok(v)
}

fn memoria(base: &Path) -> Option<PathBuf> {
    [base.join("vetorial-cerebro"), base.to_path_buf()].into_iter().find(|p| p.join("ESTADO.md").is_file())
}

/// Baixa a versão nova do Second Mind antes de cada pedido. Só avança (`--ff-only`), nunca pede senha e desiste em 15 s.
/// Ok(true) = conferido; Ok(false) = não há cópia com git para atualizar.
pub fn atualizar_memoria() -> Result<bool, String> {
    let Some(c) = memoria(&casa()?.join("vetorial")) else { return Ok(false) };
    puxar(&c)
}
fn puxar(c: &Path) -> Result<bool, String> {
    if !c.join(".git").exists() { return Ok(false); }
    let mut g = Command::new("timeout");
    g.args(["15", "git", "-C"]).arg(c).args(["pull", "--ff-only", "--quiet"]).env("GIT_TERMINAL_PROMPT", "0");
    saida_de(g, "Não consegui atualizar a memória").map(|_| true)
}

pub fn argumentos(modo: &str, modelo: &str, retomar: Option<&str>, equipe: bool, cerebro: Option<&Path>) -> Result<Vec<String>, String> {
    if !modo_valido(modo) { return Err("Modo inválido".into()); }
    if !modelo_valido(modelo) { return Err("Modelo inválido".into()); }
    let mut regras = REGRAS.to_string();
    if equipe { regras.push_str(EQUIPE); }
    let mut a: Vec<String> = ["-p", "--input-format", "stream-json", "--output-format", "stream-json", "--verbose", "--permission-prompt-tool", "stdio", "--permission-mode", modo, "--model", modelo].iter().map(|s| s.to_string()).collect();
    if let Some(c) = cerebro {
        regras.push_str(&format!(" Antes de mexer em um app, leia {}/ESTADO.md; ao terminar, atualize o item como o CLAUDE.md de lá manda. Se perguntarem onde paramos ou o que falta, leia o ESTADO.md de novo antes de responder: ele muda entre um pedido e outro.", c.display()));
        a.push(format!("--add-dir={}", c.display()));
    }
    a.push(format!("--append-system-prompt={regras}"));
    if let Some(s) = retomar {
        if !sessao_valida(s) { return Err("Conversa inválida".into()); }
        a.push(format!("--resume={s}"));
    }
    Ok(a)
}

pub fn fechar() {
    if let Ok(mut g) = SESSAO.lock() {
        if let Some(mut s) = g.take() { let _ = s.filho.kill(); let _ = s.filho.wait(); }
    }
}

/// `vez` volta em cada evento, para a tela ignorar o que sobrar de uma conversa já fechada.
pub fn abrir(app: AppHandle, vez: u32, projeto: &str, modo: &str, modelo: &str, retomar: Option<&str>, equipe: bool) -> Result<(), String> {
    let onde = pasta(projeto)?;
    let cerebro = memoria(&casa()?.join("vetorial"));
    let mut c = claude()?;
    c.args(argumentos(modo, modelo, retomar, equipe, cerebro.as_deref())?).current_dir(onde).stdin(Stdio::piped()).stdout(Stdio::piped()).stderr(Stdio::piped());
    fechar();
    let mut filho = c.spawn().map_err(|e| format!("Não achei o Claude Code. Instale pelo Terminal. ({e})"))?;
    let entrada = filho.stdin.take().ok_or("Claude sem entrada")?;
    let saida = filho.stdout.take().ok_or("Claude sem saída")?;
    let erro = filho.stderr.take().ok_or("Claude sem saída de erro")?;
    if let Ok(mut g) = SESSAO.lock() { *g = Some(Sessao { filho, entrada }); }
    let erros = std::thread::spawn(move || {
        let mut fim = String::new();
        for l in BufReader::new(erro).lines().map_while(Result::ok) { fim = l.chars().take(400).collect(); }
        fim
    });
    std::thread::spawn(move || {
        for l in BufReader::new(saida).lines().map_while(Result::ok) { let _ = app.emit("claude-linha", (vez, l)); }
        let _ = app.emit("claude-fim", (vez, erros.join().unwrap_or_default()));
    });
    Ok(())
}

pub fn enviar(linha: &str) -> Result<(), String> {
    if linha.len() > 1_000_000 || linha.contains('\n') { return Err("Mensagem inválida".into()); }
    let mut g = SESSAO.lock().map_err(|_| "Claude ocupado".to_string())?;
    let s = g.as_mut().ok_or("A conversa não está aberta")?;
    writeln!(s.entrada, "{linha}").and_then(|_| s.entrada.flush()).map_err(|e| e.to_string())
}

fn saida_de(mut c: Command, falha: &str) -> Result<String, String> {
    let o = c.stdin(Stdio::null()).output().map_err(|e| format!("{falha}: {e}"))?;
    if !o.status.success() { return Err(format!("{falha}: {}", String::from_utf8_lossy(&o.stderr).chars().take(300).collect::<String>())); }
    Ok(String::from_utf8_lossy(&o.stdout).into_owned())
}
pub fn plugins() -> Result<String, String> {
    let mut c = claude()?;
    c.args(["plugin", "list", "--json", "--available"]);
    saida_de(c, "Não consegui listar os plugins")
}
pub fn instalar_plugin(id: &str) -> Result<(), String> {
    if !plugin_valido(id) { return Err("Plugin inválido".into()); }
    let mut c = claude()?;
    c.args(["plugin", "install", id]);
    saida_de(c, "Não consegui instalar").map(|_| ())
}

/// Como servir a prévia: o `npm run dev` do projeto ou, para site simples, os arquivos parados.
pub fn plano_da_previa(raiz: &Path) -> Option<(PathBuf, bool)> {
    let tem_dev = |p: &Path| std::fs::read_to_string(p.join("package.json")).map(|t| t.contains("\"dev\"")).unwrap_or(false);
    for d in ["", "app", "web", "site"] { let p = raiz.join(d); if tem_dev(&p) { return Some((p, true)); } }
    for d in ["", "public", "app", "web", "site"] { let p = raiz.join(d); if p.join("index.html").is_file() { return Some((p, false)); } }
    None
}

pub fn desligar_previa() {
    if let Ok(mut g) = PREVIA.lock() {
        if let Some(mut f) = g.take() {
            // o npm abre filhos: encerra o grupo inteiro
            if cfg!(target_os = "linux") { let _ = Command::new("kill").args(["-TERM", "--", &format!("-{}", f.id())]).status(); }
            let _ = f.kill(); let _ = f.wait();
        }
    }
}
pub fn ligar_previa(projeto: &str) -> Result<String, String> {
    let (onde, npm) = plano_da_previa(&pasta(projeto)?).ok_or("Este projeto não tem página web para mostrar.")?;
    desligar_previa();
    let porta = PORTA_DA_PREVIA.to_string();
    if std::net::TcpStream::connect(("127.0.0.1", PORTA_DA_PREVIA)).is_ok() { return Err(format!("A porta {porta} já está em uso por outro programa.")); }
    let mut c = if npm { let mut c = Command::new("npm"); c.args(["run", "dev", "--", "--port", &porta, "--strictPort", "--host", "127.0.0.1"]); c }
        else { let mut c = Command::new("python3"); c.args(["-m", "http.server", &porta, "--bind", "127.0.0.1"]); c };
    c.current_dir(onde).stdin(Stdio::null()).stdout(Stdio::null()).stderr(Stdio::null());
    #[cfg(unix)]
    { use std::os::unix::process::CommandExt; c.process_group(0); }
    let f = c.spawn().map_err(|e| format!("Não consegui ligar a prévia: {e}"))?;
    if let Ok(mut g) = PREVIA.lock() { *g = Some(f); }
    for _ in 0..60 {
        std::thread::sleep(std::time::Duration::from_millis(500));
        if std::net::TcpStream::connect(("127.0.0.1", PORTA_DA_PREVIA)).is_ok() { return Ok(format!("http://localhost:{porta}/")); }
    }
    desligar_previa();
    Err("A prévia não respondeu. Confira no Terminal se o projeto já teve o npm install.".into())
}

fn dir_do_tradutor() -> Result<PathBuf, String> { Ok(casa()?.join(".local/share/deepnux/tradutor")) }
/// Grava o script e diz se o modelo já está instalado.
pub fn estado_do_tradutor() -> Result<bool, String> {
    let d = dir_do_tradutor()?;
    std::fs::create_dir_all(&d).map_err(|e| e.to_string())?;
    std::fs::write(d.join("traduzir.py"), TRADUTOR).map_err(|e| e.to_string())?;
    Ok(d.join("venv/bin/python").exists() && d.join("modelo/sentencepiece.model").is_file())
}
pub fn traduzir(texto: &str) -> Result<String, String> {
    if texto.len() > 40_000 { return Err("Texto grande demais para traduzir".into()); }
    let d = dir_do_tradutor()?;
    let mut f = Command::new(d.join("venv/bin/python")).arg("-I").arg(d.join("traduzir.py"))
        .stdin(Stdio::piped()).stdout(Stdio::piped()).stderr(Stdio::null()).spawn().map_err(|e| e.to_string())?;
    f.stdin.take().ok_or("Tradutor sem entrada")?.write_all(texto.as_bytes()).map_err(|e| e.to_string())?;
    let o = f.wait_with_output().map_err(|e| e.to_string())?;
    if !o.status.success() { return Err("O tradutor falhou".into()); }
    String::from_utf8(o.stdout).map_err(|e| e.to_string())
}

#[cfg(test)]
mod testes {
    use super::*;
    #[test]
    fn so_valores_conhecidos() {
        assert!(projeto_valido("") && projeto_valido("Venus-core"));
        assert!(!projeto_valido("..") && !projeto_valido("a/b") && !projeto_valido("-x") && !projeto_valido(".git"));
        assert!(!modo_valido("bypassPermissions") && !modelo_valido("x --y"));
        assert!(sessao_valida("f59cae65-ef48-4aca-a73b-e7a4cb4413f3") && !sessao_valida("--dangerously-skip-permissions------"));
        assert!(plugin_valido("frontend-design@anthropic-plugin-directory") && !plugin_valido("--all@x") && !plugin_valido("a b@c") && !plugin_valido("semarroba"));
    }
    #[test]
    fn argumentos_nunca_pulam_permissoes() {
        let a = argumentos("acceptEdits", "sonnet", None, true, None).unwrap().join(" ");
        assert!(a.contains("--permission-prompt-tool stdio") && a.contains("subagentes") && !a.contains("dangerously") && !a.contains("--resume"));
        assert!(argumentos("bypassPermissions", "sonnet", None, false, None).is_err());
        assert!(argumentos("plan", "opus", Some("x"), false, None).is_err());
    }
    #[cfg(target_os = "linux")]
    #[test]
    fn memoria_puxa_a_versao_nova() {
        let d = std::env::temp_dir().join(format!("dn-memoria-{}", std::process::id()));
        std::fs::create_dir_all(&d).unwrap();
        let git = |onde: &Path, a: &[&str]| assert!(Command::new("git").arg("-C").arg(onde).args(["-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false"]).args(a).status().unwrap().success());
        let (origem, copia) = (d.join("origem"), d.join("copia"));
        std::fs::create_dir_all(&origem).unwrap();
        assert_eq!(puxar(&origem), Ok(false));
        git(&origem, &["init", "-q"]);
        std::fs::write(origem.join("ESTADO.md"), "velho").unwrap();
        git(&origem, &["add", "."]); git(&origem, &["commit", "-qm", "1"]);
        git(&d, &["clone", "-q", "origem", "copia"]);
        std::fs::write(origem.join("ESTADO.md"), "novo").unwrap();
        git(&origem, &["commit", "-qam", "2"]);
        assert_eq!(puxar(&copia), Ok(true));
        assert_eq!(std::fs::read_to_string(copia.join("ESTADO.md")).unwrap(), "novo");
        std::fs::remove_dir_all(&origem).unwrap();
        assert!(puxar(&copia).is_err());
        std::fs::remove_dir_all(&d).unwrap();
    }
    #[test]
    fn plano_da_previa_acha_o_site() {
        let d = std::env::temp_dir().join(format!("dn-previa-{}", std::process::id()));
        std::fs::create_dir_all(d.join("app")).unwrap();
        assert!(plano_da_previa(&d).is_none());
        std::fs::write(d.join("app/index.html"), "x").unwrap();
        assert_eq!(plano_da_previa(&d), Some((d.join("app"), false)));
        std::fs::write(d.join("app/package.json"), "{\"scripts\":{\"dev\":\"vite\"}}").unwrap();
        assert_eq!(plano_da_previa(&d), Some((d.join("app"), true)));
        std::fs::remove_dir_all(&d).unwrap();
    }
}

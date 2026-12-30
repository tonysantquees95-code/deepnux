// Atualização do DeepNux por dentro: baixa o instalador novo (com progresso), confere o arquivo e abre o instalador.
// Só usa curl.exe e certutil.exe do Windows, sempre com argumentos separados (nunca por shell).
use serde::Serialize;
use std::path::PathBuf;
use std::process::{Command, Stdio};
use std::sync::Mutex;

#[derive(Serialize, Default, Clone, Debug)]
pub struct EstadoAtualizacao {
    pub ativo: bool,
    pub baixado: u64,
    pub total: u64,
    pub pronto: bool,
    pub erro: Option<String>,
}

static ESTADO: Mutex<Option<EstadoAtualizacao>> = Mutex::new(None);
/// Instalador já baixado e conferido: caminho (pasta imprevisível) + SHA-256 esperado, para reconferir ao instalar.
static PRONTO: Mutex<Option<(PathBuf, String)>> = Mutex::new(None);

pub fn estado() -> EstadoAtualizacao { ESTADO.lock().ok().and_then(|g| g.clone()).unwrap_or_default() }
fn mudar(f: impl FnOnce(&mut EstadoAtualizacao)) { if let Ok(mut g) = ESTADO.lock() { f(g.get_or_insert_with(Default::default)); } }

// ---------- validações e contas (puras, testadas) ----------
/// Só o instalador do DeepNux publicado nas releases do repositório dele:
/// https://github.com/tonysantquees95-code/<deepnux|vynx>/releases/download/<tag>/<VynxSetup.exe|DeepNuxSetup.exe>.
/// Aceita o nome antigo e o novo (repositório e arquivo) durante a transição da renomeação de 2026-12-11.
/// O download segue o redirecionamento do GitHub, sempre em https.
pub fn url_valida(u: &str) -> bool {
    if u.chars().any(|c| c.is_whitespace() || matches!(c, '"' | '^' | '&' | '|' | '<' | '>' | '%' | '?' | '#' | '\\')) {
        return false;
    }
    let Some(resto) = u.strip_prefix("https://github.com/tonysantquees95-code/") else { return false };
    let partes: Vec<&str> = resto.split('/').collect();
    partes.len() == 5
        && (partes[0].eq_ignore_ascii_case("deepnux") || partes[0].eq_ignore_ascii_case("vynx"))
        && partes[1] == "releases" && partes[2] == "download" && !partes[3].is_empty()
        && ["VynxSetup.exe", "DeepNuxSetup.exe"].iter().any(|a| partes[4].eq_ignore_ascii_case(a))
}
/// SHA-256 obrigatório: sem o código de conferência publicado, a atualização é recusada.
pub fn sha_valido(s: &str) -> bool { s.len() == 64 && s.chars().all(|c| c.is_ascii_hexdigit()) }
/// O hash que o `certutil -hashfile` imprime: a segunda linha, sem espaços.
pub fn hash_do_certutil(saida: &str) -> Option<String> {
    let h: String = saida.lines().nth(1)?.chars().filter(|c| !c.is_whitespace()).collect::<String>().to_lowercase();
    (h.len() == 64 && h.chars().all(|c| c.is_ascii_hexdigit())).then_some(h)
}
/// Pasta nova e imprevisível para o instalador (nada de caminho fixo no temp, que outro programa
/// poderia trocar entre a conferência e a instalação). `create_dir` falha se já existir.
fn pasta_nova() -> Result<PathBuf, String> {
    static CONTADOR: std::sync::atomic::AtomicU64 = std::sync::atomic::AtomicU64::new(0);
    for _ in 0..16 {
        let n = CONTADOR.fetch_add(1, std::sync::atomic::Ordering::Relaxed);
        let nanos = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_nanos()).unwrap_or(0);
        let pasta = std::env::temp_dir().join(format!("deepnux-atualizacao-{}-{nanos}-{n}", std::process::id()));
        match std::fs::create_dir(&pasta) {
            Ok(()) => return Ok(pasta),
            Err(e) if e.kind() == std::io::ErrorKind::AlreadyExists => continue,
            Err(e) => return Err(format!("Não consegui preparar a pasta da atualização: {e}")),
        }
    }
    Err("Não consegui preparar a pasta da atualização.".into())
}

/// SHA-256 do arquivo: pelo certutil no Windows, pelo sha256sum no Linux.
fn sha_do_arquivo(arquivo: &std::path::Path) -> Result<String, String> {
    let mut h = if cfg!(windows) { let mut c = Command::new("certutil.exe"); c.arg("-hashfile").arg(arquivo).arg("SHA256"); c } else { let mut c = Command::new("sha256sum"); c.arg(arquivo); c };
    let saida = sem_janela(&mut h).output().map_err(|e| format!("Não consegui conferir o arquivo: {e}"))?;
    let t = String::from_utf8_lossy(&saida.stdout);
    let lido = if cfg!(windows) { hash_do_certutil(&t) } else { t.split_whitespace().next().filter(|x| sha_valido(x)).map(str::to_lowercase) };
    lido.ok_or_else(|| "Não consegui conferir o arquivo".into())
}
pub fn conferir_sha(arquivo: &std::path::Path, esperado: &str) -> Result<(), String> {
    if sha_do_arquivo(arquivo)? != esperado.to_lowercase() {
        return Err("O arquivo baixado não confere com o publicado. Ele foi apagado; tente de novo.".into());
    }
    Ok(())
}

fn sem_janela(c: &mut Command) -> &mut Command {
    #[cfg(windows)]
    { use std::os::windows::process::CommandExt; c.creation_flags(0x0800_0000); }
    c
}

/// Baixa o instalador, mostrando quanto já veio, e confere tamanho e SHA-256 (obrigatório).
pub fn baixar(url: String, tamanho: u64, sha256: String) -> Result<(), String> {
    if !url_valida(&url) { return Err("Endereço de atualização não aceito".into()); }
    if !sha_valido(&sha256) { return Err("Sem o código de conferência (SHA-256) da versão, não baixo a atualização".into()); }
    {
        let mut g = ESTADO.lock().map_err(|_| "Estado interno bloqueado".to_string())?;
        if g.as_ref().map(|e| e.ativo).unwrap_or(false) { return Err("A atualização já está sendo baixada".into()); }
        *g = Some(EstadoAtualizacao { ativo: true, total: tamanho, ..Default::default() });
    }
    std::thread::spawn(move || {
        let r = baixar_e_conferir(&url, tamanho, &sha256);
        mudar(|e| {
            e.ativo = false;
            match r {
                Ok(caminho) => {
                    if let Ok(mut p) = PRONTO.lock() {
                        if let Some((antigo, _)) = p.take() {
                            if let Some(pasta) = antigo.parent() { let _ = std::fs::remove_dir_all(pasta); }
                        }
                        *p = Some((caminho, sha256.clone()));
                    }
                    e.pronto = true;
                }
                Err(m) => e.erro = Some(m),
            }
        });
    });
    Ok(())
}

fn baixar_e_conferir(url: &str, tamanho: u64, sha256: &str) -> Result<PathBuf, String> {
    let pasta = pasta_nova()?;
    let dest = pasta.join("VynxSetup.exe");
    let resultado = baixar_para(url, tamanho, sha256, &dest);
    if resultado.is_err() { let _ = std::fs::remove_dir_all(&pasta); }
    resultado.map(|()| dest)
}

fn baixar_para(url: &str, tamanho: u64, sha256: &str, dest: &std::path::Path) -> Result<(), String> {
    let mut c = Command::new("curl.exe");
    c.args(["-L", "--proto", "=https", "--proto-redir", "=https", "--fail", "--silent", "--show-error", "--retry", "3", "-o"]).arg(dest).arg(url).stderr(Stdio::piped());
    let mut filho = sem_janela(&mut c).spawn().map_err(|e| format!("Não consegui baixar: {e}"))?;
    loop {
        match filho.try_wait().map_err(|e| e.to_string())? {
            Some(s) => {
                if !s.success() {
                    return Err("O download falhou. Verifique a internet e tente de novo.".into());
                }
                break;
            }
            None => {
                let atual = std::fs::metadata(dest).map(|m| m.len()).unwrap_or(0);
                mudar(|e| e.baixado = atual);
                std::thread::sleep(std::time::Duration::from_millis(300));
            }
        }
    }
    let final_ = std::fs::metadata(dest).map(|m| m.len()).unwrap_or(0);
    mudar(|e| e.baixado = final_);
    if final_ < 1_000_000 || (tamanho > 0 && final_ != tamanho) {
        return Err("O arquivo baixado veio incompleto. Tente de novo.".into());
    }
    conferir_sha(dest, sha256)
}

/// Abre o instalador já baixado, reconferindo o SHA-256 na hora (o arquivo pode ter sido trocado
/// depois do download). O app fecha em seguida para o instalador poder trocar os arquivos.
pub fn abrir_instalador() -> Result<(), String> {
    let (arquivo, sha256) = PRONTO.lock().ok().and_then(|g| g.clone()).ok_or("Baixe a atualização primeiro")?;
    if !estado().pronto || !arquivo.exists() { return Err("Baixe a atualização primeiro".into()); }
    if !sha_valido(&sha256) || conferir_sha(&arquivo, &sha256).is_err() {
        if let Some(pasta) = arquivo.parent() { let _ = std::fs::remove_dir_all(pasta); }
        if let Ok(mut p) = PRONTO.lock() { *p = None; }
        mudar(|e| e.pronto = false);
        return Err("O arquivo baixado não confere com o publicado. Baixe de novo.".into());
    }
    Command::new(&arquivo).spawn().map(|_| ()).map_err(|e| format!("Não consegui abrir o instalador: {e}"))
}

#[cfg(test)]
mod testes {
    use super::*;
    #[test]
    fn so_aceita_o_instalador_do_deepnux_nas_releases_dele() {
        // nome novo e antigo do repositório, na transição
        assert!(url_valida("https://github.com/tonysantquees95-code/deepnux/releases/download/1.12/VynxSetup.exe"));
        assert!(url_valida("https://github.com/tonysantquees95-code/vynx/releases/download/1.12/VynxSetup.exe"));
        assert!(!url_valida("https://github.com/tonysantquees95-code/outro/releases/download/1.12/VynxSetup.exe"));
        assert!(!url_valida("https://exemplo.com/tonysantquees95-code/vynx/releases/download/1.12/VynxSetup.exe"));
        assert!(!url_valida("https://github.com/tonysantquees95-code/vynx/releases/download/1.12/Outro.exe"));
        assert!(!url_valida("https://github.com/tonysantquees95-code/vynx/releases/download/1.12/VynxSetup.exe&calc"));
        assert!(!url_valida("http://github.com/tonysantquees95-code/vynx/releases/download/1.12/VynxSetup.exe"));
    }
    #[test]
    fn hash_do_certutil_pega_a_segunda_linha() {
        let h = "a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90";
        let saida = format!("SHA256 hash of C:\\x\\VynxSetup.exe:\r\n{}\r\nCertUtil: -hashfile command completed successfully.\r\n", h.to_uppercase());
        assert_eq!(hash_do_certutil(&saida).as_deref(), Some(h));
        assert!(hash_do_certutil("erro").is_none());
        assert!(hash_do_certutil("x\r\nabc\r\n").is_none());
    }
    #[test]
    fn sha_e_obrigatorio_e_de_64_digitos() {
        assert!(!sha_valido("")); assert!(sha_valido(&"a".repeat(64)));
        assert!(!sha_valido("xyz")); assert!(!sha_valido(&"g".repeat(64)));
    }
    #[test]
    fn confere_o_codigo_de_um_arquivo_de_verdade() {
        let f = std::env::temp_dir().join(format!("dn-sha-{}", std::process::id()));
        std::fs::write(&f, b"abc").unwrap();
        assert!(conferir_sha(&f, "BA7816BF8F01CFEA414140DE5DAE2223B00361A396177A9CB410FF61F20015AD").is_ok());
        assert!(conferir_sha(&f, &"0".repeat(64)).unwrap_err().contains("não confere"));
        let _ = std::fs::remove_file(&f);
    }
}

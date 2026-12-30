// Projetos do GitHub: o projeto mora lá; aqui fica só uma cópia em ~/vetorial, baixada quando a pessoa vai mexer nele.
// Sempre `git` com argumentos separados (nunca shell), nomes conferidos e nunca como root.
// O token (só de leitura) vai pelo ambiente do git, nunca na linha de comando, e não fica gravado no .git.
use crate::claude::{casa, projeto_valido};
use serde::Serialize;
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};

#[derive(Serialize, Debug, Default, PartialEq)]
pub struct Copia { pub pasta: String, pub origem: String, pub ramo: String, pub mudados: u32, pub a_enviar: u32, pub atras: u32 }
#[derive(Serialize, Debug, Default, PartialEq)]
pub struct Mudancas { pub ramo: String, pub arquivos: Vec<String>, pub segredos: Vec<String>, pub a_enviar: u32 }

/// "dono/repositório", só com os caracteres que o GitHub aceita.
pub fn repo_valido(completo: &str) -> bool {
    let Some((dono, nome)) = completo.split_once('/') else { return false };
    !dono.is_empty() && dono.len() <= 39 && !dono.starts_with('-') && dono.chars().all(|c| c.is_ascii_alphanumeric() || c == '-') && !nome.is_empty() && projeto_valido(nome)
}
pub fn token_valido(t: &str) -> bool { t.is_empty() || ((20..=255).contains(&t.len()) && t.chars().all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '-')) }

/// O endereço do GitHub vira "dono/repositório"; qualquer outro lugar vira vazio.
pub fn origem_de(url: &str) -> String {
    let u = url.trim();
    let resto = ["https://github.com/", "git@github.com:", "ssh://git@github.com/"].iter().find_map(|p| u.strip_prefix(p)).unwrap_or("");
    let limpo = resto.trim_end_matches('/').trim_end_matches(".git");
    if repo_valido(limpo) { limpo.to_string() } else { String::new() }
}

fn base64(b: &[u8]) -> String {
    const L: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    b.chunks(3).map(|c| {
        let n = (u32::from(c[0]) << 16) | (u32::from(*c.get(1).unwrap_or(&0)) << 8) | u32::from(*c.get(2).unwrap_or(&0));
        (0..4).map(|i| if i <= c.len() { L[(n >> (18 - 6 * i)) as usize & 63] as char } else { '=' }).collect::<String>()
    }).collect()
}

/// `git` com prazo, sem perguntar senha. Com token, a leitura do GitHub usa o token só nesta chamada.
fn git(prazo: u32, onde: Option<&Path>, token: &str) -> Command {
    let mut c = Command::new("timeout");
    c.args([&prazo.to_string(), "git"]);
    if let Some(p) = onde { c.arg("-C").arg(p); }
    c.env("GIT_TERMINAL_PROMPT", "0").env("GIT_OPTIONAL_LOCKS", "0").env("LC_ALL", "C").stdin(Stdio::null());
    if !token.is_empty() {
        c.env("GIT_CONFIG_COUNT", "1").env("GIT_CONFIG_KEY_0", "http.https://github.com/.extraheader")
            .env("GIT_CONFIG_VALUE_0", format!("AUTHORIZATION: basic {}", base64(format!("x-access-token:{token}").as_bytes())));
    }
    c
}
fn rodar(mut c: Command) -> Result<String, String> {
    let o = c.output().map_err(|e| format!("Não achei o git neste computador ({e})."))?;
    if o.status.success() { return Ok(String::from_utf8_lossy(&o.stdout).into_owned()); }
    Err(explicar(&String::from_utf8_lossy(&o.stderr), o.status.code()))
}
/// O erro do git em português simples; o que não é conhecido volta cortado, sem inventar causa.
pub fn explicar(erro: &str, codigo: Option<i32>) -> String {
    let e = erro.to_lowercase();
    if codigo == Some(124) { return "Demorou demais e parei. Confira a internet e tente de novo.".into(); }
    if e.contains("could not resolve host") || e.contains("failed to connect") { return "Sem conexão com o GitHub.".into(); }
    if e.contains("could not read username") || e.contains("authentication failed") || e.contains("permission denied") || e.contains("403") { return "O GitHub não aceitou: o git deste computador ainda não está ligado à sua conta com licença para isto.".into(); }
    if e.contains("repository not found") { return "O GitHub não achou esse projeto com a sua conta. Confira se o token enxerga esse repositório.".into(); }
    if e.contains("fetch first") || e.contains("non-fast-forward") || e.contains("not possible to fast-forward") || e.contains("divergent") { return "O GitHub tem mudanças mais novas que as deste computador. Peça ao Claude para juntar as duas.".into(); }
    if e.contains("would be overwritten") { return "Há arquivos mudados aqui que a versão do GitHub também mudou. Peça ao Claude para juntar as duas.".into(); }
    if e.contains("no space left") { return "O disco está cheio.".into(); }
    let l = erro.lines().rev().find(|l| !l.trim().is_empty()).unwrap_or("o git não disse o motivo");
    format!("O git não conseguiu: {}", l.trim().chars().take(200).collect::<String>())
}

fn base() -> Result<PathBuf, String> { Ok(casa()?.join("vetorial")) }
fn pasta(nome: &str) -> Result<PathBuf, String> {
    if nome.is_empty() || !projeto_valido(nome) { return Err("Nome de projeto inválido".into()); }
    let p = base()?.join(nome);
    if !p.join(".git").exists() { return Err(format!("Não achei a cópia de {nome} neste computador.")); }
    Ok(p)
}

/// Lê o `git status --porcelain=v2 --branch`: ramo, quantos arquivos mudaram e quanto falta enviar ou receber.
pub fn ler_status(txt: &str) -> (String, u32, u32, u32) {
    let (mut ramo, mut mudados, mut frente, mut atras) = (String::new(), 0, 0, 0);
    for l in txt.lines() {
        if let Some(r) = l.strip_prefix("# branch.head ") { ramo = r.trim().to_string(); }
        else if let Some(r) = l.strip_prefix("# branch.ab ") {
            let mut n = r.split_whitespace().map(|x| x[1..].parse().unwrap_or(0));
            frente = n.next().unwrap_or(0); atras = n.next().unwrap_or(0);
        } else if !l.starts_with('#') && !l.trim().is_empty() { mudados += 1; }
    }
    (ramo, mudados, frente, atras)
}
fn copia_de(p: &Path, nome: &str) -> Copia {
    let mut o = git(10, Some(p), ""); o.args(["remote", "get-url", "origin"]);
    let mut s = git(20, Some(p), ""); s.args(["status", "--porcelain=v2", "--branch"]);
    let (ramo, mudados, a_enviar, atras) = ler_status(&rodar(s).unwrap_or_default());
    Copia { pasta: nome.to_string(), origem: origem_de(&rodar(o).unwrap_or_default()), ramo, mudados, a_enviar, atras }
}
/// As cópias que já existem em ~/vetorial.
pub fn listar() -> Result<Vec<Copia>, String> {
    let b = base()?;
    Ok(crate::claude::projetos()?.into_iter().filter(|n| !n.is_empty()).map(|n| copia_de(&b.join(&n), &n)).collect())
}

/// Baixa para uma pasta provisória e só depois põe no lugar: download pela metade nunca vira projeto.
pub fn baixar_em(base: &Path, url: &str, nome: &str, token: &str) -> Result<Copia, String> {
    let destino = base.join(nome);
    if destino.exists() { return Err(format!("Já existe uma pasta {nome} em vetorial neste computador.")); }
    std::fs::create_dir_all(base).map_err(|e| format!("Não consegui criar a pasta vetorial: {e}"))?;
    let provisoria = base.join(format!(".baixando-{nome}"));
    let _ = std::fs::remove_dir_all(&provisoria);
    let mut c = git(1800, None, token);
    c.args(["clone", "--quiet", "--", url]).arg(&provisoria);
    if let Err(e) = rodar(c) { let _ = std::fs::remove_dir_all(&provisoria); return Err(e); }
    std::fs::rename(&provisoria, &destino).map_err(|e| e.to_string())?;
    Ok(copia_de(&destino, nome))
}
pub fn baixar(completo: &str, token: &str) -> Result<Copia, String> {
    if !repo_valido(completo) || !token_valido(token) { return Err("Projeto ou token inválido".into()); }
    let nome = completo.split_once('/').map(|x| x.1).unwrap_or_default();
    baixar_em(&base()?, &format!("https://github.com/{completo}.git"), nome, token)
}

/// Traz o que mudou no GitHub. Só avança (`--ff-only`): nunca mistura nem apaga o que está aqui.
pub fn atualizar(nome: &str, token: &str) -> Result<Copia, String> {
    if !token_valido(token) { return Err("Token inválido".into()); }
    let p = pasta(nome)?;
    let mut c = git(60, Some(&p), token); c.args(["pull", "--ff-only", "--quiet"]);
    rodar(c)?;
    Ok(copia_de(&p, nome))
}

/// Nome de arquivo com cara de segredo: não vai para o GitHub por este botão.
pub fn parece_segredo(caminho: &str) -> bool {
    let n = caminho.trim_end_matches('/').rsplit('/').next().unwrap_or("").to_lowercase();
    if n.contains("example") || n.contains("exemplo") { return false; }
    n == ".env" || n.starts_with(".env.") || n == "id_rsa" || n == "id_ed25519" || n == "google-services.json" || n == "local.properties"
        || [".jks", ".keystore", ".p12", ".pfx", ".pem", ".key"].iter().any(|f| n.ends_with(f))
}
fn mudancas_em(p: &Path) -> Result<Mudancas, String> {
    let mut s = git(20, Some(p), ""); s.args(["status", "--porcelain=v2", "--branch"]);
    let (ramo, _, a_enviar, _) = ler_status(&rodar(s)?);
    // -z: o nome vem inteiro, sem aspas nem escapes; -uall mostra cada arquivo de uma pasta nova
    let mut l = git(20, Some(p), ""); l.args(["status", "--porcelain", "-z", "--no-renames", "-uall"]);
    let arquivos: Vec<String> = rodar(l)?.split('\0').filter(|x| x.len() > 3).map(|x| x[3..].to_string()).collect();
    let segredos = arquivos.iter().filter(|a| parece_segredo(a)).cloned().collect();
    Ok(Mudancas { ramo, arquivos, segredos, a_enviar })
}
pub fn mudancas(nome: &str) -> Result<Mudancas, String> { mudancas_em(&pasta(nome)?) }

/// Grava o que mudou e envia ao GitHub, no ramo em que a cópia está. Só roda com o toque da pessoa na tela de confirmar.
/// `esperado` é o ramo que a tela mostrou: se mudou nesse meio-tempo, nada sai.
fn enviar_em(p: &Path, recado: &str, esperado: &str) -> Result<(), String> {
    let recado = recado.trim();
    if recado.is_empty() || recado.len() > 300 || recado.chars().any(|c| c.is_control()) { return Err("Escreva em uma linha o que mudou.".into()); }
    let m = mudancas_em(p)?;
    if m.ramo != esperado || m.ramo == "(detached)" { return Err("O ramo do projeto mudou. Feche esta tela e abra de novo.".into()); }
    if !m.segredos.is_empty() { return Err(format!("Não envio arquivo com cara de senha: {}", m.segredos.join(", "))); }
    if !m.arquivos.is_empty() {
        let mut a = git(60, Some(p), ""); a.env("GIT_OPTIONAL_LOCKS", "1").args(["add", "-A"]);
        rodar(a)?;
        let mut e = git(10, Some(p), ""); e.args(["config", "user.email"]);
        let sem_nome = rodar(e).map(|x| x.trim().is_empty()).unwrap_or(true);
        let mut o = git(10, Some(p), ""); o.args(["remote", "get-url", "origin"]);
        let dono = origem_de(&rodar(o).unwrap_or_default()).split('/').next().unwrap_or("").to_string();
        let mut c = git(120, Some(p), "");
        if sem_nome && !dono.is_empty() { c.args(["-c", &format!("user.name={dono}"), "-c", &format!("user.email={dono}@users.noreply.github.com")]); }
        c.args(["commit", "--quiet", "-m", recado]);
        rodar(c)?;
    } else if m.a_enviar == 0 { return Err("Nada para enviar: o GitHub já está em dia.".into()); }
    let mut s = git(300, Some(p), ""); s.args(["push", "--quiet", "origin", "HEAD"]);
    rodar(s).map(|_| ())
}
pub fn enviar(nome: &str, recado: &str, ramo: &str) -> Result<Copia, String> {
    let p = pasta(nome)?;
    enviar_em(&p, recado, ramo)?;
    let mut f = git(30, Some(&p), ""); f.args(["fetch", "--quiet", "origin"]);
    let _ = rodar(f);
    Ok(copia_de(&p, nome))
}

#[cfg(test)]
mod testes {
    use super::*;
    #[test]
    fn so_repositorio_do_github() {
        assert!(repo_valido("tonysantquees95-code/vlop-clean"));
        for r in ["x", "a/b/c", "../x", "-a/b", "a/.git", "a/-x", "a b/c", "a/", "/b"] { assert!(!repo_valido(r), "{r}"); }
        assert_eq!(origem_de("https://github.com/a/b.git\n"), "a/b");
        assert_eq!(origem_de("git@github.com:a/b.git"), "a/b");
        assert_eq!(origem_de("https://gitlab.com/a/b.git"), "");
        assert!(token_valido("") && token_valido("github_pat_1234567890abc") && !token_valido("x y") && !token_valido("curto"));
    }
    #[test]
    fn base64_confere() {
        assert_eq!(base64(b"x-access-token:abc"), "eC1hY2Nlc3MtdG9rZW46YWJj");
        assert_eq!(base64(b"a"), "YQ=="); assert_eq!(base64(b"ab"), "YWI=");
    }
    #[test]
    fn status_do_git() {
        assert_eq!(ler_status("# branch.oid abc\n# branch.head main\n# branch.upstream origin/main\n# branch.ab +2 -1\n1 .M N... a\n? novo\n"), ("main".into(), 2, 2, 1));
        assert_eq!(ler_status(""), (String::new(), 0, 0, 0));
    }
    #[test]
    fn segredos_ficam_de_fora() {
        for a in [".env", "app/.env.local", "x/chave.pem", "loja.jks"] { assert!(parece_segredo(a), "{a}"); }
        for a in [".env.example", "src/env.ts", "chaves.md"] { assert!(!parece_segredo(a), "{a}"); }
    }
    #[test]
    fn erros_em_portugues() {
        assert!(explicar("fatal: could not read Username for 'https://github.com'", Some(128)).contains("licença"));
        assert!(explicar(" ! [rejected] main -> main (fetch first)", Some(1)).contains("mais novas"));
        assert!(explicar("", Some(124)).contains("Demorou"));
    }
    #[cfg(target_os = "linux")]
    #[test]
    fn baixa_mexe_envia_e_atualiza() {
        let d = std::env::temp_dir().join(format!("dn-projetos-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&d);
        std::fs::create_dir_all(&d).unwrap();
        let g = |onde: &Path, a: &[&str]| assert!(Command::new("git").arg("-C").arg(onde).args(["-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", "-c", "init.defaultBranch=main"]).args(a).status().unwrap().success());
        let (semente, origem, base) = (d.join("semente"), d.join("origem.git"), d.join("vetorial"));
        std::fs::create_dir_all(&semente).unwrap();
        g(&semente, &["init", "-q"]); std::fs::write(semente.join("a.txt"), "1").unwrap();
        g(&semente, &["add", "."]); g(&semente, &["commit", "-qm", "1"]);
        g(&d, &["clone", "-q", "--bare", "semente", "origem.git"]);
        let url = origem.display().to_string();
        let c = baixar_em(&base, &url, "app", "").unwrap();
        assert_eq!((c.ramo.as_str(), c.mudados, c.a_enviar), ("main", 0, 0));
        assert!(baixar_em(&base, &url, "app", "").is_err(), "não passa por cima de pasta que existe");
        assert!(baixar_em(&base, &d.join("nada").display().to_string(), "outro", "").is_err() && !base.join("outro").exists() && !base.join(".baixando-outro").exists());
        let p = base.join("app");
        g(&p, &["config", "user.name", "t"]); g(&p, &["config", "user.email", "t@t"]); g(&p, &["config", "commit.gpgsign", "false"]);
        assert!(enviar_em(&p, "nada", "main").unwrap_err().contains("Nada para enviar"));
        std::fs::create_dir_all(p.join("nova pasta")).unwrap();
        std::fs::write(p.join("nova pasta/é.txt"), "2").unwrap();
        assert_eq!(mudancas_em(&p).unwrap().arquivos, vec!["nova pasta/é.txt"]);
        std::fs::write(p.join(".env"), "x").unwrap();
        assert!(enviar_em(&p, "com segredo", "main").unwrap_err().contains(".env"));
        std::fs::remove_file(p.join(".env")).unwrap();
        assert!(enviar_em(&p, "outro ramo", "dev").is_err() && enviar_em(&p, " ", "main").is_err());
        enviar_em(&p, "-- arquivo novo", "main").unwrap();
        assert_eq!(copia_de(&p, "app").mudados, 0);
        let o = Command::new("git").arg("-C").arg(&origem).args(["log", "-1", "--format=%s"]).output().unwrap();
        assert_eq!(String::from_utf8_lossy(&o.stdout).trim(), "-- arquivo novo");
        std::fs::remove_dir_all(&d).unwrap();
    }
}

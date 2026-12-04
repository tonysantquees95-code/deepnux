//! Caixa de entrada: grava em Downloads/DeepNux o que veio do celular. Nunca sobrescreve, nunca torna
//! executável e só abre sozinho tipos que são lidos por um programa (foto, PDF, texto, escritório, mídia).
use std::io::Write;
use std::path::{Path, PathBuf};
use std::process::Command;

const MAX: usize = 25 * 1024 * 1024;
const ABRE: &[&str] = &["jpg", "jpeg", "png", "gif", "webp", "heic", "pdf", "txt", "md", "csv", "docx", "xlsx", "pptx", "odt", "ods", "odp", "mp3", "m4a", "ogg", "opus", "wav", "mp4", "mkv", "webm", "mov", "3gp"];

/// O nome vem de fora: sem caminho, sem caractere de controle ou que inverte o texto, sem ponto na frente.
pub fn limpar_nome(n: &str) -> String {
    let base = n.rsplit(['/', '\\']).next().unwrap_or("");
    let s: String = base.chars().filter(|c| !c.is_control() && !matches!(*c, '\u{200b}'..='\u{200f}' | '\u{202a}'..='\u{202e}' | '\u{2066}'..='\u{2069}')).collect();
    let s = s.trim_start_matches(['.', ' ']).trim_end();
    // o sistema limita o nome a 255 bytes: corta o começo e mantém a extensão
    let (nome, ext) = partes(s);
    let mut nome = nome.to_string();
    while nome.len() + ext.len() > 180 && !nome.is_empty() { nome.pop(); }
    if nome.is_empty() { return "arquivo".into(); }
    format!("{nome}{ext}")
}

/// "foto.jpg" → ("foto", ".jpg")
fn partes(s: &str) -> (&str, &str) {
    match s.rfind('.') { Some(i) if i > 0 && s.len() - i <= 11 => s.split_at(i), _ => (s, "") }
}

pub fn abre_sozinho(nome: &str) -> bool {
    Path::new(nome).extension().and_then(|e| e.to_str()).is_some_and(|e| ABRE.contains(&e.to_ascii_lowercase().as_str()))
}

/// Desfaz o encodeURIComponent usado para o nome viajar num cabeçalho.
pub fn decodificar(s: &str) -> String {
    let b = s.as_bytes();
    let hex = |c: u8| (c as char).to_digit(16).map(|d| d as u8);
    let (mut sai, mut i) = (Vec::new(), 0);
    while i < b.len() {
        if b[i] == b'%' && i + 2 < b.len() {
            if let (Some(a), Some(c)) = (hex(b[i + 1]), hex(b[i + 2])) { sai.push(a * 16 + c); i += 3; continue; }
        }
        sai.push(b[i]);
        i += 1;
    }
    String::from_utf8_lossy(&sai).into_owned()
}

/// Grava sem sobrescrever e devolve o nome que ficou.
pub fn salvar(pasta: &Path, nome: &str, dados: &[u8]) -> Result<String, String> {
    if dados.is_empty() || dados.len() > MAX { return Err("Arquivo vazio ou grande demais.".into()); }
    std::fs::create_dir_all(pasta).map_err(|e| format!("Não consegui criar a pasta: {e}"))?;
    let limpo = limpar_nome(nome);
    let (base, ext) = partes(&limpo);
    for n in 1..1000 {
        let tentativa = if n == 1 { limpo.clone() } else { format!("{base} ({n}){ext}") };
        // create_new: falha se já existir, inclusive um atalho plantado com o mesmo nome
        match std::fs::OpenOptions::new().write(true).create_new(true).open(pasta.join(&tentativa)) {
            Ok(mut f) => { f.write_all(dados).map_err(|e| format!("Não consegui gravar: {e}"))?; return Ok(tentativa); }
            Err(e) if e.kind() == std::io::ErrorKind::AlreadyExists => continue,
            Err(e) => return Err(format!("Não consegui gravar: {e}")),
        }
    }
    Err("Há arquivos demais com esse nome na pasta.".into())
}

/// O que abrir: o arquivo, se for de um tipo seguro, ou só a pasta (nome vazio = pasta).
pub fn alvo(pasta: &Path, nome: &str) -> (PathBuf, bool) {
    if !nome.is_empty() && limpar_nome(nome) == nome && abre_sozinho(nome) {
        let p = pasta.join(nome);
        if std::fs::symlink_metadata(&p).is_ok_and(|m| m.is_file()) { return (p, true); }
    }
    (pasta.to_path_buf(), false)
}

pub fn abrir(pasta: &Path, nome: &str) -> Result<bool, String> {
    std::fs::create_dir_all(pasta).map_err(|e| format!("Não consegui criar a pasta: {e}"))?;
    let (p, o_arquivo) = alvo(pasta, nome);
    let mut filho = Command::new("xdg-open").arg(p).spawn().map_err(|e| format!("Não consegui abrir: {e}"))?;
    std::thread::spawn(move || { let _ = filho.wait(); });
    Ok(o_arquivo || nome.is_empty())
}

#[cfg(test)]
mod testes {
    use super::*;

    #[test]
    fn nome_nao_sai_da_pasta_nem_disfarca_a_extensao() {
        assert_eq!(limpar_nome("../../.bashrc"), "bashrc");
        assert_eq!(limpar_nome("foto\u{202e}gpj.sh"), "fotogpj.sh");
        assert_eq!(limpar_nome(".."), "arquivo");
        let longo = limpar_nome(&format!("{}.pdf", "á".repeat(300)));
        assert!(longo.len() <= 180 && longo.ends_with(".pdf"));
        assert_eq!(decodificar("rela%C3%A7%C3%A3o%201.pdf"), "relação 1.pdf");
    }

    #[test]
    fn nao_sobrescreve_e_so_abre_tipo_seguro() {
        let p = std::env::temp_dir().join(format!("deepnux-entrada-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&p);
        assert_eq!(salvar(&p, "a.txt", b"um").unwrap(), "a.txt");
        assert_eq!(salvar(&p, "a.txt", b"dois").unwrap(), "a (2).txt");
        assert_eq!(std::fs::read(p.join("a.txt")).unwrap(), b"um");
        salvar(&p, "x.sh", b"rm").unwrap();
        salvar(&p, "x.desktop", b"x").unwrap();
        assert!(alvo(&p, "a.txt").1);
        for n in ["x.sh", "x.desktop", "../a.txt", "nao-existe.pdf", ""] { assert_eq!(alvo(&p, n), (p.clone(), false), "{n}"); }
        assert!(salvar(&p, "v.txt", b"").is_err());
        std::fs::remove_dir_all(&p).unwrap();
    }
}

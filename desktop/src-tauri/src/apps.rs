// Meus apps (Linux): o que da suíte Vetorial está instalado e como abrir. A instalação é no Terminal, com a senha da pessoa.
use std::process::{Command, Stdio};

/// Os únicos pacotes que o DeepNux consulta ou abre.
pub const PACOTES: [&str; 7] = ["vindex", "velox-windows", "vibemusic-hub", "marvin", "wittly", "mudanux", "longboard-serra"];

pub fn ler_instalados(txt: &str) -> Vec<(String, String)> {
    txt.lines().filter_map(|l| {
        let mut c = l.split('\t');
        let (nome, estado, versao) = (c.next()?, c.next()?, c.next()?.trim());
        (estado == "installed" && PACOTES.contains(&nome) && !versao.is_empty()).then(|| (nome.to_string(), versao.to_string()))
    }).collect()
}
/// (pacote, versão) dos que estão instalados. O dpkg-query sai com erro quando falta algum: o que importa é a saída.
pub fn instalados() -> Result<Vec<(String, String)>, String> {
    if !cfg!(target_os = "linux") { return Err("Meus apps funciona só no Linux".into()); }
    let o = Command::new("dpkg-query").args(["-W", "-f=${Package}\t${db:Status-Status}\t${Version}\n"]).args(PACOTES).stdin(Stdio::null()).output().map_err(|e| format!("Não consegui ver os apps instalados: {e}"))?;
    Ok(ler_instalados(&String::from_utf8_lossy(&o.stdout)))
}
pub fn atalho_de(lista: &str) -> Option<String> {
    lista.lines().filter_map(|l| l.trim().strip_prefix("/usr/share/applications/")).find(|n| n.ends_with(".desktop") && !n.contains('/')).map(String::from)
}
pub fn abrir(pacote: &str) -> Result<(), String> {
    if !cfg!(target_os = "linux") || !PACOTES.contains(&pacote) { return Err("App desconhecido".into()); }
    let o = Command::new("dpkg").args(["-L", pacote]).stdin(Stdio::null()).output().map_err(|e| e.to_string())?;
    let atalho = atalho_de(&String::from_utf8_lossy(&o.stdout)).ok_or("Esse app não tem atalho no menu do Linux.")?;
    let mut c = Command::new("gtk-launch");
    c.arg(atalho).stdin(Stdio::null()).stdout(Stdio::null()).stderr(Stdio::null());
    #[cfg(unix)]
    { use std::os::unix::process::CommandExt; c.process_group(0); }
    c.spawn().map(|_| ()).map_err(|e| format!("Não consegui abrir: {e}"))
}

#[cfg(test)]
mod testes {
    use super::*;
    #[test]
    fn so_pacotes_da_suite_instalados() {
        let t = "vindex\tinstalled\t1.120.0\nmarvin\tconfig-files\t1.2.0\nfirefox\tinstalled\t1\nwittly\tinstalled\t\n";
        assert_eq!(ler_instalados(t), vec![("vindex".to_string(), "1.120.0".to_string())]);
        assert!(abrir("firefox").is_err() && abrir("--help").is_err());
    }
    #[test]
    fn acha_o_atalho_do_menu() {
        assert_eq!(atalho_de("/usr/bin/x\n/usr/share/applications\n/usr/share/applications/Marvin.desktop\n"), Some("Marvin.desktop".into()));
        assert_eq!(atalho_de("/usr/share/applications/../x.desktop\n"), None);
    }
}

import { lazy, useState } from "react";
import { precisaApresentar } from "./apresentacao";
import { lerVisto, NOVIDADES, novasDesde, ultimoId } from "./novidades";
import { Apresentacao } from "./telas/Apresentacao";
import { Novidades } from "./telas/Novidades";
import { Inicio } from "./telas/Inicio";
import { Projetos } from "./telas/Projetos";
import { useAparencia } from "./estiloAtual";
import { APPS, Casca } from "./telas/Casca";
import { Entrar } from "./telas/Entrar";
import { sair, sessaoGuardada, type Sessao } from "./conta";

// cada janela só é carregada quando abre: o DeepNux liga mais rápido em computador fraco
const Laboratorio = lazy(() => import("./telas/Laboratorio").then((m) => ({ default: m.Laboratorio })));
const Terminal = lazy(() => import("./telas/Terminal").then((m) => ({ default: m.Terminal })));
const Android = lazy(() => import("./telas/Android").then((m) => ({ default: m.Android })));
const PainelDev = lazy(() => import("./telas/PainelDev").then((m) => ({ default: m.PainelDev })));
const PainelOficial = lazy(() => import("./telas/PainelOficial").then((m) => ({ default: m.PainelOficial })));
const ClaudeAoVivo = lazy(() => import("./telas/ClaudeAoVivo").then((m) => ({ default: m.ClaudeAoVivo })));
const MeusApps = lazy(() => import("./telas/MeusApps").then((m) => ({ default: m.MeusApps })));
const Estudio = lazy(() => import("./telas/Estudio").then((m) => ({ default: m.Estudio })));
const Arquivos = lazy(() => import("./telas/Arquivos").then((m) => ({ default: m.Arquivos })));
const Externo = lazy(() => import("./telas/Externo").then((m) => ({ default: m.Externo })));
const Entrada = lazy(() => import("./telas/Entrada").then((m) => ({ default: m.Entrada })));
const Documentos = lazy(() => import("./telas/Documentos").then((m) => ({ default: m.Documentos })));
const Ajustes = lazy(() => import("./telas/Ajustes").then((m) => ({ default: m.Ajustes })));

export default function App() {
  // TODOS os hooks ficam aqui em cima, antes de qualquer retorno antecipado (senão o React derruba a tela ao fechar a apresentação).
  const [apresentar, setApresentar] = useState(() => precisaApresentar());
  const [novidades, setNovidades] = useState(() => { const v = lerVisto(); return v !== null && v < ultimoId() ? novasDesde(v, NOVIDADES) : []; });
  const ap = useAparencia();
  const [sessao, setSessao] = useState<Sessao | null>(sessaoGuardada);

  if (apresentar) return <Apresentacao aoConcluir={() => setApresentar(false)} />;
  if (!sessao) return <Entrar aoEntrar={(s) => { setSessao(s); }} />;
  if (novidades.length) return <Novidades itens={novidades} aoFechar={() => setNovidades([])} />;

  return (
    <Casca usuario={sessao.nome || sessao.email} admin={sessao.admin} mesa={(abrirApp) => <Inicio ir={abrirApp} usuario={sessao.nome || sessao.email} cena={ap.cena} animado={ap.pixoAnimado && !ap.leve} />} renderizar={(id, abrirApp) => {
      if (id === "projetos") return <Projetos abrirApp={abrirApp} />;
      if (id === "meusapps") return <MeusApps abrirApp={abrirApp} />;
      if (id === "laboratorio") return <Laboratorio />;
      if (id === "claude") return <ClaudeAoVivo abrirApp={abrirApp} />;
      if (id === "entrada") return <Entrada />;
      if (id === "terminal") return <Terminal />;
      if (id === "android") return <Android />;
      if (id === "painel") return <PainelOficial><PainelDev /></PainelOficial>;
      if (id === "estudio") return <Estudio apps={APPS} />;
      if (id === "arquivos") return <Arquivos ir={abrirApp} />;
      if (id === "documentos") return <Documentos />;
      if (id === "vindex" || id === "velox") return <Externo id={id} />;
      return <Ajustes abrirApp={abrirApp} sessao={sessao} aoSair={() => { void sair().then(() => { setSessao(null); }); }} />;
    }} />
  );
}

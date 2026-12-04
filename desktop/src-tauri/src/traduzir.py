# Tradutor local do DeepNux (inglês -> português), sem internet depois de instalado e sem gastar tokens.
# Usa o modelo aberto do Argos Translate direto no CTranslate2 (leve: não precisa de PyTorch).
import io, os, re, shutil, sys, urllib.request, zipfile

AQUI = os.path.dirname(os.path.abspath(__file__))
MODELO = os.path.join(AQUI, "modelo")
ENDERECO = "https://argos-net.com/v1/translate-en_pb-1_9.argosmodel"
CODIGO = re.compile(r"(`[^`\n]*`)")
MARCA = re.compile(r"^(\s*(?:#{1,6}\s+|[-*+]\s+|\d+[.)]\s+|>\s+)?)(.*)$")

def traduzir(texto, lote):
    """Traduz só a prosa: blocos de código, trechos entre crases e marcadores de lista ficam como estão."""
    linhas, frases, no_bloco = [], [], False
    for linha in texto.split("\n"):
        if linha.lstrip().startswith("```"):
            no_bloco = not no_bloco
            linhas.append([linha])
        elif no_bloco:
            linhas.append([linha])
        else:
            marca, resto = MARCA.match(linha).groups()
            partes = [marca]
            for pedaco in CODIGO.split(resto):
                if CODIGO.fullmatch(pedaco) or not re.search(r"[A-Za-z]{2}", pedaco):
                    partes.append(pedaco)
                    continue
                antes = pedaco[: len(pedaco) - len(pedaco.lstrip())]
                depois = pedaco[len(pedaco.rstrip()):]
                partes.append(antes)
                for i, frase in enumerate(re.split(r"(?<=[.!?])\s+", pedaco.strip())):
                    if i:
                        partes.append(" ")
                    partes.append(len(frases))
                    frases.append(frase)
                partes.append(depois)
            linhas.append(partes)
    prontas = lote(frases) if frases else []
    return "\n".join("".join(prontas[p] if isinstance(p, int) else p for p in l) for l in linhas)

def motor():
    import ctranslate2, sentencepiece
    sp = sentencepiece.SentencePieceProcessor(model_file=os.path.join(MODELO, "sentencepiece.model"))
    tr = ctranslate2.Translator(os.path.join(MODELO, "model"), device="cpu", compute_type="int8")
    def lote(frases):
        r = tr.translate_batch(sp.encode(frases, out_type=str), beam_size=2, max_batch_size=16)
        return [sp.decode(x.hypotheses[0]).strip() for x in r]
    return lote

def instalar():
    print("Baixando o modelo de tradução…")
    with urllib.request.urlopen(ENDERECO, timeout=120) as r:
        pacote = zipfile.ZipFile(io.BytesIO(r.read()))
    novo = MODELO + ".novo"
    shutil.rmtree(novo, ignore_errors=True)
    for nome in pacote.namelist():
        partes = nome.split("/")[1:]
        if not partes or nome.endswith("/") or ".." in partes or partes[0] not in ("model", "sentencepiece.model"):
            continue
        destino = os.path.join(novo, *partes)
        os.makedirs(os.path.dirname(destino), exist_ok=True)
        with open(destino, "wb") as f:
            f.write(pacote.read(nome))
    if not os.path.isfile(os.path.join(novo, "sentencepiece.model")):
        sys.exit("O modelo veio num formato inesperado. Nada foi instalado.")
    shutil.rmtree(MODELO, ignore_errors=True)
    os.rename(novo, MODELO)
    print(traduzir("The translator is ready.", motor()))

if __name__ == "__main__":
    if "--instalar" in sys.argv:
        instalar()
    else:
        sys.stdout.write(traduzir(sys.stdin.read(), motor()))

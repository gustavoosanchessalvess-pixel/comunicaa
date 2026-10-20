"""Verifica IDs repetidos e referências locais quebradas nas páginas HTML."""

from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit


class Leitor(HTMLParser):
    """Coleta IDs e arquivos ligados sem tentar alterar o HTML."""

    def __init__(self):
        super().__init__()
        self.ids = []
        self.referencias = []
        self.rotulos = set()
        self.campos = []
        self.tem_lang = False
        self.tem_titulo = False

    def handle_starttag(self, tag, attrs):
        dados = dict(attrs)
        if tag == "html" and dados.get("lang"):
            self.tem_lang = True
        if tag == "label" and dados.get("for"):
            self.rotulos.add(dados["for"])
        if tag in {"input", "select", "textarea"} and dados.get("id") and dados.get("type") != "hidden":
            self.campos.append((dados["id"], dados.get("aria-label")))
        if dados.get("id"):
            self.ids.append(dados["id"])
        if tag == "script" and dados.get("src"):
            self.referencias.append(dados["src"])
        if tag == "link" and dados.get("href"):
            self.referencias.append(dados["href"])

    def handle_data(self, data):
        # O HTMLParser não informa o ancestral atual, então o título é
        # confirmado separadamente por uma busca simples no arquivo.
        return


def main():
    raiz = Path(__file__).resolve().parents[1] / "public"
    problemas = []
    for pagina in raiz.glob("*.html"):
        leitor = Leitor()
        leitor.feed(pagina.read_text(encoding="utf-8"))
        fonte = pagina.read_text(encoding="utf-8")
        if not leitor.tem_lang:
            problemas.append(f"{pagina.name}: elemento html sem lang")
        if "<title>" not in fonte.lower():
            problemas.append(f"{pagina.name}: página sem title")
        for campo, aria in leitor.campos:
            if campo not in leitor.rotulos and not aria:
                problemas.append(f"{pagina.name}: campo sem rótulo acessível: {campo}")
        repetidos = sorted({item for item in leitor.ids if leitor.ids.count(item) > 1})
        if repetidos:
            problemas.append(f"{pagina.name}: IDs repetidos: {', '.join(repetidos)}")
        for referencia in leitor.referencias:
            url = urlsplit(referencia)
            if url.scheme or referencia.startswith("#"):
                continue
            destino = raiz / url.path
            if not destino.exists():
                problemas.append(f"{pagina.name}: arquivo ausente: {referencia}")
    if problemas:
        raise SystemExit("\n".join(problemas))
    print("HTML: IDs e referências locais OK")


if __name__ == "__main__":
    main()

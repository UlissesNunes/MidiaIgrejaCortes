"""Aplica revisões humanas de legenda ao props.json do Remotion.

Parte da transcrição do WhisperX (transcricao.json), substitui os trechos
revisados pelo texto humano e redistribui o tempo de cada palavra
proporcionalmente dentro do intervalo, usando âncoras de fala (tempos reais
detectados pelo WhisperX) para manter o destaque palavra a palavra sincronizado.
As legendas são quebradas em blocos curtos e validadas (sem sobreposição e
dentro de duracaoSegundos).

Formato do arquivo de revisões (JSON):
{
  "revisoes": [
    {
      "inicio": 0.1,
      "fim": 9.0,
      "texto": "Na hora difícil devemos orar e confiar, ...",
      "ancoras": [["não somente", 1, 3.97], ["mas a Bíblia", 1, 6.77]]
    }
  ]
}
Cada âncora é [início da frase no texto revisado, ocorrência (1 = primeira),
tempo real em segundos]. Âncoras são opcionais.

Uso:
  py scripts/revisar_props.py --props public/temp/props.json \
     --transcricao public/temp/transcricao.json --revisoes public/temp/revisoes.json
"""
import argparse
import json
import re
from pathlib import Path

MAX_PALAVRAS = 6  # limite por legenda, para não virar paredão de texto
REMANESCENTE_MINIMO = 3  # sobras da transcrição automática com menos palavras são descartadas
# Palavras de ligação em que um bloco não deve terminar ("só no | momento")
FRACAS = {
    "no", "na", "só", "com", "muito", "por", "ou", "pra", "que", "a", "o", "e",
    "de", "do", "da", "em", "se", "não", "eu", "vou", "tá", "ao",
}


def limpar(palavra: str) -> str:
    return re.sub(r"[^\wÀ-ÿ]", "", palavra).lower()


def peso(p: str) -> int:
    return max(1, len(limpar(p)))


def dividir(palavras):
    """Quebra em blocos por pontuação, respeitando MAX_PALAVRAS."""
    blocos, atual = [], []
    for i, p in enumerate(palavras):
        atual.append(p)
        restantes = len(palavras) - i - 1
        fim_frase = re.search(r"[.:!?…]$", p) or p.endswith("...")
        virgula = p.endswith(",") and len(atual) >= 3
        if restantes and (fim_frase or virgula or len(atual) >= MAX_PALAVRAS):
            if restantes >= 3 or fim_frase:
                carrega = []
                while not (fim_frase or virgula) and len(atual) > 2 and limpar(atual[-1]) in FRACAS:
                    carrega.insert(0, atual.pop())
                blocos.append(atual)
                atual = carrega
    if atual:
        blocos.append(atual)
    # junta blocos de 1 palavra ao anterior
    unidos = []
    for b in blocos:
        if unidos and len(b) < 2:
            unidos[-1].extend(b)
        else:
            unidos.append(b)
    return unidos


def achar(palavras, frase, ocorrencia):
    limpa = lambda ws: [re.sub(r"[^\wÀ-ÿ-]", "", w).lower() for w in ws]
    alvo, base = limpa(frase.split()), limpa(palavras)
    n = 0
    for i in range(len(base) - len(alvo) + 1):
        if base[i:i + len(alvo)] == alvo:
            n += 1
            if n == ocorrencia:
                return i
    raise ValueError(f"âncora não encontrada: {frase}")


def segmentos_revisados(rev):
    inicio, fim, palavras = rev["inicio"], rev["fim"], rev["texto"].split()
    marcos = (
        [(0, inicio)]
        + sorted((achar(palavras, f, o), t) for f, o, t in rev.get("ancoras", []))
        + [(len(palavras), fim)]
    )
    tempos = []
    for (i0, t0), (i1, t1) in zip(marcos, marcos[1:]):
        if not (t0 < t1 and i0 < i1):
            raise ValueError(f"âncoras fora de ordem em {inicio}-{fim}s: {(i0, t0)} → {(i1, t1)}")
        trecho = palavras[i0:i1]
        total = sum(peso(p) for p in trecho)
        t = t0
        for p in trecho:
            d = (t1 - t0) * peso(p) / total
            tempos.append({"word": p, "start": round(t, 3), "end": round(t + d, 3), "score": 1.0})
            t += d
        tempos[-1]["end"] = round(t1, 3)

    # blocos não atravessam âncoras
    partes, ini = [], 0
    for i in sorted({i for i, _ in marcos[1:-1]}) + [len(palavras)]:
        partes.append(palavras[ini:i])
        ini = i
    segs, k = [], 0
    for bloco in (b for parte in partes for b in dividir(parte)):
        ws = tempos[k:k + len(bloco)]
        k += len(bloco)
        segs.append({"start": ws[0]["start"], "end": ws[-1]["end"], "text": " ".join(bloco), "words": ws})
    return segs


def recortar(seg, rev):
    """Mantém só as palavras do segmento automático fora de [inicio, fim)."""
    a, b = rev["inicio"], rev["fim"]
    antes = [w for w in seg["words"] if w["start"] < a]
    depois = [w for w in seg["words"] if w["start"] >= b]
    # sobras antes do intervalo que repetem o início do texto revisado são descartadas
    if antes and rev["texto"].lower().startswith(" ".join(w["word"] for w in antes).lower().rstrip(",.")):
        antes = []
    resultado = []
    for ws, lo, hi in ((antes, seg["start"], a), (depois, b, seg["end"])):
        if not ws:
            continue
        ws = [dict(w) for w in ws]
        for w in ws:
            w["end"] = min(w["end"], hi)
        ws[0]["word"] = ws[0]["word"][0].upper() + ws[0]["word"][1:]
        resultado.append({
            "start": round(max(lo, ws[0]["start"]), 3),
            "end": round(min(hi, ws[-1]["end"]), 3),
            "text": " ".join(w["word"] for w in ws),
            "words": ws,
        })
    return resultado


def quebrar_longos(segs):
    """Quebra segmentos automáticos longos usando os tempos reais das palavras."""
    quebrados = []
    for s in segs:
        if len(s["words"]) <= MAX_PALAVRAS:
            quebrados.append(s)
            continue
        k = 0
        for bloco in dividir([w["word"] for w in s["words"]]):
            ws = s["words"][k:k + len(bloco)]
            k += len(bloco)
            quebrados.append({
                "start": max(s["start"], ws[0]["start"]) if k > len(bloco) else s["start"],
                "end": ws[-1]["end"] if k < len(s["words"]) else s["end"],
                "text": " ".join(bloco),
                "words": ws,
            })
    return quebrados


def validar(segs, duracao):
    for i, s in enumerate(segs):
        assert s["start"] < s["end"], f"segmento vazio: {s['text']}"
        assert 0 <= s["start"] and s["end"] <= duracao, f"fora de 0–{duracao}s: {s['text']}"
        assert s["text"].strip(), f"texto vazio em {s['start']}s"
        for w in s["words"]:
            assert s["start"] - 1e-3 <= w["start"] <= w["end"] <= s["end"] + 1e-3, (s["text"], w)
        if i:
            assert segs[i - 1]["end"] <= s["start"] + 1e-3, \
                f"sobreposição: {segs[i - 1]['text']!r} / {s['text']!r}"


def main() -> None:
    parser = argparse.ArgumentParser(description="Aplica revisões humanas de legenda ao props.json")
    parser.add_argument("--props", default="public/temp/props.json", help="props.json a atualizar")
    parser.add_argument("--transcricao", default="public/temp/transcricao.json", help="Saída do preparar.py")
    parser.add_argument("--revisoes", required=True, help="JSON com as revisões (ver docstring)")
    args = parser.parse_args()

    props_path = Path(args.props)
    props = json.loads(props_path.read_text(encoding="utf-8"))
    trans = json.loads(Path(args.transcricao).read_text(encoding="utf-8"))
    revisoes = json.loads(Path(args.revisoes).read_text(encoding="utf-8"))["revisoes"]

    segs = [
        {
            "start": round(s["start"], 3),
            "end": round(s["end"], 3),
            "text": s["text"].strip(),
            "words": [{k: w[k] for k in ("word", "start", "end", "score") if k in w} for w in s.get("words", [])],
        }
        for s in trans["segments"]
    ]

    for rev in revisoes:
        novos = []
        for s in segs:
            if s["end"] <= rev["inicio"] or s["start"] >= rev["fim"]:
                novos.append(s)
            else:
                novos.extend(recortar(s, rev))
        segs = novos

    segs = [s for s in segs if len(s["words"]) >= REMANESCENTE_MINIMO]
    for rev in revisoes:
        segs.extend(segmentos_revisados(rev))
    segs.sort(key=lambda s: s["start"])
    segs = quebrar_longos(segs)

    validar(segs, props["duracaoSegundos"])

    props["segments"] = segs
    props_path.write_text(json.dumps(props, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"OK: {len(segs)} segmentos, sem sobreposição")
    for s in segs:
        print(f"{s['start']:6.2f}-{s['end']:6.2f} ({len(s['words']):2d}w) {s['text']}")


if __name__ == "__main__":
    main()

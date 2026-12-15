import argparse
import json
import subprocess
from pathlib import Path
import whisperx


def normalizar_audio(entrada: Path, saida_wav: Path) -> None:
    saida_wav.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        "ffmpeg",
        "-y",
        "-i",
        str(entrada),
        "-ac",
        "1",
        "-ar",
        "16000",
        "-af",
        "loudnorm=I=-14:TP=-1.5:LRA=11",
        str(saida_wav),
    ]
    subprocess.run(cmd, check=True)


def converter_30fps(entrada: Path, saida_mp4: Path) -> None:
    """Gera vídeo com 30fps constantes (sem áudio) para o OffthreadVideo do Remotion.

    Celulares gravam com taxa de quadros variável (VFR), o que causa travadas
    no render. O vídeo é normalizado para 60fps, cada par de quadros é mesclado
    (tmix, simulando o borrão de movimento de 1/30 s) e então reduzido para 30fps.
    """
    saida_mp4.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        "ffmpeg",
        "-y",
        "-i",
        str(entrada),
        "-vf",
        "fps=60,tmix=frames=2:weights='1 1',fps=30,format=yuv420p",
        "-c:v",
        "libx264",
        "-crf",
        "14",
        "-preset",
        "slow",
        "-g",
        "30",
        "-an",
        str(saida_mp4),
    ]
    subprocess.run(cmd, check=True)


def transcrever_e_alinhar(audio_wav: Path, idioma: str = "pt") -> dict:
    device = "cpu"
    compute_type = "int8"

    model = whisperx.load_model("small", device, compute_type=compute_type)
    audio = whisperx.load_audio(str(audio_wav))
    result = model.transcribe(audio, batch_size=8, language=idioma)

    align_model, metadata = whisperx.load_align_model(
        language_code=result.get("language", idioma), device=device
    )
    aligned = whisperx.align(
        result["segments"],
        align_model,
        metadata,
        audio,
        device,
        return_char_alignments=False,
    )
    return {
        "language": result.get("language", idioma),
        "segments": aligned.get("segments", []),
        "word_segments": aligned.get("word_segments", []),
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Prepara áudio e legendas com WhisperX")
    parser.add_argument("--input", required=True, help="Caminho do vídeo/áudio de entrada")
    parser.add_argument("--temp-dir", default="public/temp", help="Pasta de arquivos temporários")
    parser.add_argument("--out-json", default="public/temp/transcricao.json", help="JSON de saída")
    parser.add_argument("--lang", default="pt", help="Idioma da fala (padrão: pt)")
    parser.add_argument(
        "--sem-video",
        action="store_true",
        help="Não gera o vídeo 30fps (útil quando a entrada é só áudio)",
    )
    args = parser.parse_args()

    entrada = Path(args.input)
    temp_dir = Path(args.temp_dir)
    out_json = Path(args.out_json)

    audio_wav = temp_dir / f"{entrada.stem}_14lufs.wav"
    normalizar_audio(entrada, audio_wav)
    dados = transcrever_e_alinhar(audio_wav, idioma=args.lang)
    dados["audio_file"] = audio_wav.name
    dados["source_file"] = entrada.name

    if not args.sem_video:
        video_30fps = temp_dir / f"{entrada.stem}_30fps.mp4"
        converter_30fps(entrada, video_30fps)
        dados["video_file"] = video_30fps.name  # usar como sourceFile nas props

    out_json.parent.mkdir(parents=True, exist_ok=True)
    out_json.write_text(json.dumps(dados, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Concluído: {out_json}")


if __name__ == "__main__":
    main()

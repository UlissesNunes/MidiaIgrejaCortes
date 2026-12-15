# MidiaIgrejaCortes — Diretrizes do Projeto

## Objetivo
Pipeline local em CPU para converter cortes de pregação (1m30 a 2m) em vídeos verticais `1080x1920` (9:16, `30fps`) para redes sociais, usando Python (`py`) + FFmpeg + WhisperX (modelo `small`) + Remotion (React).

## Regras de execução e hardware
- Ambiente em CPU (sem GPU dedicada): usar sempre modelo `small` no WhisperX e `--concurrency=2` ao renderizar com o Remotion.
- Normalizar áudio para `-14 LUFS` antes da transcrição/alinhamento.
- Mostrar o plano e os comandos previstos antes de rodar renders pesados ou alterar arquivos críticos.
- Manter arquivos temporários em `public/temp/`, entradas em `entrada/` e entregas finais em `saida/`.
- Se houver trilha sonora em `public/assets/`, passar `musicaFile` (ex.: `"fundo-piano.mp3"`) e `musicaVolume` (padrão `0.08`) nas props da composição `CorteFinal`; caso contrário, renderizar sem música.

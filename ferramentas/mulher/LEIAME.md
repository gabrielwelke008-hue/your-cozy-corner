Mulher de vestido da multidão (pessoas da biblioteca Microsoft Rocketbox, licença MIT). Rodar com um Python que tenha o bpy, nesta pasta:
1. `monta.py <Avatars/Adults>` junta corpo, cabeça e pernas → `partes.npz`; `atlas.py` faz a textura.
2. `mov.py <Avatars/Adults> x mov <clipes .fbx>` lê os movimentos; `tira.js` tira do jogo os que faltam; `pega.py` e `sent.py` preparam os ciclos.
3. `todos.sh` simula pano e cabelo (`saia.py`, `rabo.py`, `simula2.py`); `exporta.py` grava `v1.bin`, que o jogo lê como `dados/gente/vestida.bin`.
Os arquivos gerados não ficam no repositório.

Roupas de academia e de praia: `monta2.py <pasta com Sports_Female_01 e 02>`, `roupas.py` (pinta as quatro roupas) e `exporta.py v2` → `v2.bin`, lido como `dados/gente/esporte.bin`.

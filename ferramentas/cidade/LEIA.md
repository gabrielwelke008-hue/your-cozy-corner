# Cidade (primeiro pedaço)

- `pagina/`: o código. Usa os módulos do boneco e do carro de `../movimento2/pagina/`.
- `montar.sh <pasta>`: junta tudo numa pasta que já tenha `lib/` (three r170 com postprocessing, `N8AO.js`, `vazio.js`), `dados/boneco.glb` e `dados/movimentos.bin` (fora do repositório, por causa da licença do Mixamo), mais o conteúdo de `arquivos/`.
- `assar/`: como as texturas (`texturas.py`), as folhas (`cartas.py`) e as árvores (`assa.cjs`, com EZ-Tree) foram geradas.
- `?q=alto` ou `?q=leve` escolhe a qualidade.
- `ruas.js`, `pista.js`: traçado, faixas, caimento, ondulação e quebra-molas. `favela.js`: o morro. `olhos.js`: primeira pessoa (tecla P, `?v=1`).

# Cidade

- `pagina/`: o código. Usa os módulos do boneco e do carro de `../movimento2/pagina/`.
- `montar.sh <pasta>`: junta tudo numa pasta que já tenha `lib/` (three r170 com postprocessing, `N8AO.js`, `vazio.js`), `dados/boneco.glb` e `dados/movimentos.bin` (fora do repositório, por causa da licença do Mixamo), mais o conteúdo de `arquivos/`.
- `assar/`: como as texturas (`texturas.py`), as folhas (`cartas.py`) e as árvores (`assa.cjs`, com EZ-Tree) foram geradas.
- `?q=alto` ou `?q=leve` escolhe a qualidade.
- Mapa: `assar/baixa_mapa.py` baixa ruas (OpenStreetMap, ODbL) e relevo; `assar/mapa.py` transforma isso em `arquivos/dados/mapa.bin` (cerca de 1 min); `assar/entorno.py` desenha o chão de fora. `mapa.js` lê, `pista.js` dá a altura do chão em qualquer ponto.
- `cidade.js`: chão, ruas e mobília prontos na entrada; prédios montados em pedaços de 60 m só em volta do jogador (`cidade.passo`), soltos quando ficam longe. `mundo.js`: colisão com caixas viradas para qualquer lado. `frota.js`: trânsito pelas faixas e curvas do mapa.
- `?em=x,z` começa na vaga mais perto daquele ponto.
- `favela.js`: o morro. `olhos.js`: primeira pessoa (tecla P, `?v=1`).

# Cidade

- `pagina/`: o código. Usa os módulos do boneco e do carro de `../movimento2/pagina/`.
- `montar.sh <pasta>`: junta tudo numa pasta que já tenha `lib/` (three r170 com postprocessing, `N8AO.js`, `vazio.js`), `dados/boneco.glb` e `dados/movimentos.bin` (fora do repositório, por causa da licença do Mixamo), mais o conteúdo de `arquivos/`.
- `assar/`: como as texturas (`texturas.py`), as folhas (`cartas.py`) e as árvores (`assa.cjs`, com EZ-Tree) foram geradas.
- `?q=alto` ou `?q=leve` escolhe a qualidade.
- Mapa: `assar/baixa_mapa.py` baixa ruas (OpenStreetMap, ODbL) e relevo; `assar/mapa.py` transforma isso em `arquivos/dados/mapa.bin` (cerca de 2 min). `mapa.js` lê, `pista.js` dá a altura do chão em qualquer ponto.
- `cidade.js`: chão, ruas e mobília prontos na entrada; prédios montados em pedaços de 60 m só em volta do jogador (`cidade.passo`), soltos quando ficam longe. `mundo.js`: colisão com caixas viradas para qualquer lado. `frota.js`: trânsito pelas faixas e curvas do mapa.
- `?em=x,z` começa na vaga mais perto daquele ponto.
- `favela.js`: o morro. `olhos.js`: primeira pessoa (tecla P, `?v=1`).
- `mar.js`: orla, praia, píer e mar. `ceu.js`: hora do dia, sol, nuvens. `acende.js`: postes (mapa de luz da cidade), janelas e faróis. `blitz.js`: a blitz. `?hora=20` começa naquela hora.
- `chuva.js`: chuva, chão molhado (o reflexo na tela fica em `imagem.js`) e trovão; `?chuva=1` começa chovendo. `bandidos.js`: assaltos. As vozes vêm de `public/jogo/sons/` e `public/jogo/js/vozes.js`.
- `itens.js`: roda de itens (Tab), granada e explosão (carro perto pega fogo e explode), colete, curativo, marmita, galão e armas que ficam no chão.
- `casa.js`: a casa do jogador (dois andares, quintal, piscina). `loteCasa()` escolhe o lote; o jogo começa na frente dela.
- `moto.js`: moto (desenho, garfo, inclinação, piloto montado). Fica na lista `soltos` de `jogo.js`; subir, descer e cair passam por `largaMoto`.
- `doze.js`: espingarda. Usa as animações do fuzil (`J.arma` = 'rifle'); `S.longa` diz qual arma longa está na mão.
- `quebra.js`: placas, lixeiras, hidrantes e cones que caem quando o carro bate.
- `motoboy.js`: motoqueiros do trânsito (a direção deles é a mesma de `frota.js`; o piloto é assado na pose uma vez).
- Pneu furado: `direcao.fura(i)`, `E.furo`; conserto na loja do posto (`direcao.conserta`).
- **salas.js**: lanchonetes, lojas de armas e de roupas por dentro (chão, balcão, móveis). `criarLugares` marca o lote (`l.lote`) e põe o ponto de compra no balcão; `cidade.js` passa o tipo para `predios.comercial`, que abre o térreo. `criarAtendente` usa uma pessoa só, que aparece na loja mais próxima, cumprimenta, se encolhe no assalto e, se morrer, a loja fica sem ninguém por 5 min.

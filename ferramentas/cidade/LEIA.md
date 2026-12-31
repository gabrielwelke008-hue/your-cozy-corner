# Cidade: Balneário Camboriú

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
- **rotina.js**: costumes do povo ao aparecer (celular, mensagem, cigarro, dupla conversando) e os objetos na mão; `est` 'para' é gente parada. Dois clientes conversam sentados na lanchonete mais próxima (`salas.js`).
- **longe.js**: fachadas dos prédios distantes (4 tipos numa imagem, escolhidos pela cor) e murais pintados nas empenas dos comerciais.
- **grau.js**: Shift grau, S+Shift RL (virando o guidão gira 180°), C em pé na rabeta, X mãos no chão, Z uma mão, R corte de giro, parado Espaço+W borrachão (com direção, zerinho). Pontos e combo; recorde em `cidade_grau2`. O jogo de corpo é `monta` em `moto.js`.
- Polícia: `grafo.urgente` (pode ir na contramão), `asfalto` em `policia.js` (ruas sem faixa) e `ronda` (primeiro vai ao último lugar em que te viu).
- **reage.js**: conversa e reação do povo (cumprimentar, provocar, briga, desviar do carro, olhar a batida). `movimento(h)` e `pressa(h, chuva)` dizem quanta gente há na rua e a que passo.
- **cabine.js**: por dentro do carro (limpador, gotas no para-brisa, rádio com a hora) e água/areia levantada pelo pneu. O volante atrasa e as mãos trocam de lugar na volta (`H`). O painel, a barra e os enfeites são de **interior.js**; `forra` escurece a lata por dentro só para quem está sentado.
- **garagens.js**: seis garagens trancadas. `lotesGaragem` escolhe lotes planos e com a frente livre; `oficina` constrói a sala; `criarGaragens` usa o anel de `fechadura.js`, do portão e do carro raro (`casca.raro`, que anda mais: `RARO` em `direcao.js`). As garagens voltam trancadas quando a página recarrega.
- Primeira pessoa: chute (Z, funciona com arma na mão), arma em `punho.js`, tela que sente a pancada (`imagem.sente`).
- **balneario.js**: roda-gigante, molhes, teleférico, Cristo, cais do rio, letreiros de néon e a Ilha das Cabras. `arranha.js`: as torres. `lazer.js`: academia, parquinho, coreto, tendas e boias da praia. `assar/recorte.py` recorta e encolhe a cidade real (o miolo da praia foi encurtado).
- **multidao.js**: até 170 pessoas desenhadas por instância, com as poses guardadas numa textura (assadas na entrada, a partir do esqueleto). Andam na calçada e no calçadão, sentam nas cadeiras (`CADEIRAS` de `mar.js`), desviam, correm de tiro e caem. As 14 pessoas de `povo.js` continuam sendo as que reagem de perto.
- **gerador.js**: carros feitos só por código. `FICHAS` tem as medidas de cada modelo; `gerar(tipo)` monta as malhas (guardadas) e `montar(tipo, cor)` devolve o carro com a mesma interface de `frota.casca`, mais `luzes()` e suspensão por roda. O `gt` está no jogo; o `sedan` prova que o mesmo gerador faz outro carro.
- **acao.js**: rampas, salto (`carro.voa`), câmera lenta, carro que capota (`capota`/`tomba`), táxis, luzes no topo das torres e o helicóptero (4 estrelas ou mais).
- Troca de faixa: `v.lados` em `frota.js`. Farol alto: tecla L (baixo, alto, apagado).
- **fechadura.js**: anel de arrombar (girar com A/D, segurar E onde treme; errou, repete). Usado na porta do carro, na ligação direta, na moto e na garagem. Chegando pelo lado da calçada, E faz o boneco dar a volta até a porta do motorista (`rodeia`/`anda` em `jogo.js`); encostar fica no C.
- **maos.js**: `pega` leva o pulso, vira a palma e fecha os dedos; `dedos` só fecha; `vira` calcula a rotação da mão. Serve ao volante e à arma.
- **punho.js**: arma em primeira pessoa. A arma mora na frente da câmera (`POSE`: solta, pronta, correndo, mirando, parede) com molas de atraso e coice; os braços são resolvidos por último, do ombro do corpo até o cabo. `ferrolho` e `pente` de `armas.js` se mexem no tiro e na recarga.
- **vida.js**: 48 moradores com nome, trabalho, jeito e opinião sobre o jogador (guardada em `cidade_gente1`). `decide` dá nota a cada vontade (passear, loja, atravessar no sinal, casa, trabalho) e escolhe. O motorista em que você bate desce para cobrar (`cobra`). `frota.pedestres` faz o trânsito parar para quem atravessa.
- Falas novas: `sons/*.mp3` guarda uma voz por arquivo; o `.json` diz onde começa cada frase, então dá para acrescentar no fim sem regravar.

## Gráfico realista (luz, nuvem, planta e material)

- `realce.js`: muda os pedaços de shader do Three antes de tudo nascer. Sombra que fica mais mole quanto mais longe do objeto, sol que rebate do chão, sujeira e escorrido na parede, relevo miúdo e neblina com altura e cor do sol. `superficie(material, ...)` diz quanto cada material tem de cada coisa.
- `imagem.js`: sombra de encosto (N8AO), chão molhado, luz que passa de um objeto para o outro, sombra de contato, raios de sol, exposição automática, brilho, cor e serrilhado. Desfoque só ao mirar. `degraus` é a escada de qualidade: abaixo de 42 quadros por segundo por uns 5 s desce um degrau; com folga, sobe.
- `nuvens.js`: nuvem com volume, atravessada raio a raio numa caixa de ruído 3D e guardada num mapa do céu, refeito uma tira por quadro. `ceu.js` só pinta a cor.
- `verde.js`: plantas modeladas por código (estrelítzia, helicônia, areca, agave, capim, ixora, lantana, forração), folhas da cerca viva e grama em volta do jogador. Tudo por instância, com vento, e abre quando alguém passa. Na obra: `o.planta(tipo, x, y, z, tamanho, giro, claridade)`; caixa de `'cerca'` vira cerca viva sozinha. A geometria é compartilhada (`userData.comum`): nunca dar `dispose` nela.
- `assar/superficies.py <pasta tex>`: desenha madeira, pedra natural e porcelanato (cor e relevo).
- `acende.js`, `QUARTO`: o cômodo atrás de cada janela, com profundidade, cortina e luz à noite. Só no máximo.
- `frota.js`, `pecas()`: as peças por cima da lataria dos carros comuns (grade, refletor, friso, difusor, escape, retrovisor, roda de dez raios). Só no máximo. Cor cinza azulada no vértice (azul > vermelho) vira cromo.
- `ceu.js`, `dirSol`: o caminho do sol foi girado para ele se pôr dentro do mar (na cidade real ele nasce lá).

## Ar, sol, água e areia
- `atmosfera.js`: conta da luz no ar (Rayleigh, Mie, ozônio e espalhamento múltiplo), feita uma vez ao abrir (~0,2 s). Dá duas caixas de dados que o céu consulta e o `resumo(e)` por altura do sol, de onde saem a cor do sol, o ambiente e a névoa. `Q` em `ceu.js` guarda só o ganho do olho e a exposição.
- `nuvens.js`: além do mapa do céu, desenha a sombra das nuvens vista de cima (`nuvS`, 2,4 km). A escala das nuvens é 3 vezes a da cidade (`ESC`) e `obs` leva a posição do jogador, então a sombra no chão é da nuvem que se vê. O ponto do jogador é lido sem travar o quadro (não usar `readRenderTargetPixelsAsync` do three r170: deixa o buffer preso e quebra outras leituras).
- `realce.js`: `nuvT` (nuvem) e `solX` (sombra miúda da areia) multiplicam a luz do sol; define `PELE` liga a luz que atravessa a pele; na praia o rebatido fica quente e mais forte; material áspero perde o espelho rasante.
- `areia.js`: dunas no terreno (`dunas()` mexe em `MAPA.alt` antes de montar o chão), duas texturas de relevo (pisada e vento), e a janela de marcas novas em volta da câmera. `poe(tipo, x, z, giro, fundo, vida)` faz uma marca. Marcas perto da água somem em segundos. As trilhas antigas são sempre as mesmas.
- `mar.js`: `ceuR` reflete o ar e as nuvens de verdade, com Fresnel de água (2% de frente); fundo com refração e rede de luz; `espuma()` é a renda procedural. `barcos.js`: três lanchas; `barcoU` diz ao mar onde fazer a esteira.
- `imagem.js`: reflexo do sol na lente (`sl`), que some atrás de prédio ou nuvem.

## Comércio por dentro (posto, lanchonete, banco, armas e joalheria)
- **comercio.js**: desenha as salas (`SALAS`), diz até onde cada uma vai (`FUNDOS`), que lote pede (`PEDE`) e onde ficam cliente, atendente, colega e luzes (`PONTOS`). Marcas e produtos são inventados.
- **rotulos.js**: um desenho único com cardápios, placas, telas, quadros e 40 embalagens (`uvDe(nome)`), e os que se repetem: painel furado, gavetas do cofre, granilite e mármore.
- **assaltos.js**: porta redonda do cofre (quatro travas no anel da fechadura), ouro e dinheiro para levar, e vitrines da joalheria que quebram. Repõe depois de 25 min, com o jogador longe. Banco dá 4 estrelas, joalheria 3. As joias ficam em `S.joias` e a loja de armas compra.
- Banco: `S.banco` guarda dinheiro que não se perde ao morrer ou ser preso.
- `P.posto(o, w, d, r, v)`: `v` 0 é o laranja e branco, 1 é o azul com faixas de luz. A loja fica no fundo do lote, com ponto próprio (`q.lote`); a bomba usa `cx, cz`.
- Drive-thru: de carro, parado perto da janela da lanchonete (`cx, cz`).
- `seca(lote, u0, u1, f0, f1, k)` em acende.js: área coberta, onde a chuva não molha o chão (canal G do mapa de areia).

## Mapinha em perspectiva, velocímetro e escape
- **mapinha.js**: `perto()` desenha o mapinha como uma câmera inclinada atrás do jogador. O chão é calculado ponto a ponto a partir da distância até a rua (`M.sd`), os prédios são caixas (altura encurtada), a rota é a faixa rosa. Destino e norte ficam presos na beirada. `grande()` é o mapa aberto, com as mesmas cores.
- **direcao.js** `contagiros(gas, tanque)`: giro em verde com fim vermelho, marcha no meio, velocidade embaixo e o tanque no arco de fora.
- **escape.js**: fogo azul no escape dos esportivos. A fome não tem barra: o jogo avisa quando ela aperta.

## Queda, trânsito e briga
- **mole.js**: corpo mole. `K.derruba({ vx, vy, vz, gx, gy, gz })` solta as juntas de qualquer pessoa (20 pontos, passo de 1/120 s); ela rola, para e se levanta de onde caiu. Só cai em batida muito forte: carro acima de 21 m/s de impacto, moto acima de 11. Queda de mais de 5,5 m também, e tira vida conforme a altura (menos que isso ele rola).
- **frota.js**: cada motorista tem destino e segue o caminho mais curto (`planeja`). Carro parado na frente: espera de 4 a 10 s, dá ré, dá seta e contorna se os lados estiverem livres (`abre`).
- **multidao.js** e **reage.js**: parte das pessoas revida quando apanha; desistem se você saca arma, foge ou bate demais.

## Povo com destino
- **caminhos.js**: calçadas em linhas contínuas (nunca cortam a rua), travessias (com sinal e de esquina), portas, lojas e pontos ao lado de cada calçada e o caminho mais curto entre dois lugares (`rota`). `predios.js` conta em `ENTRADAS` onde ficou a porta de verdade de cada construção (loja de porta abaixada não recebe ninguém).
- **multidao.js**: cada pessoa escolhe para onde vai conforme a hora (`vontade`), espera o sinal, atravessa na faixa, entra pelo portão, compra na loja, olha vitrine, espera no ponto. Casais andam juntos, na orla há quem corra e quem vá até a água.
- **assar/mapa.py** `troca_posto`: postos extras no miolo da cidade, sem mexer no resto do mapa. São 11 postos.

## Pintura e hatch detalhado
- **pintura.js**: verniz (clearcoat) único para todos os carros: `VERNIZ` (medidas) e `pintura(material)` (flocos metálicos, cor que escurece na borda). Usado em `frota.js`, `gerador.js`, `direcao.js`, `moto.js` e `motoboy.js`.
- **golf.js** + `assar/golf.py`: carro detalhado feito de um modelo que o usuário trouxe. `dados/golf.bin` e `dados/golf/` ficam **fora do repositório** (licença do modelo não informada, só uso particular); sem eles o jogo segue sem esse carro. O conversor tira emblemas e marcas, separa porta, volante, rodas e luzes. `gerar('golf')` devolve as peças e `montar` cuida do resto.
- **antigo.js** + `assar/antigo.py` (sedã clássico) e **cupe.js** + `assar/cupe.py` (hatch cupê turbo): outros carros trazidos pelo usuário. `dados/antigo*` e `dados/cupe*` também ficam **fora do repositório** (licença não informada; o cupê parece ter saído de um jogo comercial): só uso particular. O clássico só tem casca e usa a cabine do gerador; o cupê traz tudo e guarda cor, aspereza e metal de cada peça numa paleta pequena. Roda de modelo novo: conferir o eixo (cambagem ou esterço embutidos fazem a roda bambear).
- **Drift** (`direcao.js`): entra com freio de mão + volante; `carro.lado` guarda o lado. O volante comanda o ângulo do carro e o gás segura a velocidade, então o drift continua até soltar o volante, frear ou parar. Volante ao contrário passa para o outro lado.

## Personagem principal, texturas PBR e drift
- **../heroi_praia.py** + `../apertar_praia.mjs`: geram o personagem padrão (`arquivos/dados/gente/praia/`) a partir da base MakeHuman (CC0): pele com poros e barba, camisa e bermuda estampadas, cabelo em mechas, óculos e relógio. `gente.js` (`praia()`) dá um material a cada parte. É o traje 0; o robô saiu da lista (jogos salvos antes são convertidos por `traje2`).
- **assar/pbr.py**: de cada textura tira `<nome>_p.webp` (sombra dos vãos, aspereza e altura). `realce.js` `pbr()` usa os três, com relevo de verdade (parallax), só na qualidade alta.
- **direcao.js**: `PESO` de cada carro atrasa a resposta. No drift o carro gira por conta própria (`yr`): freio de mão com o volante virado completa 360 graus, só no gás segura de lado, soltar o volante endireita. A câmera segue o rumo, não o bico. A moto continua como antes.
- **pano.js**: roupa dos moradores (perto e na multidão): estampa sorteada por pessoa (listra, xadrez, duas cores, desenho no peito, flores), dobras do pano e brilho de pele e cabelo. Usa a pose de T e o atributo `_parte`.
- **../povo_tex.py**: imagens dos moradores em 2048, com pele mais nítida (`arquivos/dados/gente/tex/`). A malha não muda. `m4` é outra pessoa na malha da `m1`; a `m2` saiu porque faltava um pedaço da canela. No celular a imagem cai para 1024.
- **Veículos trazidos pelo usuário** (só os arquivos dele aparecem no jogo; modelos e `dados/` derivados nunca entram no repositório, que é público): `assar/fbx.py` (integra, nsx, nsxgt, viatura) → `trazidos.js`; `assar/moto.py` → `moto.js` (a única moto); `assar/swat.py` → `swat.js` (camburão, de quatro estrelas para cima, trocado por `troca` em `policia.js`). `assar/rua.mjs` faz as versões leves do trânsito e da viatura (`carros.js`; a viatura fica em `LEI`, fora do trânsito). Há viaturas paradas perto das delegacias, que dá para furtar.
- **alarme.js**: carro vazio que não é do jogador dispara ao forçar a porta; buzina, setas e farol piscam até a ligação direta pegar. As setas (`naLata` em `frota.js`) acompanham a curva da lataria.
- **assar/modelo.py** + `../apertar_praia.mjs`: personagem trazido pelo usuário (traje 0, `modelo` em `gente.js`): juntas, pesos, pele, rosto pintado, roupa e cabelo. Modelo e `dados/gente/modelo/` ficam fora do repositório.

# Jogo (protótipo)

Abre em `/jogo/index.html`. Three.js puro, sem etapa de build.

| Arquivo | O que muda ali |
|---|---|
| `js/config.js` | velocidade, pulo, câmera, luz, cores, quantidade de gente e carros |
| `js/texturas.js` | asfalto, calçada, fachadas, céu (tudo desenhado por código) |
| `js/mundo.js` | mapa: quarteirões, prédios, palmeiras, postos, lojas de armas |
| `js/veiculos.js` | carros, motos, velocidade máxima, drift, trânsito |
| `js/tempo.js` | hora do dia, céu, lua, postes, farol, duração do dia |
| `js/cabine.js` | carro por dentro: volante, mãos, painel |
| `js/primeira.js` | visão de tiro em primeira pessoa: armas detalhadas, mira, coice, recarga |
| `js/mapa.js` | mapa grande |
| `js/plantas.js` | medidas das lojas em que se entra |
| `js/armas.js` | armas, mãos, bandoleira, tiro, munição |
| `js/estrago.js` | marcas de tiro nos carros: vidro trincado, furos |
| `js/quebra.js` | muros e caixas que quebram, entulho |
| `js/campo.js` | campo de tiro e alvos |
| `js/postura.js` | agachar, deitar, mergulhar, deslizar (C, Z; correndo, agachar desliza; no ar, mergulha; V troca a câmera) |
| `js/cobertura.js` | cobertura em carro, muro e caixa (tecla B): anda colado e sai só para mirar |
| `js/interiores.js` | lojas por dentro e atendentes |
| `js/arvores.js` | oitis, ipês, arbustos |
| `js/rodovia.js` | via expressa, muretas, placas e mar |
| `js/lataria.js` | forma curva dos carros |
| `js/personagem.js` | boneco, animações, pulo, roupa |
| `js/movimento.js` | movimento real do jogador: escolhe a cada instante a gravação que combina |
| `js/eventos.js` | tipos de crime e gravidade, aviso de acontecimentos |
| `js/sentidos.js` | visão, paredes, o que dá para notar de alguém |
| `js/central.js` | central da polícia: ocorrências, ficha, níveis, regiões quentes |
| `js/policia.js` | viaturas, policiais, bloqueio, abordagem, prisão |
| `js/rede.js` | ruas por onde a polícia anda |
| `js/cameras.js` | câmeras de segurança |
| `js/gente.js` | pessoas: personalidade, memória, reações |
| `js/bandidos.js` | assaltos feitos por outros personagens |
| `js/falas.js` | balões de fala |
| `js/vozes.js` | falas em voz alta (arquivos em `sons/`) |
| `js/controles.js` | joystick, botões, teclado |
| `js/efeitos.js` | névoa, poças com reflexo, brilho, raios de sol, cor, grama, poeira |
| `js/som.js` | vento, passos e motor, feitos por código |
| `js/queda.js` | queda com física, proteção da cabeça e levantar |
| `js/escalada.js` | agarrar beirada, andar pendurado, saltar entre beiradas e subir |
| `js/main.js` | junta tudo: câmera, colisão, radar |
| `js/corpo.js` | corpo do jogador em peças: busca a roupa na hora de vestir e solta a que saiu |
| `js/imagens.js` | imagens das pessoas: `.ktx2` comprimida na memória de vídeo, ou `.webp` se o aparelho não aceitar |
| `js/apoio.js` | ossos de apoio que seguram o volume das juntas |
| `js/vestir.js`, `js/provador.js` | máscara, moletom e colete; provador |
| `js/lib/` | Three.js r170 (MIT), ktx-parse e zstddec (MIT), Basis Universal (Apache 2.0, licença na pasta), não mexer |
| `modelos/` | bonecos 3D (.glb); `pecas/` uma roupa por arquivo; `tex/` imagens |

Corpos, rostos, cabelos e roupas: dados do MakeHuman, CC0 1.0, montados por `ferramentas/boneco.py` e comprimidos por `ferramentas/apertar.mjs`. O corpo do jogador: `pecas.py`, depois `apertar_pecas.mjs`, depois `separar.mjs`. Testes de junta e de roupa em `ferramentas/testes/`. Animações dos pedestres: Quaternius (https://quaternius.com), CC0 1.0. Uso comercial livre.

Movimento do jogador (`modelos/movimentos.glb`, montado por `ferramentas/movimento.py`): gravações de pessoas reais do CMU Graphics Lab Motion Capture Database (http://mocap.cs.cmu.edu, uso livre) e do 100STYLE Dataset, de Ian Mason, licença CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/), adaptadas ao nosso boneco. O crédito do 100STYLE é obrigatório: fica aqui e no mapa do jogo.

Vozes (`sons/`, gravadas por `ferramentas/vozes.py`): Kokoro-82M, de hexgrad (Apache 2.0, https://huggingface.co/hexgrad/Kokoro-82M). Ao criar ou mudar uma fala no código, rode a ferramenta de novo; fala sem gravação aparece só no balão.

# Movimento novo (página de teste, separada do jogo)

- `converter.py`: junta o boneco e as animações do Mixamo em `boneco.glb` e `movimentos.bin`. Tira o avanço de cada animação, guarda esse caminho à parte e mede a velocidade dos pés.
  `python converter.py -- pasta-dos-fbx pagina/dados` (precisa do pacote `bpy`)
- `pagina/corpo.js`: mistura as animações, pernas e tronco em separado, e ajusta pés, mãos e juntas.
- `pagina/controle.js`: decide o que o personagem faz (andar, correr, pular, agachar, deslizar, escalar, mirar, recarregar).
- `pagina/mundo.js`, `armas.js`, `main.js`, `index.html`: pátio, armas simples, câmera e botões.

Para abrir, a página precisa de `pagina/dados/` (gerada pelo conversor) e `pagina/lib/` (cópia de `public/jogo/js/lib`).
O boneco e as animações não ficam neste repositório porque o Mixamo não permite redistribuir os arquivos dele soltos.

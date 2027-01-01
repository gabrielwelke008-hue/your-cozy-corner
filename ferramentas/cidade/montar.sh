#!/bin/bash
# Junta a página da cidade: código daqui + módulos do boneco. $1: pasta de saída (com dados/, tex/ e lib/ já prontos)
D=$(cd "$(dirname "$0")" && pwd); for n in armas carro cobertura controle corpo efeitos golpes inimigos objetos sons; do cp "$D/../movimento2/pagina/$n.js" "$1/"; done; cp -r "$D"/pagina/* "$1/"
mkdir -p "$1/dados" "$1/tex"; cp -r "$D"/arquivos/dados/* "$1/dados/"; cp "$D"/arquivos/tex/* "$1/tex/"
J="$D/../../public/jogo"; mkdir -p "$1/dados/gente/pecas" "$1/dados/gente/tex" "$1/lib/libs"; cp "$J/modelos/personagem.glb" "$1/dados/gente/"; cp "$J/js/lib/libs/meshopt_decoder.module.js" "$1/lib/libs/"
for n in camiseta time jaqueta botao jeans bermuda social tenis bota sapato curto tras lado; do [ -f "$J/modelos/pecas/$n.glb" ] && cp "$J/modelos/pecas/$n.glb" "$1/dados/gente/pecas/"; cp "$J"/modelos/tex/$n.webp "$1/dados/gente/tex/"; [ -f "$J/modelos/tex/${n}_relevo.webp" ] && cp "$J/modelos/tex/${n}_relevo.webp" "$1/dados/gente/tex/"; done; cp "$J"/modelos/tex/{corpo,olho,cilio,sobrancelha,franja}.webp "$1/dados/gente/tex/"
cp "$J/modelos/pedestre.glb" "$1/dados/gente/"; cp "$J"/modelos/tex/{h1,h2,h3,h4,m1,m2,m3,policial}.webp "$1/dados/gente/tex/"
mkdir -p "$1/sons"; cp "$J"/js/vozes.js "$1/"; cp "$J"/sons/* "$1/sons/"
cp -r "$D"/arquivos/dados/gente "$1/dados/" # por último: imagens novas das pessoas no lugar das antigas

#!/bin/bash
# Junta a página da cidade: código daqui + módulos do boneco. $1: pasta de saída (com dados/, tex/ e lib/ já prontos)
D=$(cd "$(dirname "$0")" && pwd); for n in armas carro cobertura controle corpo efeitos golpes objetos sons; do cp "$D/../movimento2/pagina/$n.js" "$1/"; done; cp "$D"/pagina/* "$1/"
mkdir -p "$1/dados" "$1/tex"; cp "$D"/arquivos/dados/* "$1/dados/"; cp "$D"/arquivos/tex/* "$1/tex/"

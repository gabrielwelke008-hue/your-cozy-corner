// A ficha de cada arma. c: qual animação usa (curta ou longa); b: de que bolso sai a bala; cad: segundos entre tiros; dano: vezes o de uma bala comum;
// sobe: quanto a câmera pula; mao: coice em primeira pessoa; alvo: altura da alça de mira; curso: quanto o ferrolho anda; som: [forte, tom, volume, abafado]
export const AR = {
  pistola: { c: 'pistola', b: 'pistola', nome: 'Pistola 9 mm', tipo: 'PISTOLA', arq: 'nove', pente: 17, cad: .2, dano: 1, sobe: .026, mao: 1, alvo: .0605, curso: .034, preco: 350, som: [false, 1, 1] },
  beretta: { c: 'pistola', b: 'pistola', nome: 'Beretta', tipo: 'PISTOLA', arq: 'beretta', pente: 15, cad: .19, dano: 1.08, sobe: .027, mao: 1.05, alvo: .067, curso: .034, preco: 520, som: [false, .93, 1] },
  magnum: { c: 'pistola', b: 'magnum', nome: 'Magnum', tipo: 'REVÓLVER', arq: 'magnum', pente: 6, cad: .46, dano: 2.1, sobe: .06, mao: 2, alvo: .081, curso: 0, preco: 950, som: [true, .84, 1] },
  pesada: { c: 'pistola', b: 'magnum', nome: 'Pistola pesada', tipo: 'PISTOLA CALIBRE .50', arq: 'pesada', pente: 7, cad: .3, dano: 2.3, sobe: .066, mao: 2.1, alvo: .0735, curso: .046, preco: 1250, som: [true, .76, 1.05] },
  mac: { c: 'pistola', b: 'pistola', nome: 'MAC-11', tipo: 'SUBMETRALHADORA', arq: 'mac', pente: 32, cad: .062, dano: .6, sobe: .011, mao: .5, alvo: .0925, curso: .05, abre: 1.9, preco: 1400, som: [false, 1.2, .8] },
  tripla: { c: 'pistola', b: 'doze', nome: 'Cano triplo', tipo: 'ESPINGARDA CURTA', arq: 'jolly', pente: 3, cad: .62, dano: 1, chumbo: 9, larga: 1.7, sobe: .085, mao: 2.6, alvo: .111, curso: 0, abre: 1.4, preco: 1100, som: [true, .66, 1] },
  vityaz: { c: 'rifle', b: 'pistola', nome: 'Vityaz', tipo: 'SUBMETRALHADORA', arq: 'vityaz', pente: 30, cad: .082, dano: .78, sobe: .0085, mao: .45, alvo: .098, curso: 0, preco: 1700, som: [false, 1.1, .9] },
  rifle: { c: 'rifle', b: 'rifle', nome: 'Fuzil AM4', tipo: 'FUZIL', arq: 'fuzil', pente: 30, cad: .095, dano: 1, sobe: .013, mao: .62, alvo: .1715, curso: 0, zoom: 40, preco: 1800, som: [true, 1, 1] },
  m4: { c: 'rifle', b: 'rifle', nome: 'M4 tática', tipo: 'FUZIL COM SILENCIADOR', arq: 'm4', pente: 30, cad: .085, dano: .95, sobe: .0105, mao: .5, alvo: .139, curso: 0, preco: 3200, som: [false, .8, .34, true] },
  doze: { c: 'rifle', b: 'doze', nome: 'Espingarda', tipo: 'ESPINGARDA', arq: 'doze', pente: 7, cad: .5, dano: 1, chumbo: 8, larga: 1, sobe: .07, mao: 2.4, alvo: .096, curso: 0, preco: 900, som: [true, .72, 1] },
  sniper: { c: 'rifle', b: 'sniper', nome: 'Sniper AWM', tipo: 'RIFLE DE PRECISÃO', arq: 'sniper', pente: 5, cad: 1.35, dano: 3.2, sobe: .07, mao: 2.3, alvo: .1165, curso: .085, puxa: true, luneta: 11, longe: 220, preco: 4800, som: [true, .58, 1.15] },
  sniper2: { c: 'rifle', b: 'sniper', nome: 'Sniper de caça', tipo: 'RIFLE DE PRECISÃO', arq: 'sniper2', pente: 5, cad: 1.15, dano: 2.6, sobe: .06, mao: 2.1, alvo: .1285, curso: .07, puxa: true, luneta: 14, longe: 200, preco: 3400, som: [true, .68, 1.05] },
};
export const ehArma = k => k in AR, curta = k => AR[k]?.c === 'pistola';
export const BALAS = { pistola: ['9 mm', 24, 60], magnum: ['magnum', 12, 80], rifle: ['fuzil', 30, 150], doze: ['espingarda', 12, 90], sniper: ['sniper', 10, 220] };
// Modelos trazidos pelo usuário; autores no Sketchfab (licença CC-BY; a M4 é CC-BY-NC)
export const AUTORES = 'Armas: TORI106, BURNER, Mozberg_log, kutejnikov, tsabszy, suspensy, Leandro.Gomes, MKoegler3D, DJMaesen (Sketchfab, CC-BY / CC-BY-NC)';

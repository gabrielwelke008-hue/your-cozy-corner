// Planta das lojas em que dá para entrar. Medidas em metros; [x, z, largura, fundo, altura] de cada móvel. A porta fica em z = +fundo/2.
export const PORTA = { larg: 1.6, alt: 2.6 };
export const PLANTAS = {
  conveniencia: { W: 9.6, D: 9, minimo: 10, balcao: [-1.75, -.1], alto: [-3.65, -.1, Math.PI / 2], blocos: [[.9, -.4, .95, 4.2, 1.5], [3.1, -.4, .95, 4.2, 1.5], [1, -4.25, 7.4, .55, 2.5], [-2.7, -.2, .88, 3.75, 1.1], [-4.6, -.6, .45, 5, 2.2]] },
  armas: { W: 8.4, D: 8, minimo: 8.9, balcao: [0, -.7], alto: [.7, -2.75, 0], blocos: [[0, -1.6, 6.2, .9, 1.06], [-3.9, .4, .55, 2.6, 1.1], [3.9, .4, .55, 2.6, 1.1]] },
};

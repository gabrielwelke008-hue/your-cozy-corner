# Onde fica cada porta de cada modelo de prédio, tirado do próprio desenho (sem calcular luz). uso: python -I portas_lotes.py <saida.js>
import sys, os
P = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, P)
import json, hoteis, predios2
LISTA = []; velha = hoteis.porta
def porta(M, R, s0, s1, z0, z1, rec, cor):
    a, n = R.em(s0, -rec + .06); b, _ = R.em(s1, -rec + .06, -1); LISTA.append([round(float(v), 3) for v in (*a, *b, z0, z1)] + [[round(float(c), 3) for c in cor], id(M)]); velha(M, R, s0, s1, z0, z1, rec, cor)
hoteis.porta = porta; predios2.porta = porta
s = open(os.path.join(P, 'lotes.py')).read(); s = s[:s.index('import bpy')]; saida = sys.argv[1]; sys.argv = ['lotes.py', '/dev/null']
g = {'__file__': os.path.join(P, 'lotes.py'), '__name__': 'x'}; exec(compile(s, 'lotes.py', 'exec'), g)
R = {}
for p in g['P']: R[p['c']['nome']] = [l[:7] for l in LISTA if l[7] == id(p['G']['M'])]
open(saida, 'w').write('// Feito por ferramentas/miami/portas_lotes.py: portas de cada modelo de prédio [ax, ay, bx, by, chão, topo, cor], no desenho do lote.\nexport default ' + json.dumps(R, separators=(',', ':'), ensure_ascii=False) + ';\n')
print({k: [(round(((q[2]-q[0])**2+(q[3]-q[1])**2)**.5, 2), round(q[5]-q[4], 2), q[0]) for q in v] for k, v in R.items()})

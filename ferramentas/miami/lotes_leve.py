# Versão do celular: menos modelos de prédio no mesmo formato. uso: python3 lotes_leve.py lotes.bin lotes_p.bin
import sys, json, struct
FICA = ['CORAL', 'MIRAMAR', 'FLORIDA', 'LIDO', 'ORQUIDEA', 'HIBISCO', 'MAGNOLIA', 'BAIA 1', 'SEABREEZE', 'CASA AZUL', 'PARAISO', 'DOMINO', 'BISCAYNE', 'VERACRUZ', 'CORAL TOWER', 'MERIDIAN']; SEM = {'ferro', 'bronze', 'metal', 'terra', 'galva', 'barro', 'granilite', 'folhagem'}
b = open(sys.argv[1], 'rb').read(); n = struct.unpack('<I', b[:4])[0]; J = json.loads(b[4:4 + n]); o = 4 + n; B = []; off = 0
def copia(d):
    global off
    for k, tam in (('p', d['n'] * 8), ('no', d['n'] * 4), ('u', d['n'] * 8), ('c', d['n'] * 4), ('l', d['n'] * 4), ('g', d['n'] * 4), ('ix', d['i'] * d['b'])):
        q = b[o + d[k]:o + d[k] + tam]; q += b'\0' * (-len(q) % 4); d[k] = off; B.append(q); off += len(q)
J['lotes'] = [l for l in J['lotes'] if l['nome'] in FICA]
for l in J['lotes']: l['cheio'] = [d for d in l['cheio'] if d['mat'] not in SEM]; [copia(d) for d in l['cheio'] + l['longe']]
h = json.dumps(J, separators=(',', ':'), ensure_ascii=False).encode(); h += b' ' * (-len(h) % 4); open(sys.argv[2], 'wb').write(struct.pack('<I', len(h)) + h + b''.join(B)); print(len(J['lotes']), 'modelos', round((off + len(h)) / 1e6, 1), 'MB')

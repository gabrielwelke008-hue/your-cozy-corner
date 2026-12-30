#!/usr/bin/env python3
"""Grava as falas do jogo com o Kokoro-82M (Apache 2.0) e junta tudo em um arquivo por voz.
Uso: python3 vozes.py <pasta com m.onnx, tok.json e <voz>.bin> <pasta de saida> [ela|ele|ele2]
As frases saem direto do codigo (tudo o que passa por falar() ou dizer()); rode de novo quando mudar alguma."""
import json, os, re, subprocess, sys
import espeakng_loader, numpy as np, onnxruntime as ort, phonemizer
from phonemizer.backend.espeak.wrapper import EspeakWrapper as W
W.set_library(espeakng_loader.get_library_path()); W.set_data_path(espeakng_loader.get_data_path())
JS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'jogo', 'js'); VOZES = {'ela': 'pf_dora', 'ele': 'pm_alex', 'ele2': 'pm_santa'}
SOM = {'Tô': 'Tou', 'tô': 'tou', 'Hum.': 'Rum.'}  # so muda como se le, nao o balao

JUNTO = {'t^ʃ': 'ʧ', 'd^ʒ': 'ʤ', 'e^ɪ': 'A', 'a^ɪ': 'I', 'a^ʊ': 'W', 'o^ʊ': 'O', 'ɔ^ɪ': 'Y'}  # sons duplos que o modelo conhece como um simbolo so
def sons(t):
    p = phonemizer.phonemize(t, 'pt-br', preserve_punctuation=True, with_stress=True, tie='^').strip()
    for a, b in JUNTO.items(): p = p.replace(a, b)
    return re.sub('ɾə(?=[^aeiou])', 'ɾ', p.replace('^', '')).replace('Aŋ', 'eŋ')

def frases():
    out = {}
    for f in ('policia', 'bandidos', 'gente', 'main'):
        s = open(f'{JS}/{f}.js', encoding='utf-8').read()
        for m in re.finditer(r'(?:falar|dizer)\(', s):
            i = j = m.end(); d = 1
            while d: d += (s[j] == '(') - (s[j] == ')'); j += 1
            for q in re.findall(r"'([^']*)'", s[i:j - 1]):
                if re.match('[A-ZÀ-Ú]', q): out.setdefault(q, set()).add(f)
    return out

def main(pasta, saida, so=None):  # so: grava uma voz por vez (da para rodar as tres juntas); sem ela, grava todas
    v = json.load(open(f'{pasta}/tok.json'))['model']['vocab']; op = ort.SessionOptions(); op.intra_op_num_threads = 2; s = ort.InferenceSession(f'{pasta}/m.onnx', op); os.makedirs(saida, exist_ok=True); indice = {}; L = frases()
    for nome, voz in VOZES.items():
        if so and nome != so: continue
        est = np.fromfile(f'{pasta}/{voz}.bin', '<f4').reshape(-1, 1, 256); pac = b''; ind = indice[nome] = {}
        for t, onde in L.items():
            if nome == 'ela' and onde == {'policia'}: continue
            q = t
            for a, b in SOM.items(): q = q.replace(a, b)
            grito = t.endswith('!'); p = sons(q); k = [v[c] for c in p if c in v]
            x = s.run(None, {'input_ids': np.array([[0, *k, 0]]), 'style': est[len(k)], 'speed': np.array([1.02 if grito else 1.], 'f4')})[0].reshape(-1)
            cheio = np.flatnonzero(np.abs(x) > .012); x = x[max(0, cheio[0] - 500):cheio[-1] + 1800]; x = x / np.abs(x).max()
            if grito: x = np.tanh(1.7 * x)  # voz mais forte
            x = x * .16 / np.sqrt((x ** 2).mean()); x = np.tanh(x)
            pac_i = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', '24000', '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '32k', '-write_xing', '0', '-id3v2_version', '0', '-f', 'mp3', '-'], input=x.astype('<f4').tobytes(), capture_output=True, check=True).stdout
            ind[t] = [len(pac), len(pac_i), round(len(x) / 24000, 2)]; pac += pac_i
        open(f'{saida}/{nome}.mp3', 'wb').write(pac); print(nome, len(ind), 'frases', len(pac) // 1024, 'KB')
    if so: indice = indice[so]
    json.dump(indice, open(f'{saida}/vozes.json' if not so else f'{saida}/{so}.json', 'w'), ensure_ascii=False, separators=(',', ':'))

if __name__ == '__main__': main(*sys.argv[1:4])

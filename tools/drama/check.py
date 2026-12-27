"""Are the words right in our own recordings? Whisper listens to them, several in a row, for that is ten times faster than one by one, and those with a mistake once more alone.
usage: check.py <jobs.json> <out.json> <folder of whisper-large-v3-turbo for faster-whisper> [cuda]
jobs.json is what record.ts --list writes. out.json: for each name what was heard and cer, the share of letters that are wrong. Only what is new or has changed since is heard. It needs faster-whisper, jiwer and ffmpeg; the rented card has room for it beside the voices, and takes a minute for a city."""
import json, os, re, subprocess, sys, time, unicodedata
import numpy as np
from concurrent.futures import ThreadPoolExecutor
from faster_whisper import WhisperModel
from jiwer import cer
R, GAP = 16000, 11200
load = lambda f: np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True).stdout, np.float32)
# As it sounds and not as it is spelled, or half of the street names would be mistakes: Πύρρου and Πήρου are the same word to the ear
SAME = [('ου', 'U'), ('αυ', 'af'), ('ευ', 'ef'), ('ει', 'ι'), ('οι', 'ι'), ('υι', 'ι'), ('αι', 'ε'), ('η', 'ι'), ('υ', 'ι'), ('ω', 'ο'), ('γγ', 'γκ'), ('επτα', 'εφτα'), ('οκτ', 'οχτ'), ('εννεα', 'εννια')]
def norm(s):
    s = re.sub(r'\[[a-z ]+\]', '', s).lower().replace('ς', 'σ').replace('αϊ', 'α_ι').replace('άι', 'α_ι').replace('όι', 'ο_ι')
    s = ''.join(c for c in unicodedata.normalize('NFD', s) if not unicodedata.combining(c))
    for a, b in SAME: s = s.replace(a, b)
    return re.sub(r'(.)\1+', r'\1', re.sub(r'[\W_]+', '', s))
jobs, out = json.load(open(sys.argv[1])), sys.argv[2]
done = json.load(open(out)) if os.path.exists(out) else {}
jobs = [j for j in jobs if os.path.exists(j['file']) and (j['name'] not in done or done[j['name']]['size'] != os.path.getsize(j['file']))]
cuda = 'cuda' in sys.argv
m = WhisperModel(sys.argv[3], device='cuda' if cuda else 'cpu', compute_type='int8_float16' if cuda else 'int8', cpu_threads=3, num_workers=2 if cuda else 8)
figures = [-1] + [i for t, i in m.hf_tokenizer.get_vocab().items() if re.search(r'\d', t) and not t.startswith('<|')] # it writes them as words then, as the voice was given them
with ThreadPoolExecutor(16) as p: S = list(p.map(lambda j: load(j['file']), jobs))
def hear(some):
    parts, spans, n = [np.zeros(GAP, np.float32)], [], GAP
    for j, a in some:
        spans.append((n / R, (n + len(a)) / R, j)); parts += [a, np.zeros(GAP, np.float32)]; n += len(a) + GAP
    many = len(some) > 1
    words = [w for s in m.transcribe(np.concatenate(parts), language='el', beam_size=2, word_timestamps=many, condition_on_previous_text=False, suppress_tokens=figures)[0] for w in (s.words if many else [s])]
    for a, b, j in spans:
        h = ''.join((w.word if many else w.text) for w in words if not many or a - .35 <= (w.start + w.end) / 2 <= b + .35).strip()
        c = round(cer(norm(j['as']), norm(h) or '-'), 3)
        if j['name'] not in new or c < new[j['name']]['cer']: new[j['name']] = dict(cer=c, heard=h, text=j['as'], secs=round(b - a, 2), size=os.path.getsize(j['file']))
new, t0, left, rows = {}, time.time(), [(j, a[:25 * R]) for j, a in zip(jobs, S)], []
while left:
    some, n = [], GAP
    while left and (not some or n + len(left[0][1]) < 26 * R): some.append(left.pop(0)); n += len(some[-1][1]) + GAP
    rows.append(some)
with ThreadPoolExecutor(2 if cuda else 8) as p: list(p.map(hear, rows))
with ThreadPoolExecutor(2 if cuda else 8) as p: list(p.map(lambda x: hear([x]), [(j, a) for j, a in zip(jobs, S) if new[j['name']]['cer'] > .1]))
done.update(new); json.dump(done, open(out, 'w'), ensure_ascii=False)
print(len(new), 'in', round(time.time() - t0), 's;', sum(v['cer'] > .12 for v in new.values()), 'above 0.12')

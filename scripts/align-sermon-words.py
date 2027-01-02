"""Attach real word timings to a registered sermon transcript (Clova-note style seek).

The registered transcript text is kept exactly as is. faster-whisper listens to the
audio with word timestamps, and its words are matched to the transcript character by
character inside each caption cue. Words the recogniser missed get times interpolated
between the nearest matched words of the same cue.

Usage (from the project folder):
  python3 scripts/align-sermon-words.py a_261203001 \
      tmp/audio/a_261203001.m4a

Writes captions/word-timings/<id>.json and
registers it in word-timings/index.json. The recogniser output is cached in tmp/ so a
rerun only redoes the matching.
"""
import argparse, json, re, sys, time
from difflib import SequenceMatcher
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TIMINGS = ROOT / 'captions/word-timings'
KEEP = re.compile(r'[0-9a-z가-힣ㄱ-ㆎ]')
PAD = 4.0  # seconds of slack around each cue when looking for recogniser words


def utf16(text):
    return len(text.encode('utf-16-le')) // 2


def fetch_segments(video_id):
    path = TIMINGS.parent / f'{video_id}.json'
    if not path.exists():
        sys.exit(f'{video_id}: 등록된 자막을 찾지 못했습니다.')
    return json.loads(path.read_text(encoding='utf-8'))['segments']


SLICE_SECONDS = 600  # 긴 음성은 10분씩 끊어 인식한다. 30분 넘게 한 번에 돌리면 VAD 상태가 무너져 뒤쪽 말소리를 놓치는 일이 있다(2026-12-26).


def av_open_compat():
    """PyAV 19부터 av.open에서 metadata_errors 인자가 없어져 faster-whisper 1.2.1의 decode_audio가 TypeError로 깨진다(2027-01-02).

    faster-whisper가 부르는 av.open에서 그 인자만 떼어 낸다. PyAV 18 이하면 아무것도 하지 않는다.
    """
    import inspect
    import av
    real_open = av.open
    try:
        supports = 'metadata_errors' in inspect.signature(real_open).parameters
    except (TypeError, ValueError):  # PyAV 19는 내장 함수라 signature를 읽지 못한다 → 버전으로 판단
        try:
            supports = int(str(av.__version__).split('.')[0]) < 19
        except ValueError:
            supports = False
    if supports:
        return

    def open_without_metadata_errors(*args, **kwargs):
        kwargs.pop('metadata_errors', None)
        return real_open(*args, **kwargs)

    av.open = open_without_metadata_errors


def recognise(audio, model_name, cache):
    if cache.exists():
        print('음성인식 캐시 사용:', cache, flush=True)
        return json.loads(cache.read_text())
    from faster_whisper import WhisperModel
    from faster_whisper.audio import decode_audio
    av_open_compat()
    print(f'음성인식 시작 (모델 {model_name}) — 설교 길이에 따라 수 분 걸립니다.', flush=True)
    model = WhisperModel(model_name, device='cpu', compute_type='int8')
    samples = decode_audio(str(audio), sampling_rate=16000)
    total = len(samples) / 16000
    step = SLICE_SECONDS * 16000
    words, t0 = [], time.time()
    for start in range(0, len(samples), step):  # 조각마다 VAD를 새로 시작하고, 시각은 조각 시작만큼 더한다
        offset = start / 16000
        segs, info = model.transcribe(samples[start:start + step], language='ko', word_timestamps=True,
                                      vad_filter=True, beam_size=5, condition_on_previous_text=False)
        for s in segs:
            for w in s.words or []:
                words.append([round(w.start + offset, 3), round(w.end + offset, 3), w.word])
            print(f'\r  {(s.end + offset)/60:5.1f}분 / {total/60:.1f}분', end='', flush=True)
    print(f'\n  단어 {len(words)}개, {time.time()-t0:.0f}초', flush=True)
    cache.parent.mkdir(parents=True, exist_ok=True)
    cache.write_text(json.dumps(words, ensure_ascii=False))
    return words


def asr_chars(words):
    """Flatten recogniser words into (char, time) with time spread across each word."""
    out = []
    for start, end, text in words:
        chars = [c for c in text.lower() if KEEP.match(c)]
        for k, c in enumerate(chars):
            out.append((c, start + (end - start) * k / max(len(chars), 1)))
    return out


def align_segment(seg, chars):
    text, s0, s1 = seg['text'], seg['start'], seg['end']
    tokens = [(m.start(), m.group()) for m in re.finditer(r'\S+', text)]
    if not tokens:
        return [], 0.0
    norm = [(i, c) for i, c in enumerate(text.lower()) if KEEP.match(c)]
    window = [(c, t) for c, t in chars if s0 - PAD <= t <= s1 + PAD]
    hit = {}
    if norm and window:
        a = ''.join(c for _, c in norm); b = ''.join(c for c, _ in window)
        for blk in SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks():
            if blk.size < 2:  # single-letter matches are mostly coincidence
                continue
            for k in range(blk.size):
                hit[norm[blk.a + k][0]] = window[blk.b + k][1]
    # one anchor per token: time of its first matched character
    anchors = []
    for idx, (off, tok) in enumerate(tokens):
        ts = [hit[i] for i in range(off, off + len(tok)) if i in hit]
        if ts:
            anchors.append((idx, min(max(ts[0], s0), s1)))
    # drop anchors that would run backwards (keep longest non-decreasing chain)
    best = []
    if anchors:
        n = len(anchors); length = [1]*n; prev = [-1]*n
        for j in range(n):
            for i in range(j):
                if anchors[i][1] <= anchors[j][1] and length[i] + 1 > length[j]:
                    length[j], prev[j] = length[i] + 1, i
        j = max(range(n), key=lambda k: length[k])
        while j >= 0:
            best.append(anchors[j]); j = prev[j]
        best.reverse()
    matched = len(best) / len(tokens)
    # interpolate the rest by character position between anchors (cue edges as bounds)
    pos = [off for off, _ in tokens]
    known = {i: t for i, t in best}
    bounds = [(-1, s0)] + best + [(len(tokens), s1)]
    starts = []
    for idx in range(len(tokens)):
        if idx in known:
            starts.append(known[idx]); continue
        lo = max(b for b in bounds if b[0] < idx)
        hi = min(b for b in bounds if b[0] > idx)
        pl = pos[lo[0]] if lo[0] >= 0 else 0
        ph = pos[hi[0]] if hi[0] < len(tokens) else len(text)
        frac = (pos[idx] - pl) / max(ph - pl, 1)
        starts.append(lo[1] + (hi[1] - lo[1]) * frac)
    words = []
    for idx, (off, tok) in enumerate(tokens):
        st = min(max(starts[idx], s0), s1 - 0.05)
        nxt = starts[idx + 1] if idx + 1 < len(tokens) else s1
        en = min(max(nxt, st + 0.05), s1)
        words.append({'offset': utf16(text[:off]), 'length': utf16(tok), 'text': tok,
                      'start': round(st, 3), 'end': round(en, 3)})
    return words, matched


def align(segments, words):
    chars = asr_chars(words)
    out, ratios = [], []
    for seg in segments:
        w, r = align_segment(seg, chars)
        out.append({'start': seg['start'], 'text': seg['text'], 'words': w})
        ratios.append((r, seg))
    return out, ratios


def main():
    p = argparse.ArgumentParser()
    p.add_argument('video_id'); p.add_argument('audio')
    p.add_argument('--model', default='small', help='base / small / medium (클수록 정확, 느림)')
    p.add_argument('--version', default=time.strftime('%Y%m%d-%H%M'))
    a = p.parse_args()
    segments = fetch_segments(a.video_id)
    print(f'{a.video_id}: 자막 구간 {len(segments)}개', flush=True)
    words = recognise(Path(a.audio), a.model, ROOT / f'tmp/asr/{a.video_id}-{a.model}.json')
    out, ratios = align(segments, words)
    total = sum(len(s['text'].split()) for s in segments)
    good = sum(r * len(s['text'].split()) for r, s in ratios)
    print(f'음성과 직접 맞춘 단어 비율: {good/max(total,1):.0%} (나머지는 앞뒤 단어 사이로 보간)')
    for r, s in ratios:
        if r < 0.3 and len(s['text']) > 30:
            print(f'  주의 {s["start"]/60:5.1f}분 구간 일치 {r:.0%}: {s["text"][:40]}')
    TIMINGS.mkdir(parents=True, exist_ok=True)
    (TIMINGS / f'{a.video_id}.json').write_text(json.dumps({'segments': out}, ensure_ascii=False, separators=(',', ':')))
    index_path = TIMINGS / 'index.json'
    index = json.loads(index_path.read_text()) if index_path.exists() else {}
    index[a.video_id] = a.version
    index_path.write_text(json.dumps(index, ensure_ascii=False))
    print('저장:', TIMINGS / f'{a.video_id}.json')
    print('이제 firebase deploy --only hosting 으로 배포하면 적용됩니다.')


if __name__ == '__main__':
    main()

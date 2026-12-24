"""음성 설교의 1분짜리 자막 덩어리를 '문장 크기 줄 + 단어별 진짜 시간'으로 바꿉니다. (2026-12-11)

클로바노트 자막은 한 줄이 1분 넘게 길어서, 스크립트·음성·파란 단어 강조가 다 어긋나요.
이 스크립트는 음성을 직접 듣고(faster-whisper) 단어마다 시간을 맞춘 뒤:
  1) captions/<id>.json        자막을 문장 크기 줄로 잘라 다시 저장 (글자는 그대로)
  2) captions/word-timings/<id>.json  단어별 시간 (새 줄 + 예전 1분 줄 둘 다: 예전에 만든 큐티도 맞게)
  3) captions/word-timings/index.json 에 등록
큐티노트가 1)·2)를 읽어요.

사용법 (프로젝트 폴더에서):
  내 컴퓨터: python3 scripts/align-audio-sermon.py a_261210001 tmp/audio/a_261210001.m4a
  깃허브: python scripts/align-audio-sermon.py a_261210001 audio.m4a --model small
이미 나눈 설교(줄이 짧은 설교)는 건드리지 않아요. 다시 하려면 --force.
"""
import argparse, importlib.util, json, re, statistics, sys, time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CAPTIONS = ROOT / 'captions'
TIMINGS = CAPTIONS / 'word-timings'
spec = importlib.util.spec_from_file_location('aligner', ROOT / 'scripts/align-sermon-words.py')
aligner = importlib.util.module_from_spec(spec); spec.loader.exec_module(aligner)

SENTENCE_END = re.compile(r'[.?!…。]["\'”’)]*$')
MIN_CHARS = 8      # 이보다 짧은 문장('아멘.' 같은)은 다음 말과 한 줄로
MAX_CHARS = 70     # 문장이 너무 길면 이 근처 단어에서 줄을 나눔
MAX_SECONDS = 12


def utf16(text):
    return len(text.encode('utf-16-le')) // 2


def split_segment(seg):
    """단어 시간이 붙은 1분 덩어리 하나를 문장 크기 줄 여러 개로 나눕니다."""
    words = seg['words']
    if not words:
        return [{'start': seg['start'], 'end': seg['end'], 'text': seg['text'], 'words': []}]
    lines, cur = [], []
    for w in words:
        cur.append(w)
        text = ' '.join(x['text'] for x in cur)
        span = cur[-1]['end'] - cur[0]['start']
        if (SENTENCE_END.search(w['text']) and len(text) >= MIN_CHARS) or len(text) >= MAX_CHARS or span >= MAX_SECONDS:
            lines.append(cur); cur = []
    if cur:
        if lines and len(' '.join(x['text'] for x in cur)) < MIN_CHARS:
            lines[-1].extend(cur)   # 끝에 남은 아주 짧은 말은 앞줄에 붙임
        else:
            lines.append(cur)
    out = []
    for ws in lines:
        text = ' '.join(x['text'] for x in ws)
        start = ws[0]['start']
        end = max(ws[-1]['end'], start + 0.3)
        rows, off = [], 0
        for x in ws:
            rows.append({'offset': utf16(text[:off]), 'length': utf16(x['text']), 'text': x['text'],
                         'start': x['start'], 'end': x['end']})
            off += len(x['text']) + 1
        out.append({'start': round(start, 3), 'end': round(end, 3), 'text': text, 'words': rows})
    return out


def main():
    p = argparse.ArgumentParser()
    p.add_argument('video_id'); p.add_argument('audio')
    p.add_argument('--model', default='small')
    p.add_argument('--force', action='store_true')
    p.add_argument('--dry-run', action='store_true', help='맞추기만 해 보고 파일은 안 씀(깃허브 시험용)')
    a = p.parse_args()
    cap_path = CAPTIONS / f'{a.video_id}.json'
    caption = json.loads(cap_path.read_text(encoding='utf-8'))
    segs = [s for s in caption['segments'] if str(s.get('text', '')).strip()]
    avg = statistics.mean(s['end'] - s['start'] for s in segs)
    if avg < 10 and not a.force:
        print(f'{a.video_id}: 이미 짧은 줄이에요(평균 {avg:.1f}초). 건너뜀.')
        return
    for s in segs:  # 띄어쓰기를 한 칸으로 (줄을 나눌 때 글자 위치가 어긋나지 않게)
        s['text'] = re.sub(r'\s+', ' ', s['text']).strip()
    print(f'{a.video_id}: 자막 {len(segs)}줄, 평균 {avg:.0f}초 → 단어 시간 맞추기', flush=True)
    t0 = time.time()
    words = aligner.recognise(Path(a.audio), a.model, ROOT / f'tmp/asr/{a.video_id}-{a.model}.json')
    old_rows, ratios = aligner.align(segs, words)
    total = sum(len(s['text'].split()) for s in segs)
    good = sum(r * len(s['text'].split()) for r, s in ratios)
    if good / max(total, 1) < 0.4:
        sys.exit(f'❌ 음성과 자막이 너무 안 맞아요(직접 맞춘 단어 {good/max(total,1):.0%}). 녹음·자막 파일이 같은 설교인지 확인해 주세요. 자막은 그대로 두었어요.')
    if a.dry_run:
        print(f'(시험) 직접 맞춘 단어 {good/max(total,1):.0%}, {time.time()-t0:.0f}초 — 파일은 그대로')
        return
    for row, seg in zip(old_rows, segs):
        row['end'] = seg['end']
    new = [line for row in old_rows for line in split_segment(row)]
    for i in range(len(new) - 1):  # 줄끝이 다음 줄 시작을 넘지 않게
        if new[i]['end'] > new[i + 1]['start'] and new[i + 1]['start'] > new[i]['start']:
            new[i]['end'] = new[i + 1]['start']
            for w in new[i]['words']:
                w['end'] = min(w['end'], new[i]['end'])
    caption['segments'] = [{'start': s['start'], 'end': s['end'], 'text': s['text']} for s in new]
    timing_rows = [{'start': s['start'], 'text': s['text'], 'words': s['words']} for s in new]
    timing_rows += [{'start': r['start'], 'text': r['text'], 'words': r['words']} for r in old_rows]  # 예전 큐티용
    TIMINGS.mkdir(parents=True, exist_ok=True)
    (TIMINGS / f'{a.video_id}.json').write_text(json.dumps({'segments': timing_rows}, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    index_path = TIMINGS / 'index.json'
    index = json.loads(index_path.read_text(encoding='utf-8')) if index_path.exists() else {}
    index[a.video_id] = time.strftime('%Y%m%d-%H%M')
    index_path.write_text(json.dumps(index, ensure_ascii=False), encoding='utf-8')
    cap_path.write_text(json.dumps(caption, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    for path in (cap_path, TIMINGS / f'{a.video_id}.json', index_path):
        json.loads(path.read_text(encoding='utf-8'))  # 깨지지 않았는지 확인
    new_avg = statistics.mean(s['end'] - s['start'] for s in new)
    print(f'✅ {a.video_id}: {len(segs)}줄 → {len(new)}줄(평균 {new_avg:.1f}초), 직접 맞춘 단어 {good/max(total,1):.0%}, {time.time()-t0:.0f}초')


if __name__ == '__main__':
    main()

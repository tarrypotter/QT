"""유튜브 자동 자막의 단어별 시간을 word-timings로 저장합니다. (2026-12-23)

유튜브 자막 원본(json3)에는 단어마다 실제로 말한 시간이 들어 있어요.
음성을 받거나 다시 듣지 않아도 파란 단어 강조와 단어 눌러 이동이 음성에 맞아요.
자막 줄과 글자는 바꾸지 않고, 단어 시간만 따로 붙입니다.

사용법: python scripts/align-youtube-words.py <videoId> [json3파일]
  json3파일을 안 주면 직접 받아 와요 (pip install youtube-transcript-api).
"""
import bisect, json, re, sys, time
from pathlib import Path

CAPTIONS = Path(__file__).resolve().parent.parent / 'captions'
TIMINGS = CAPTIONS / 'word-timings'


def utf16(text):
    return len(text.encode('utf-16-le')) // 2


def fetch(video_id):
    from youtube_transcript_api import YouTubeTranscriptApi
    api = YouTubeTranscriptApi()
    track = api.list(video_id).find_generated_transcript(['ko'])
    r = api._http_client.get(track._url.replace('&fmt=srv3', '') + '&fmt=json3')
    r.raise_for_status()
    return r.json()


def main():
    video_id = sys.argv[1]
    raw = json.loads(Path(sys.argv[2]).read_text(encoding='utf-8')) if len(sys.argv) > 2 else fetch(video_id)
    segs = json.loads((CAPTIONS / f'{video_id}.json').read_text(encoding='utf-8'))['segments']
    cues = {}
    for e in raw['events']:
        words = [[(e['tStartMs'] + s.get('tOffsetMs', 0)) / 1000, t]
                 for s in e.get('segs', []) for t in re.sub(r'>>|\[[^\]]*\]|♪', ' ', s['utf8']).split()]
        if words:
            cues[round(e['tStartMs'] / 1000, 3)] = words
    starts = sorted(w[0] for ws in cues.values() for w in ws)
    rows, exact, total = [], 0, 0
    for seg in segs:
        tokens = [(m.start(), m.group()) for m in re.finditer(r'\S+', seg['text'])]
        total += len(tokens)
        src = cues.get(seg['start'])
        if not src or [t for _, t in src] != [t for _, t in tokens]:
            continue  # 맞지 않는 줄은 앱이 예전처럼 글자 수로 짐작
        words = []
        for (off, tok), (start, _) in zip(tokens, src):
            i = bisect.bisect_right(starts, start)
            end = min(starts[i] if i < len(starts) else seg['end'], start + 1.5, seg['end'])  # 쉬는 동안은 강조하지 않게
            words.append({'offset': utf16(seg['text'][:off]), 'length': utf16(tok), 'text': tok,
                          'start': round(start, 3), 'end': round(end, 3)})
        if all(w['end'] > w['start'] for w in words):
            rows.append({'start': seg['start'], 'text': seg['text'], 'words': words}); exact += len(words)
    if exact < total * 0.8:
        sys.exit(f'❌ 자막과 단어 시간이 너무 안 맞아요({exact}/{total}). 아무것도 바꾸지 않았어요.')
    (TIMINGS / f'{video_id}.json').write_text(json.dumps({'segments': rows}, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    index = json.loads((TIMINGS / 'index.json').read_text(encoding='utf-8'))
    index[video_id] = time.strftime('%Y%m%d-%H%M')
    (TIMINGS / 'index.json').write_text(json.dumps(index, ensure_ascii=False), encoding='utf-8')
    print(f'✅ {video_id}: {len(rows)}/{len(segs)}줄, 실제 시간이 붙은 단어 {exact}/{total}')


if __name__ == '__main__':
    main()

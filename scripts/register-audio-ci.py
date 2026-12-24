"""깃허브 Actions에서 음성 설교(목·토)를 등록합니다. (2026-12-09)

노트북 없이 피클 AI 등이 `incoming-audio/` 폴더에 아래 세 파일을 같은 이름으로 올리면 돌아갑니다.
  <이름>.m4a (또는 .mp3 .wav .aac .mp4)   녹음 파일
  <이름>.srt (또는 .vtt, 클로바노트 .txt)   시간이 적힌 자막
  <이름>.json   {"title": "제목", "date": "2026-12-11", "passage": "다니엘 6:1-10"}  (speaker는 생략 가능)
               (2026-12-25) 이미 목록에 있는 음성 설교(스크립트 전용 등)에 원본 음성을 붙일 때는
               "videoId": "a_261224001" 을 넣어요. 그러면 새 설교를 만들지 않고 그 설교를 바꿔요.
               교정된 스크립트는 captions/<videoId>.json을 그대로 쓰므로 자막(.srt) 파일은 필요 없어요.

하는 일: 녹음 줄이기(ffmpeg) → Cloudflare R2에 올리기 → captions/<id>.json 만들기
        → captions/index.json에 추가 → 다 쓴 incoming-audio 파일 지우기.
배포와 커밋은 워크플로(.github/workflows/audio-sermon.yml)가 합니다.

시험(올리기 없이):  python3 scripts/register-audio-ci.py --dry-run [--incoming 폴더]
"""
import argparse, json, os, re, subprocess, sys, tempfile, urllib.request
from datetime import date as Date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CAPTIONS = ROOT / 'captions'
R2_BUCKET = 'sermon-audio'
R2_PUBLIC = 'https://pub-0fa831302f294a109e0cb575024dbce3.r2.dev'
AUDIO_EXT = ('.m4a', '.mp3', '.wav', '.aac', '.mp4')
CAPTION_EXT = ('.srt', '.vtt', '.txt')
DEFAULT_SPEAKER = '임헌규 담임목사'

# ---- 자막 읽기 (scripts/register-sermon.py 와 같은 규칙) ----------------------
NOISE = re.compile(r'\[[^\]\n]{1,20}\]|>>')


def fail(msg):
    print('❌ ' + msg, flush=True)
    summary('❌ ' + msg)
    sys.exit(1)


def summary(line):
    path = os.environ.get('GITHUB_STEP_SUMMARY')
    if path:
        with open(path, 'a', encoding='utf-8') as f:
            f.write(line + '\n\n')


def clean(text):
    lines = [re.sub(r'\s+', ' ', l).strip() for l in NOISE.sub(' ', text).split('\n')]
    return ' '.join(l for l in lines if l)


def parse_time(t):
    parts = [float(x) for x in t.replace(',', '.').split(':')]
    while len(parts) < 3:
        parts.insert(0, 0.0)
    return parts[0] * 3600 + parts[1] * 60 + parts[2]


def read_captions(path):
    """SRT / VTT / 클로바노트 txt 를 [{'start','end','text'}] 로 읽습니다."""
    raw = Path(path).read_text(encoding='utf-8-sig').replace('\r\n', '\n').replace('\r', '\n').strip()
    segs = []
    if '-->' in raw:
        for block in re.split(r'\n\s*\n', raw):
            lines = block.split('\n')
            idx = next((i for i, l in enumerate(lines) if '-->' in l), None)
            if idx is None:
                continue
            a, b = [x.strip().split(' ')[0] for x in lines[idx].split('-->')]
            text = clean(re.sub(r'<[^>]+>', '', '\n'.join(lines[idx + 1:])))
            if text:
                segs.append({'start': round(parse_time(a), 3), 'end': round(parse_time(b), 3), 'text': text})
    else:  # 클로바노트 txt: "참석자 1 00:06" 다음 줄부터 문단
        head = re.compile(r'^(\S.{0,19}?)\s+((?:\d+:)?\d{1,2}:\d{2})$')
        blocks, cur = [], None
        for line in raw.split('\n'):
            line = line.strip(); m = head.match(line)
            if m:
                cur = {'start': parse_time(m.group(2)), 'text': []}; blocks.append(cur)
            elif cur is not None and line:
                cur['text'].append(line)
        blocks = [b for b in blocks if b['text']]
        for i, b in enumerate(blocks):
            text = clean('\n'.join(b['text']))
            nxt = blocks[i + 1]['start'] if i + 1 < len(blocks) else None
            end = nxt if nxt and nxt > b['start'] else b['start'] + max(3, len(text) / 6)
            if text:
                segs.append({'start': round(b['start'], 3), 'end': round(end, 3), 'text': text})
    segs = [s for s in segs if s['end'] > s['start']]
    if not segs:
        fail(f'{Path(path).name}: 시간이 적힌 자막을 읽지 못했어요. SRT·VTT 또는 클로바노트 txt(참석자·시간 포함)를 넣어 주세요.')
    return sorted(segs, key=lambda s: s['start'])


# ---- 한 편 처리 -------------------------------------------------------------

def find_sibling(meta, exts, what):
    found = [p for p in meta.parent.iterdir() if p.stem == meta.stem and p.suffix.lower() in exts]
    if not found:
        fail(f'{meta.name}: 같은 이름의 {what} 파일이 없어요 ({", ".join(exts)} 중 하나, 예: {meta.stem}{exts[0]}).')
    if len(found) > 1:
        fail(f'{meta.name}: 같은 이름의 {what} 파일이 여러 개예요: {", ".join(p.name for p in found)}')
    return found[0]


def read_meta(meta):
    try:
        m = json.loads(meta.read_text(encoding='utf-8-sig'))
    except ValueError as e:
        fail(f'{meta.name}: JSON 형식이 깨졌어요 ({e}).')
    if not isinstance(m, dict):
        fail(f'{meta.name}: {{"title": ..., "date": ..., "passage": ...}} 모양이어야 해요.')
    for k in ('title', 'date', 'passage'):
        if not str(m.get(k) or '').strip():
            fail(f'{meta.name}: "{k}" 값이 비어 있어요.')
    m = {k: str(v).strip() for k, v in m.items() if isinstance(v, (str, int, float))}
    if not re.fullmatch(r'\d{4}-\d{2}-\d{2}', m['date']):
        fail(f'{meta.name}: date는 2026-12-11 처럼 써 주세요 (지금: {m["date"]}).')
    try:
        Date.fromisoformat(m['date'])
    except ValueError:
        fail(f'{meta.name}: 없는 날짜예요 ({m["date"]}).')
    m.setdefault('speaker', DEFAULT_SPEAKER)
    m['speaker'] = m['speaker'] or DEFAULT_SPEAKER
    return m


def new_id(day, index):
    taken = {e.get('videoId') for e in index} | {p.stem for p in CAPTIONS.glob('a_*.json')}
    base = 'a_' + day.replace('-', '')[2:]
    for n in range(1, 1000):
        vid = f'{base}{n:03d}'
        if vid not in taken:
            return vid
    fail('설교 ID를 만들 수 없어요.')


def compress(audio, out):
    cmd = ['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', str(audio), '-vn',
           '-ac', '1', '-ar', '22050', '-c:a', 'aac', '-b:a', '32k', '-movflags', '+faststart', str(out)]
    if subprocess.run(cmd).returncode != 0 or not out.exists() or out.stat().st_size < 10_000:
        fail(f'{audio.name}: 녹음 파일을 줄이지 못했어요. 파일이 깨졌는지 확인해 주세요.')
    print(f'  녹음 줄이기: {audio.stat().st_size / 1e6:.1f}MB → {out.stat().st_size / 1e6:.1f}MB', flush=True)


def upload(small, key):
    if not os.environ.get('CLOUDFLARE_API_TOKEN'):
        fail('깃허브 Secrets에 CLOUDFLARE_API_TOKEN이 없어요. 사용자에게 Cloudflare R2 키를 넣어 달라고 해 주세요.')
    r = subprocess.run(['npx', '-y', 'wrangler@4', 'r2', 'object', 'put', f'{R2_BUCKET}/{key}', '--file', str(small),
                        '--content-type', 'audio/mp4', '--remote'])
    if r.returncode != 0:
        fail('Cloudflare R2에 올리지 못했어요. CLOUDFLARE_API_TOKEN 권한(Workers R2 Storage 편집)을 확인해 주세요.')
    url = f'{R2_PUBLIC}/{key}'
    req = urllib.request.Request(url, headers={'Range': 'bytes=0-1023', 'User-Agent': 'qt-sermon-ci'})
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            if resp.status not in (200, 206):
                raise OSError(resp.status)
    except Exception as e:
        fail(f'R2에 올렸지만 주소가 열리지 않아요 ({url}, {e}).')
    return url


def check(meta, index):
    """올리기 전에 모든 것을 확인합니다(하나라도 틀리면 아무것도 바꾸지 않음)."""
    m = read_meta(meta)
    audio = find_sibling(meta, AUDIO_EXT, '녹음')
    vid = m.get('videoId')
    if vid:  # 2026-12-25: 이미 있는 음성 설교(스크립트 전용 등)에 원본 음성을 붙입니다.
        old = next((e for e in index if e.get('videoId') == vid), None)
        if not old or old.get('source_type') != 'audio':
            fail(f'{meta.name}: 바꿀 음성 설교가 목록에 없어요 ({vid}).')
        if old.get('date') != m['date'] or old.get('title') != m['title']:
            fail(f'{meta.name}: {vid}의 날짜·제목이 달라요 ({old.get("date")} {old.get("title")}).')
        cap_path = CAPTIONS / f'{vid}.json'
        if not cap_path.exists():
            fail(f'{meta.name}: {vid}.json 스크립트 파일이 없어요.')
        caps = None  # 교정된 스크립트(captions/<id>.json)를 그대로 쓰고, 자막(.srt)은 필요 없어요.
        segs = json.loads(cap_path.read_text(encoding='utf-8'))['segments']
    else:
        caps = find_sibling(meta, CAPTION_EXT, '자막')
        for e in index:
            if e.get('date') == m['date'] and e.get('title') == m['title']:
                fail(f'{meta.name}: 같은 날짜·제목의 설교가 이미 있어요 ({e.get("videoId")}). 새로 넣지 않았어요.')
        segs = read_captions(caps)
    if audio.stat().st_size > 95_000_000:
        fail(f'{audio.name}: 녹음 파일이 너무 커요(95MB 넘음). m4a나 mp3로 올려 주세요.')
    return m, audio, caps, segs


def register(meta, m, audio, caps, segs, index, dry_run):
    vid = m.get('videoId') or new_id(m['date'], index)
    print(f'▶ {m["date"]} {m["title"]} ({m["passage"]}) → {vid}, 자막 {len(segs)}줄', flush=True)
    key = f'{m["date"]}-{vid}.m4a'
    if dry_run:
        url = f'{R2_PUBLIC}/{key}'
        print('  (시험 실행: 녹음 줄이기·R2 올리기·파일 쓰기는 건너뜀)', flush=True)
    else:
        with tempfile.TemporaryDirectory() as tmp:
            small = Path(tmp) / key
            compress(audio, small)
            url = upload(small, key)
    entry = {'videoId': vid, 'title': m['title'], 'date': m['date'], 'speaker': m['speaker'],
             'passage': m['passage'], 'source_type': 'audio', 'media_url': url}
    caption = {'language': 'ko', 'source_type': 'audio', 'media_url': url, 'segments': segs}
    if not dry_run:
        (CAPTIONS / f'{vid}.json').write_text(json.dumps(caption, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    return entry


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--incoming', default=str(ROOT / 'incoming-audio'))
    ap.add_argument('--dry-run', action='store_true')
    a = ap.parse_args()
    folder = Path(a.incoming)
    metas = sorted(p for p in folder.glob('*.json')) if folder.is_dir() else []
    if not metas:
        print('incoming-audio 폴더에 등록할 설교(.json)가 없어요.')
        return
    index_path = CAPTIONS / 'index.json'
    index = json.loads(index_path.read_text(encoding='utf-8'))
    checked = [(meta, *check(meta, index)) for meta in metas]
    added = []
    for meta, m, audio, caps, segs in checked:
        e = register(meta, m, audio, caps, segs, index, a.dry_run)
        at = next((i for i, x in enumerate(index) if x.get('videoId') == e['videoId']), None)
        if at is None:
            index.append(e)
        else:
            index[at] = e  # 이미 있는 설교에 음성을 붙인 경우: 같은 자리에서 바꿔 끼움
        added.append(e)
        index.sort(key=lambda x: x.get('date', ''), reverse=True)  # 같은 날짜는 기존 순서 유지
        if not a.dry_run:  # 한 편씩 바로 저장해서, 중간에 멈춰도 올린 설교는 목록에 남게 함
            index_path.write_text(json.dumps(index, ensure_ascii=False, indent=1), encoding='utf-8')
            json.loads(index_path.read_text(encoding='utf-8'))  # 깨지지 않았는지 확인
            for p in (meta, audio, caps):
                if p: p.unlink()
        summary(f'✅ 음성 설교 등록: {m["date"]} {m["title"]} ({m["passage"]}) · `{e["videoId"]}`')
    titles = ', '.join(f'{e["date"]} {e["title"]}' for e in added)
    out = os.environ.get('GITHUB_OUTPUT')
    if out:
        with open(out, 'a', encoding='utf-8') as f:
            f.write(f'titles={titles}\n')
            f.write('ids=' + ' '.join(e['videoId'] for e in added) + '\n')  # 단어별 시간 맞추기 단계에서 씀
    print('완료:', titles)


if __name__ == '__main__':
    main()

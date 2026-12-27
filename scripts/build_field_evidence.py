"""Build a reproducible OpenAlex snapshot, independent of TopicWind's selected-venue packs.

Run from the repository root with python3 scripts/build_field_evidence.py.
Only public lists are read. One day's responses are cached in ignored scripts/cache.
"""
import datetime as dt
import hashlib
import json
import os
import time
from pathlib import Path
from urllib import parse, request, error

ROOT = Path(__file__).resolve().parents[1]
TODAY = dt.datetime.now(dt.timezone.utc).date()
CACHE = ROOT / 'scripts/cache/field-evidence' / str(TODAY)
CACHE.mkdir(parents=True, exist_ok=True)
YEARS = list(range(TODAY.year - 5, TODAY.year + 1))
TYPES = 'type:article|review|conference-paper'
BASE = 'https://api.openalex.org/works'
ID_ROOT = 'https://openalex.org/'
PACKS = ROOT / 'public/packs'
# One primary field per work. A field is assigned to exactly one realm.
REALMS = {
    'math-systems': [26, 18], 'cs-ai': [17], 'phys-earth': [31, 16, 19],
    'eng-mat-energy': [22, 25, 21, 15], 'life-agri': [13, 11, 23, 24, 34],
    'med-neuro': [27, 30, 28, 32, 29, 35, 36], 'econ-soc-law': [20, 14, 33],
    'humanities-arts': [12],
}
assert sorted(sum(REALMS.values(), [])) == list(range(11, 37))


def load(**params):
    url = BASE + '?' + parse.urlencode({'include_pulled': 'true', 'per_page': 100, **params})
    file = CACHE / (hashlib.sha256(url.encode()).hexdigest() + '.json')
    if file.exists():
        return json.loads(file.read_text())
    if os.environ.get('OPENALEX_API_KEY'):
        url += '&api_key=' + parse.quote(os.environ['OPENALEX_API_KEY'])
    if '.search:' in params.get('filter', ''):
        time.sleep(1.2)
    for retry in range(4):
        try:
            req = request.Request(url, headers={'User-Agent': 'TopicWind/3.0 (https://topicwind.com)'})
            with request.urlopen(req, timeout=30) as res:
                data = json.load(res)
            if not ('results' in data or 'group_by' in data):
                raise ValueError('Malformed API response')
            data.pop('meta', None)
            file.write_text(json.dumps(data))
            return data
        except error.HTTPError as exc:
            if exc.code == 429 and exc.headers.get("x-ratelimit-remaining") != "0" and retry < 3:
                retry_delay = max(2 ** (retry + 1), int(exc.headers.get('retry-after', '0')))
                if retry_delay <= 60:
                    time.sleep(retry_delay)
                    continue
            if exc.code < 500 or retry == 3:
                raise RuntimeError('OpenAlex HTTP %d' % exc.code) from None
        except (error.URLError, TimeoutError):
            if retry == 3:
                raise RuntimeError('OpenAlex did not respond') from None
        time.sleep(2 ** retry)


def field_counts(expr):
    groups = load(filter=expr, group_by='primary_topic.field.id')['group_by']
    return {int(g['key'].split('/')[-1]): g['count'] for g in groups if g['key'] and g['key'].startswith(ID_ROOT + 'fields/')}


def read_notices(work):
    return [n['id'].split('/')[-1] for n in work.get('pull_notice_works') or [] if n.get('id')]


def build_atlas():
    fields = {k: {'volume': [], 'high': [], 'retracted': []} for k in sum(REALMS.values(), [])}
    for year in YEARS:
        common = TYPES + ',publication_year:' + str(year)
        volume = field_counts(common)
        high = field_counts(common + ',citation_normalized_percentile.is_in_top_10_percent:true,is_pulled:false,is_retracted:false')
        retracted = field_counts(common + ',is_retracted:true')
        assert volume.keys() == fields.keys() and high.keys() == fields.keys()
        for k, series in fields.items():
            assert 0 < high[k] <= volume[k] and 0 <= retracted.get(k, 0) <= volume[k] - high[k]
            series['volume'].append(volume[k])
            series['high'].append(high[k])
            series['retracted'].append(retracted.get(k, 0))
        print(year, sum(volume.values()), sum(high.values()), sum(retracted.values()), flush=True)
    realms = {}
    for realm, ids in REALMS.items():
        expr = f"{TYPES},publication_year:{YEARS[0]}-{YEARS[-2]},primary_topic.field.id:" + '|'.join(map(str, ids))
        # The leading topics are ranked by number of active papers in the five full years.
        groups = load(filter=expr + ',is_pulled:false,is_retracted:false', group_by='primary_topic.id', per_page=5)['group_by']
        topics = [{'name': g['key_display_name'], 'count': g['count'], 'id': g['key'].split('/')[-1]}
                  for g in groups if g.get('key_display_name')]
        works = load(filter=expr + ',is_retracted:true', select='id,display_name,pull_notice_works,publication_year,is_retracted',
                     sort='cited_by_count:desc', per_page=20)['results']
        examples = [{'id': w['id'].split('/')[-1], 'name': w['display_name'], 'year': w['publication_year'],
                     'notice': read_notices(w)[0]} for w in works if w.get('is_retracted') and read_notices(w)][:3]
        print(realm, [t['name'] for t in topics], len(examples), flush=True)
        realms[realm] = {'fields': ids, 'topics': topics, 'examples': examples}
    return {'asOf': str(TODAY), 'years': YEARS, 'types': TYPES[5:].split('|'), 'realms': realms, 'fields': fields}


def build_status_index():
    ids = set()
    for path in sorted(PACKS.glob('*.json')):
        if path.stem == 'index':
            continue
        data = json.loads(path.read_text())
        ids.update(p['id'] for p in data['topCitedPapers'] + data['latestPapers'] if p['id'])
    keys = sorted(ids)
    status = {}
    for offset in range(0, len(keys), 80):
        batch = keys[offset:offset + 80]
        results = load(filter='openalex:' + '|'.join(batch),
                       select='id,is_pulled,is_retracted,pull_notice_works,type')['results']
        for work in results:
            key = work['id'].split('/')[-1]
            if key not in batch:
                continue  # Don't assert a status for a merged or absent identifier.
            if work.get('is_retracted') is True or work.get('is_pulled') is True:
                status[key] = ['retracted' if work['is_retracted'] else 'pulled', work['type'], *read_notices(work)]
            elif work.get('is_retracted') is False and work.get('is_pulled') is False:
                status[key] = ['unflagged', work['type']]
        print('checked', len(status), 'of', len(keys), flush=True)
    if len(status) < len(keys) * .9:
        raise RuntimeError('Insufficient status coverage')
    return {'asOf': str(TODAY), 'works': dict(sorted(status.items()))}


if __name__ == '__main__':
    atlas = build_atlas()
    status = build_status_index()
    for name, payload in [('src/data/fieldEvidence.json', atlas), ('public/catalog/paper-status.json', status)]:
        out = ROOT / name
        tmp = out.with_suffix('.tmp')
        tmp.write_text(json.dumps(payload, ensure_ascii=False, indent=2 if name.startswith('src') else None) + '\n')
        tmp.replace(out)
    print('Retractions and withdrawals:', {k: v for k, v in status['works'].items() if v[0] != 'unflagged'})

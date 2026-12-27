"""Build disjoint topic/year/type counts for the zoomable research atlas.

Run after build_field_evidence.py. Only writes public metadata and counts.
OPENALEX_API_KEY is read from the environment for cursor paging.
"""
import concurrent.futures as futures
import hashlib
import json
import os
import time
from collections import Counter, defaultdict
from pathlib import Path
from urllib import parse, request, error

from build_field_evidence import ROOT, TODAY, YEARS, TYPES, CACHE, REALMS

FOLDER = CACHE / 'tree'
FOLDER.mkdir(exist_ok=True)
TOKEN = os.environ.get('OPENALEX_API_KEY', '').strip()
TYPENAMES = TYPES.split(':')[1].split('|')
DATES = [YEARS[0] - 1] + YEARS  # Keep a baseline for the first year's YoY.
METRICS = {
    'volume': '',
    'high': ',citation_normalized_percentile.is_in_top_10_percent:true,is_pulled:false,is_retracted:false',
    'retracted': ',is_retracted:true',
}


def api(path, **params):
    base = 'https://api.openalex.org/' + path + '?' + parse.urlencode(params)
    cache = FOLDER / (hashlib.sha256(base.encode()).hexdigest()+'.json')
    if cache.exists():
        return json.loads(cache.read_text())
    if not TOKEN:
        raise RuntimeError('An OpenAlex key is needed for topic cursor paging.')
    url = base + '&api_key=' + parse.quote(TOKEN)
    for attempt in range(5):
        try:
            req = request.Request(url, headers={'User-Agent': 'TopicWind/3.0 (https://topicwind.com)'})
            with request.urlopen(req, timeout=40) as response:
                data = json.load(response)
            # Exclude request metadata (including full query strings) from the cache.
            result = {'rows': data['results' if path == 'topics' else 'group_by'],
                      'count': data['meta']['count'], 'next': data['meta'].get('next_cursor')}
            cache.write_text(json.dumps(result))
            return result
        except error.HTTPError as exc:
            if exc.code == 429 and exc.headers.get('x-ratelimit-remaining') != '0':
                retry = int(exc.headers.get('retry-after') or 1)
                if retry <= 30:
                    time.sleep(max(1, retry))
                    continue
            if exc.code < 500:
                raise RuntimeError('OpenAlex HTTP %d' % exc.code) from None
        except (error.URLError, TimeoutError):
            pass
        time.sleep(2 ** attempt)
    raise RuntimeError('OpenAlex did not respond to the grouped request')


def number(link):
    return int(link.split('/')[-1].removeprefix('T'))


def get_taxonomy():
    cursor = '*'
    topics, subfields = {}, {}
    while cursor:
        data = api('topics', select='id,display_name,subfield,field,domain', per_page=200, cursor=cursor)
        for record in data['rows']:
            tid, sid, fid, did = [number(link) for link in (
                record['id'], record['subfield']['id'], record['field']['id'], record['domain']['id'])]
            meta = [fid, did, record['subfield']['display_name']]
            assert subfields.setdefault(sid, meta) == meta
            topics[tid] = [sid, record['display_name']]
        print('topics',len(topics),'/',data['count'],flush=True)
        cursor = data['next']
        if len(topics) == data['count']:
            break
    assert len(topics) == data['count']
    assert {meta[0] for meta in subfields.values()} == set(sum(REALMS.values(), []))
    (FOLDER / 'subfields.json').write_text(json.dumps(subfields,ensure_ascii=False,indent=1))
    (FOLDER / 'topics.json').write_text(json.dumps(topics,ensure_ascii=False))
    return topics, subfields


def partitions(topics):
    # Multi-column grouping has a per-level limit and does not support cursors.
    # Batch whole subfields such that even their union fits in a single page.
    groups = Counter(t[0] for t in topics.values())
    batches = []
    for sid, count in groups.most_common():
        if count > 200:
            raise RuntimeError('Split the large subfield explicitly before refreshing: %s' % sid)
        for group in batches:
            if len(group) < 10 and sum(groups[x] for x in group) + count <= 200:
                group.append(sid)
                break
        else:
            batches.append([sid])
    return batches


def collect(args):
    metric, group = args
    filters = (f'{TYPES},publication_year:{DATES[0]}-{DATES[-1]},primary_topic.subfield.id:'
               + '|'.join(str(i) for i in group) + METRICS[metric])
    data = api('works',filter=filters,include_pulled='true',per_page=200,
               group_by='primary_topic.id,publication_year,type')
    if sum(row['count'] for row in data['rows']) != data['count']:
        if len(group) < 2:
            raise RuntimeError('Incomplete topic groups for subfield %s' % group)
        middle = len(group) // 2
        a = collect((metric,group[:middle]))[2]
        b = collect((metric,group[middle:]))[2]
        return metric, group, {**a, **b}
    counts = {}
    for row in data['rows']:
        tid = number(row['key'])
        cells = [0] * (len(DATES) * len(TYPENAMES))
        for year in row['groups']:
            index = DATES.index(int(year['key'])) * len(TYPENAMES)
            for t in year['groups']:
                cells[index + TYPENAMES.index(t['key'].split('/')[-1])] = t['count']
            assert sum(cells[index:index+len(TYPENAMES)]) == year['count']
        assert sum(cells) == row['count']
        counts[tid] = cells
    return metric, group, counts


def build():
    topics, subs = get_taxonomy()
    batches = partitions(topics)
    print('subfields', len(subs), 'batches',len(batches),flush=True)
    measures = {k:{} for k in METRICS}
    jobs = [(k, group) for k in measures for group in batches]
    with futures.ThreadPoolExecutor(max_workers=3) as executor:
        for i,(metric,group,counts) in enumerate(executor.map(collect,jobs)):
            for tid, series in counts.items():
                assert topics[tid][0] in group and tid not in measures[metric]
                measures[metric][tid] = series
            print('groups',i+1,len(jobs),metric,len(counts),flush=True)
    old = json.loads((ROOT/'src/data/fieldEvidence.json').read_text())
    assert old['years'] == YEARS and old['types'] == TYPENAMES
    sums = defaultdict(Counter)
    rows = []
    for tid, (sid,name) in sorted(topics.items()):
        values = [measures[k].get(tid, [0]*len(DATES)*len(TYPENAMES)) for k in METRICS]
        for volume, high, pulled in zip(*values):
            assert 0 <= high + pulled <= volume
        if not sum(values[0]):
            continue
        for metric, series in zip(METRICS,values):
            for j, year in enumerate(DATES):
                sums[(subs[sid][0],metric)][year] += sum(series[j*3:j*3+3])
        rows.append([tid,sid,name,*values])
    result = {'date':str(TODAY),'years':DATES, 'types':TYPENAMES,'subfields':subs,'topics':rows}
    differences=[]
    for field, raw in old['fields'].items():
        for metric in METRICS:
            actual = [sums[(int(field),metric)][year] for year in YEARS]
            if actual != raw[metric]:
                differences.append((field,metric,raw[metric],actual))
    print('valid rows',len(rows),'differences',len(differences),differences[:5],flush=True)
    temp = FOLDER/'compiled.json'
    temp.write_text(json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n')
    if differences:
        raise RuntimeError('Snapshot drift. Reconcile the overview with the current snapshot first.')
    out=ROOT/'public/catalog/atlas-tree.json'
    out.write_bytes(temp.read_bytes())
    print('written',out,out.stat().st_size)


if __name__ == '__main__':
    build()

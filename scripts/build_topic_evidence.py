"""Aggregate the whole matching cohort for each indexed topic, not its top-cited sample."""
import json
import re
from build_field_evidence import ROOT, PACKS, TODAY, YEARS, TYPES, load, read_notices


def compile_filter(pack):
    # Some legacy audit strings recorded only the first 55 of 100 venues.
    expr = pack['audit']['compiledOpenAlexFilter']
    ids = pack['poolMeta'].get('uniqueSourceIds') or []
    if ids and expr.startswith('primary_location.source.id:'):
        assert len(ids) <= 100 and all(re.fullmatch(r'S\d+', s) for s in ids)
        expr = 'primary_location.source.id:' + '|'.join(ids) + ',' + expr.split(',', 1)[1]
    expr = re.sub(r'(^|,)publication_year:\d{4}-\d{4},', r'\1', expr)
    return f"{expr},publication_year:{YEARS[0]}-{YEARS[-2]},{TYPES}"


def collect():
    output = {}
    for card in json.loads((PACKS / "index.json").read_text()):
        key = card['packId']
        pack = json.loads((PACKS / (key + '.json')).read_text())
        expr = compile_filter(pack)
        grouped = load(filter=expr, group_by="is_retracted")['group_by']
        counts = {g['key']: g['count'] for g in grouped}
        assert set(counts) <= {'true', 'false'}
        total = sum(counts.values())
        retracted = counts.get('true', 0)
        high = load(filter=expr + ',citation_normalized_percentile.is_in_top_10_percent:true,is_pulled:false,is_retracted:false',
                    group_by="publication_year")['group_by'] if total else []
        top = sum(g['count'] for g in high)
        assert top + retracted <= total
        print(key, total, top, retracted, flush=True)
        notices = []
        if retracted:
            works = load(filter=expr + ',is_retracted:true', select='id,display_name,pull_notice_works,publication_year,is_retracted')['results']
            notices = [{'id': w['id'].split('/')[-1], 'title': w['display_name'], 'year': w['publication_year'],
                        'links': read_notices(w)} for w in works if w.get('is_retracted')]
            assert len(notices) == min(100, retracted)
        output[key] = {'total': total, 'high': top, 'retracted': retracted, 'filter': expr, 'notices': notices}
    return {"asOf": str(TODAY), "period": [YEARS[0], YEARS[-2]], "tracks": output}


if __name__ == '__main__':
    data = collect()
    output = ROOT / 'src/data/topicEvidence.json'
    output.write_text(json.dumps(data, indent=2, ensure_ascii=False) + '\n')

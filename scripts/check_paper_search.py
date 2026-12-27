"""Manual, networked known-item search audit. Does not run in CI."""
import argparse
import json
import re
import time
import unicodedata
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

# Query, work identifier (DOI, normalized title or OpenAlex ID), optional author.
DEVELOPMENT = [
    ('高阶拓扑与后训练', '10.52202/087202-0473', ''),
    ('最优传输与熵正则化', 'Sinkhorn Distances: Lightspeed Computation of Optimal Transport', ''),
    ('检索增强生成', 'Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks', ''),
    ('气候临界点', '10.1126/science.abn7950', ''),
    ('钙钛矿太阳能电池', '10.1038/nphoton.2014.134', ''),
    ('单细胞空间转录组', '10.1038/s41467-024-55325-4', ''),
    ('脑电情绪识别', '10.1109/ner.2013.6695876', ''),
    ('双重差分法', '10.1016/j.jeconom.2020.12.001', ''),
    ('数字文化遗产', '10.1016/j.culher.2006.10.007', ''),
]
# Selected from publisher records before running the separate verification set.
VERIFICATION = [
    ('conformal prediction', 'A Gentle Introduction to Conformal Prediction and Distribution-Free Uncertainty Quantification', ''),
    ('graph neural networks', 'A Comprehensive Survey on Graph Neural Networks', ''),
    ('gravitational waves', '10.1103/PhysRevLett.116.061102', ''),
    ('rechargeable lithium batteries', '10.1038/35104644', ''),
    ('biodiversity loss', '10.1038/nature11148', ''),
    ('brain computer interface', '10.1016/S1388-2457(02)00057-3', ''),
    ('synthetic control methods', '10.1198/jasa.2009.ap08746', ''),
    ('distant reading', 'Distant Reading', 'Moretti'),
]


def normalized(text):
    return re.sub(r'[^a-z0-9]', '', unicodedata.normalize('NFKD', text.casefold()))


def audit(url, cases, save=None):
    if save:
        save.mkdir(parents=True, exist_ok=True)
    for i, (q, expected, author) in enumerate(cases):
        if i:
            time.sleep(1.2)
        try:
            req = Request(url.rstrip('/') + '/api/papers?' + urlencode({'q': q}),
                          headers={'User-Agent': 'TopicWind/3.0 (https://topicwind.com)', 'Accept': 'application/json'})
            with urlopen(req, timeout=32) as res:
                data = json.load(res)
                if save:
                    (save / (str(i) + '.json')).write_text(json.dumps(data, ensure_ascii=False))
            active = [p for p in data['papers'] if p['status'] not in ('retracted', 'pulled')]
            rank = next((n for n, p in enumerate(active, 1)
                         if ((p.get('doi') or '').casefold() == expected.casefold()
                             or normalized(p['title']) == normalized(expected) or p['id'] == expected)
                         and author.casefold() in ' '.join(p['authors']).casefold()), None)
            print(q, rank or 'miss', len(active), data['unavailable'], active[0]['title'][:70] if active else 'empty', sep=' | ', flush=True)
        except HTTPError as err:
            print(q, 'unavailable', err.code, sep=' | ', flush=True)
            if err.code in (401, 403, 429, 503):
                break


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--url', default='http://127.0.0.1:8788')
    parser.add_argument('--set', choices=('development', 'verification'), default='verification')
    parser.add_argument('--save', type=Path)
    args = parser.parse_args()
    audit(args.url, VERIFICATION if args.set == 'verification' else DEVELOPMENT, args.save)

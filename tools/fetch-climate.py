"""気象庁の平年値（1991〜2020年）を取り、index.html の CITY に書きこむ。  python3 tools/fetch-climate.py"""
import json, re, subprocess, sys, time
from html.parser import HTMLParser
from pathlib import Path

URL = 'https://www.data.jma.go.jp/stats/etrn/view/nml_sfc_ym.php?prec_no={}&block_no={}&year=&month=&day=&view='
# 都市名: (都府県・地方番号, 地点番号)。番号が正しいかは、ページに書かれた地点名と照らして確かめる
ST = {'札幌': (14, 47412), '青森': (31, 47575), '盛岡': (33, 47584), '仙台': (34, 47590), '秋田': (32, 47582), '山形': (35, 47588), '福島': (36, 47595),
      '水戸': (40, 47629), '宇都宮': (41, 47615), '前橋': (42, 47624), '熊谷': (43, 47626), '千葉': (45, 47682), '東京': (44, 47662), '横浜': (46, 47670),
      '新潟': (54, 47604), '富山': (55, 47607), '金沢': (56, 47605), '福井': (57, 47616), '甲府': (49, 47638), '長野': (48, 47610), '岐阜': (52, 47632), '静岡': (50, 47656), '名古屋': (51, 47636), '津': (53, 47651),
      '彦根': (60, 47761), '京都': (61, 47759), '大阪': (62, 47772), '神戸': (63, 47770), '奈良': (64, 47780), '和歌山': (65, 47777),
      '鳥取': (69, 47746), '松江': (68, 47741), '岡山': (66, 47768), '広島': (67, 47765), '下関': (81, 47762), '徳島': (71, 47895), '高松': (72, 47891), '松山': (73, 47887), '高知': (74, 47893),
      '福岡': (82, 47807), '佐賀': (85, 47813), '長崎': (84, 47817), '熊本': (86, 47819), '大分': (83, 47815), '宮崎': (87, 47830), '鹿児島': (88, 47827)}  # 那覇は冬が栽培の中心で、3月始まりのモデルに合わないため入れない


class Table(HTMLParser):
    """rowspan と colspan をほどいて、表をマス目に直す"""
    def __init__(s):
        super().__init__(); s.tables, s.cell, s.text = [], None, ''
    def handle_starttag(s, t, a):
        a = dict(a)
        if t == 'table': s.tables.append([]); s.cell = None
        elif t == 'tr' and s.tables: s.tables[-1].append([]); s.cell = None
        elif t in ('td', 'th') and s.tables and s.tables[-1]:
            s.cell = [a.get('rowspan', 1), a.get('colspan', 1), '']; s.tables[-1][-1].append(s.cell)
    def handle_endtag(s, t):
        if t in ('td', 'th', 'tr', 'table'): s.cell = None
    def handle_data(s, d):
        s.text += d
        if s.cell: s.cell[2] += d.strip()

def grid(rows):
    g = {}
    for y, r in enumerate(rows):
        x = 0
        for rs, cs, t in r:
            while (y, x) in g: x += 1
            for i in range(int(rs)):
                for j in range(int(cs)): g[y + i, x + j] = t
            x += int(cs)
    w = max(x for _, x in g) + 1
    return [[g.get((y, x), '') for x in range(w)] for y in range(len(rows))]

def num(t):
    m = re.fullmatch(r'(-?\d+(?:\.\d+)?)\s*[)\]]?', t)
    if not m: raise ValueError(f'数値ではない値: {t!r}')
    return float(m[1])

def parse(html, name):
    p = Table(); p.feed(html)
    if not re.search(re.escape(name) + r'[（(]', p.text) or '平年値' not in p.text: raise ValueError('地点名が合わない')
    for t in p.tables:
        rows = grid(t) if t else []
        body = {r[0]: r for r in rows if re.fullmatch(r'\d+月|年', r[0])}
        if len(body) == 13: break
    else: raise ValueError('月別の表がない')
    heads = [r for r in rows if r[0] not in body]
    col = lambda *w: next(x for x in range(1, len(rows[0])) if all(any(k in r[x] for r in heads) for k in w))
    ix = {'ta': col('気温', '平均'), 'tx': col('気温', '日最高'), 'tn': col('気温', '日最低'), 'rn': col('降水量'), 'sn': col('日照時間')}
    out = {k: [num(body[f'{m}月'][x]) for m in range(1, 13)] for k, x in ix.items()}
    # 年の値と突き合わせて、列の取りちがえを防ぐ
    for k, x in ix.items():
        y, v = num(body['年'][x]), sum(out[k])
        if k in ('rn', 'sn'): ok = abs(v - y) <= max(5, y * .01)
        else: ok = abs(v / 12 - y) <= .15
        if not ok: raise ValueError(f'{k}: 月の合計と年の値が合わない {v} {y}')
    if not all(a <= b <= c for a, b, c in zip(out['tn'], out['ta'], out['tx'])): raise ValueError('気温の大小が合わない')
    return out

if __name__ == '__main__':
    city = {}
    for n, (p, b) in ST.items():
        h = subprocess.run(['curl', '-fsS', '-m', '20', '--retry', '2', URL.format(p, b)], capture_output=True)
        if h.returncode: sys.exit(f'{n}: 取得できません {h.stderr.decode()}')
        try: city[n] = parse(h.stdout.decode('utf-8'), n)
        except (ValueError, StopIteration) as e: sys.exit(f'{n}: {e!r}')
        time.sleep(.3)  # 相手のサーバーに負担をかけない
    f = Path(__file__).parent.parent / 'index.html'; s = f.read_text('utf-8')
    js = 'const CITY=' + json.dumps(city, ensure_ascii=False, separators=(',', ':')).replace('.0,', ',').replace('.0]', ']') + '; // 気象庁 平年値'
    s, c = re.subn(r'const CITY=.*', lambda _: js, s)
    if c != 1: sys.exit('index.html の CITY が見つかりません')
    f.write_text(s, 'utf-8'); print(len(city), '都市を書きこみました')

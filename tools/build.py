# -*- coding: utf-8 -*-
# 日常韓語片語 500：由 tools/src/*.txt 產生 data.js、data/phrases.csv（在 tools 資料夾執行：python3 build.py）
# 片語檔格式：級別|語氣|韓文|中文|例句|例句中文|小提醒；新的情境檔加在 CATS 最後面（編號才會接在後面，舊編號不能改）
# 日常對話：src/dialogs.txt（格式寫在檔案開頭）；python3 build.py --fixture-dlg 寫入對話編號檔（只在新對話發布前做）
import re, json, csv, os, sys, collections
from roman import roman, syll_roman
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
CATS = [('c01_greet','greet','打招呼與寒暄','👋'),('c02_polite','polite','請求、道謝與道歉','🙏'),('c03_react','react','回應與意見','💭'),
        ('c04_feel','feel','心情與關心','❤️'),('c05_plan','plan','時間與約定','📅'),('c06_food','food','吃飯與點餐','🍜'),('c07_shop','shop','購物與付款','🛍️'),
        ('c08_travel','travel','交通、問路與旅行','🚇'),('c09_phone','phone','電話、訊息與網路','📱'),('c10_learn','learn','學韓語與溝通','📖')]
LEVELS = [dict(n=1,zh='入門',en='Starter',d='背起來馬上能用的招呼、道謝與求生句'),dict(n=2,zh='基礎',en='Basic',d='簡單句子，能表達需要、回答問題'),
          dict(n=3,zh='實用',en='Practical',d='旅行、吃飯、購物等大部分情境都能開口'),dict(n=4,zh='進階',en='Advanced',d='句子稍長，說得更自然、更有禮貌'),
          dict(n=5,zh='熟練',en='Fluent',d='韓國人常說的口語和慣用說法')]
TONES = {'F':dict(zh='正式',d='-ㅂ니다／-습니다：問候、工作場合、對長輩或陌生人'),'P':dict(zh='禮貌',d='-요：對誰說都不失禮，初學先學這個'),
         'C':dict(zh='半語',d='只對很熟的朋友、晚輩說；對長輩說會失禮'),'N':dict(zh='通用',d='沒有語尾，不分場合都能說')}
SIMP = set('着妳裏们这说时对么为会没还过吗发现样点买卖车东书给让话请谢问题钱饭机场电网络号码们门间听见觉学习欢乐写读认识欢办应该边进远运动开关头脸体')
def rows(fn):
    for i, l in enumerate(open(os.path.join(HERE, 'src', fn), encoding='utf-8').read().split('\n')):
        if l.strip() and not l.startswith('#'): yield i + 1, l
err = []; PH = []; seen = {}
def chk(c, m):
    if not c: err.append(m)
for fn, cid, cz, ic in CATS:
    for ln, l in rows(fn + '.txt'):
        f = l.split('|'); where = f'{fn}.txt 第 {ln} 行'
        if len(f) != 7: err.append(f'{where}：欄位數 {len(f)}（要 7 個）'); continue
        lv, tone, ko, zh, ex, exz, note = [x.strip() for x in f]
        chk(lv in '12345' and len(lv) == 1, f'{where}：級別 {lv}')
        chk(tone in TONES, f'{where}：語氣 {tone}')
        core = re.sub(r'[.!?~]+$', '', ko)
        auto = 'F' if re.search(r'(니다|니까)$', core) else 'P' if re.search(r'(요|죠)$', core) else None
        chk(auto is None or auto == tone, f'{where}：{ko} 的語氣應該是 {auto}（寫成 {tone}）')
        chk(auto is not None or tone in 'CNP', f'{where}：{ko} 沒有 -요／-니다 語尾，語氣要寫 C、N 或 P')
        for s in (ko, ex): chk(not re.search(r'[0-9A-Za-z]', s), f'{where}：韓文裡不要有數字或英文字母（{s}）')
        chk(re.search(r'[.!?]$', ex) is not None, f'{where}：例句要有句尾標點')
        chk(all(x for x in (ko, zh, ex, exz)), f'{where}：欄位空白')
        for s in (zh, exz, note): chk(not (set(s) & SIMP), f'{where}：中文有簡體字 {set(s) & SIMP}')
        key = re.sub(r'[.!~ ,]', '', ko)
        chk(key not in seen, f'{where}：{ko} 重複（{seen.get(key)}）'); seen[key] = where
        PH.append([len(PH) + 1, cid, int(lv), ko, roman(ko), zh, ex, roman(ex), exz, tone, note])
HG = []
for ln, l in rows('hangul.txt'):
    g, j, r, nm, say, tip, ex, exz = l.split('|')
    HG.append([g, j, r, nm, say, tip, ex, roman(ex), exz])
SD = []
for ln, l in rows('sounds.txt'):
    t, d, w, p = l.split('|')
    SD.append([t, d, w, p, roman(w)])
# ---------- 日常對話（src/dialogs.txt） ----------
# 找出一句裡用到的片語：片語去掉句尾標點後整段出現、前後不接韓文字；問句片語（? 結尾）只算問句，其他片語不算問句
# （괜찮아요. 和 괜찮아요? 分開）；被比較長的片語包住的不算（늦어서 죄송해요 裡的 죄송해요）；一個字的片語（네、응）不算
PHM = []
for x in PH:
    core = re.sub(r'[.!?~…]+$', '', x[3]).strip()
    if len(re.findall(r'[가-힣]', core)) >= 2: PHM.append((x[0], core, x[3].rstrip().endswith('?')))
def ph_hits(line):
    hits = []
    for pid, core, q in PHM:
        i = line.find(core)
        while i >= 0:
            j = i + len(core)
            if (i == 0 or not re.match(r'[가-힣]', line[i-1])) and (j == len(line) or not re.match(r'[가-힣]', line[j])) and ((line[j:].lstrip()[:1] == '?') == q):
                hits.append((i, j, pid))
            i = line.find(core, i + 1)
    kept = []
    for h in sorted(hits, key=lambda h: h[0] - h[1]):
        if not any(k[0] <= h[0] and h[1] <= k[1] for k in kept): kept.append(h)
    return sorted(kept)
cz = {c: z for _, c, z, _ in CATS}
DLG = []; cur = None; dcnt = collections.Counter()
for ln, l in enumerate(open(os.path.join(HERE, 'src', 'dialogs.txt'), encoding='utf-8').read().split('\n'), 1):
    l = l.rstrip(); where = f'dialogs.txt 第 {ln} 行'
    m = re.match(r'^# ([a-z]+)\|(\d)\|([^|]+)\|([^|]+)\|([^|]+)$', l)
    if m:
        c = m.group(1)
        if c not in cz: err.append(f'{where}：沒有 {c} 這個情境'); cur = None; continue
        dcnt[c] += 1; rs = [r.strip().partition('/') for r in (m.group(4), m.group(5))]
        cur = dict(id=f'{c}-{dcnt[c]}', c=c, lv=int(m.group(2)), t=m.group(3).strip(), r=[a.strip() for a, _, _ in rs], k=[b.strip() for _, _, b in rs], l=[])
        chk(1 <= cur['lv'] <= 5 and all(cur['r']), f'{where}：級別或角色名字不對')
        DLG.append(cur); continue
    if not l.strip() or l.startswith('#'): continue
    f = l.split('|')
    if cur is None or len(f) != 3 or f[0] not in ('A', 'B'): err.append(f'{where}：格式要「A 或 B|韓文|中文」，而且要在對話標題下面'); continue
    kt, zt = f[1].strip(), f[2].strip()
    chk(re.search(r'[가-힣]', kt) and not re.search(r'[0-9A-Za-z]', kt), f'{where}：韓文只用韓文字（數字寫成韓文）：{kt}')
    chk(re.search(r'[.!?]$', kt) is not None, f'{where}：韓文要有句尾標點')
    chk(zt and not (set(zt) & SIMP), f'{where}：中文空白或有簡體字')
    cur['l'].append([0 if f[0] == 'A' else 1, kt, roman(kt), zt])
for d in DLG:
    chk(6 <= len(d['l']) <= 10, f"對話 {d['id']}：要 6–10 句（現在 {len(d['l'])} 句）")
    chk(all(d['l'][i][0] != d['l'][i+1][0] for i in range(len(d['l']) - 1)), f"對話 {d['id']}：同一個人連續說話")
    seen_ph = []
    for x in d['l']:
        for _, _, pid in ph_hits(x[1]):
            if pid not in seen_ph: seen_ph.append(pid)
    d['ph'] = seen_ph
    chk(len(seen_ph) >= 3, f"對話 {d['id']}：至少要用到 3 個 App 裡的片語（現在 {len(seen_ph)} 個）")
chk(all(dcnt[c] == 2 for _, c, _, _ in CATS), f'每種情境 2 段對話：{dict(dcnt)}')
if err:
    print('\n'.join(err)); sys.exit(1)
cnt = collections.Counter((x[1]) for x in PH); lvc = collections.Counter(x[2] for x in PH); tc = collections.Counter(x[9] for x in PH)
cloze = sum(1 for x in PH if re.sub(r'[.!?~]+$', '', x[3]) in x[6])
print('片語', len(PH), '情境', dict(cnt)); print('級別', dict(sorted(lvc.items())), '語氣', dict(tc)); print('例句裡找得到片語（可以出填空題）', cloze)
print('字母', collections.Counter(h[0] for h in HG), '音變', len(SD))
print('對話', len(DLG), '段、', sum(len(d['l']) for d in DLG), '句；每段用到的片語', [len(d['ph']) for d in DLG])
J = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))
out = ['/* 日常韓語片語 500：資料（自動產生，請勿手改；來源 tools/src/*.txt，產生程式 tools/build.py） */',
       'window.LEVELS=' + J(LEVELS) + ';', 'window.CATS=' + J([dict(id=c, zh=z, icon=i) for _, c, z, i in CATS]) + ';',
       'window.TONES=' + J(TONES) + ';',
       '/* [id, 情境, 級別, 韓文, 羅馬拼音, 中文, 例句, 例句拼音, 例句中文, 語氣 F正式／P禮貌／C半語／N通用, 小提醒] */',
       'window.PH=' + J(PH) + ';',
       '/* 字母頁：[組, 字母, 拼音, 名稱, 朗讀用的字, 唸法提示, 例字, 例字拼音, 例字中文] */',
       'window.HANGUL=' + J(HG) + ';',
       '/* 音變：[規則, 說明, 寫法, 實際唸法, 拼音] */',
       'window.SOUNDS=' + J(SD) + ';',
       '/* 日常對話：{id 編號（情境-順序）, c 情境, lv 級別, t 標題, r 角色名字（中文）, k 角色的韓文名字（評分時不算分）, l 台詞 [[0＝A／1＝B, 韓文, 羅馬拼音, 中文]], ph 用到的片語編號} */',
       'window.DIALOGS=' + J(DLG) + ';']
open(os.path.join(ROOT, 'data.js'), 'w', encoding='utf-8').write('\n'.join(out) + '\n')
os.makedirs(os.path.join(ROOT, 'data'), exist_ok=True)
with open(os.path.join(ROOT, 'data', 'phrases.csv'), 'w', encoding='utf-8-sig', newline='') as fo:
    w = csv.writer(fo, lineterminator='\n'); w.writerow(['編號','情境','級別','語氣','韓文','羅馬拼音','中文','例句','例句拼音','例句中文','小提醒'])
    for x in PH: w.writerow([x[0], cz[x[1]], LEVELS[x[2]-1]['zh'], TONES[x[9]]['zh'], x[3], x[4], x[5], x[6], x[7], x[8], x[10]])
with open(os.path.join(ROOT, 'data', 'dialogs.csv'), 'w', encoding='utf-8-sig', newline='') as fo:
    w = csv.writer(fo, lineterminator='\n'); w.writerow(['對話編號','情境','級別','標題','句','說話的人','韓文','羅馬拼音','中文'])
    for d in DLG:
        for i, (who, kt, rt, zt) in enumerate(d['l'], 1): w.writerow([d['id'], cz[d['c']], LEVELS[d['lv']-1]['zh'], d['t'], i, d['r'][who], kt, rt, zt])
fd = os.path.join(ROOT, 'tests', 'fixtures', 'dialogs_v1.json')
if '--fixture-dlg' in sys.argv:
    json.dump({d['id']: d['t'] for d in DLG}, open(fd, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    print('已寫入 V1.1.0 對話編號檔', fd)
fx = os.path.join(ROOT, 'tests', 'fixtures', 'ids_v1.json')
if '--fixture' in sys.argv:
    os.makedirs(os.path.dirname(fx), exist_ok=True)
    json.dump({str(x[0]): x[3] for x in PH}, open(fx, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    print('已寫入 V1.0.0 編號檔', fx)

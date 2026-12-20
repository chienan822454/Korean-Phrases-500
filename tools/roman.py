# -*- coding: utf-8 -*-
"""韓文羅馬拼音（依發音的「國語羅馬字表記法」RR）：
   以「詞」（空白分開的一段）為單位，詞裡面套用發音規則：連音、ㅎ 脫落、送氣化、鼻音化、流音化、顎化、收尾音 7 個代表音。
   不標硬音化（학교＝hakgyo）。ㄴ 添加等少數例外用 OVERRIDE 指定整個詞的拼法。
   詞後面的 요（그럼요、정말요）照標準發音連音：그럼요＝geureomyo（國立國語院：[그러묘]，口語也常聽到 [그럼뇨]）。
   몇、못 和下一個詞連著唸（標準發音法第 15、18 項）：몇 년＝myeon nyeon、못 먹어요＝mon meogeoyo、몇 월＝myeodwol。"""
import re
CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'
JUNG = ['ㅏ','ㅐ','ㅑ','ㅒ','ㅓ','ㅔ','ㅕ','ㅖ','ㅗ','ㅘ','ㅙ','ㅚ','ㅛ','ㅜ','ㅝ','ㅞ','ㅟ','ㅠ','ㅡ','ㅢ','ㅣ']
JONG = ['','ㄱ','ㄲ','ㄳ','ㄴ','ㄵ','ㄶ','ㄷ','ㄹ','ㄺ','ㄻ','ㄼ','ㄽ','ㄾ','ㄿ','ㅀ','ㅁ','ㅂ','ㅄ','ㅅ','ㅆ','ㅇ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ']
R_CHO = {'ㄱ':'g','ㄲ':'kk','ㄴ':'n','ㄷ':'d','ㄸ':'tt','ㄹ':'r','ㅁ':'m','ㅂ':'b','ㅃ':'pp','ㅅ':'s','ㅆ':'ss','ㅇ':'','ㅈ':'j','ㅉ':'jj','ㅊ':'ch','ㅋ':'k','ㅌ':'t','ㅍ':'p','ㅎ':'h'}
R_JUNG = dict(zip(JUNG, ['a','ae','ya','yae','eo','e','yeo','ye','o','wa','wae','oe','yo','u','wo','we','wi','yu','eu','ui','i']))
# 收尾音的代表音
NEUT = {'':'','ㄱ':'ㄱ','ㄲ':'ㄱ','ㅋ':'ㄱ','ㄳ':'ㄱ','ㄺ':'ㄱ','ㄴ':'ㄴ','ㄵ':'ㄴ','ㄶ':'ㄴ','ㄷ':'ㄷ','ㅅ':'ㄷ','ㅆ':'ㄷ','ㅈ':'ㄷ','ㅊ':'ㄷ','ㅌ':'ㄷ','ㅎ':'ㄷ',
        'ㄹ':'ㄹ','ㄼ':'ㄹ','ㄽ':'ㄹ','ㄾ':'ㄹ','ㅀ':'ㄹ','ㄻ':'ㅁ','ㅁ':'ㅁ','ㅂ':'ㅂ','ㅍ':'ㅂ','ㅄ':'ㅂ','ㄿ':'ㅂ','ㅇ':'ㅇ'}
R_JONG = {'':'','ㄱ':'k','ㄴ':'n','ㄷ':'t','ㄹ':'l','ㅁ':'m','ㅂ':'p','ㅇ':'ng'}
# 雙收尾音＋母音：前一個留下、後一個移到下一個字（ㄶ、ㅀ 的 ㅎ 不發音）
SPLIT = {'ㄳ':('ㄱ','ㅅ'),'ㄵ':('ㄴ','ㅈ'),'ㄶ':('','ㄴ'),'ㄺ':('ㄹ','ㄱ'),'ㄻ':('ㄹ','ㅁ'),'ㄼ':('ㄹ','ㅂ'),'ㄽ':('ㄹ','ㅅ'),'ㄾ':('ㄹ','ㅌ'),'ㄿ':('ㄹ','ㅍ'),'ㅀ':('','ㄹ'),'ㅄ':('ㅂ','ㅅ')}
NASAL = {'ㄱ':'ㅇ','ㄷ':'ㄴ','ㅂ':'ㅁ'}
# 依實際發音、規則算不出來的詞（ㄴ 添加、切音等）
OVERRIDE = {
  '맛없어요':'madeopseoyo','맛없다':'madeopda',
  '지하철역이':'jihacheollyeogi','지하철역':'jihacheollyeok','명동역':'myeongdongnyeok','강남역에':'gangnamnyeoge','강남역':'gangnamnyeok','서울역':'seoullyeok',
}
def dec(ch):
    s = ord(ch) - 0xAC00
    return [CHO[s // 588], JUNG[(s % 588) // 28], JONG[s % 28]]
def is_h(ch): return '\uac00' <= ch <= '\ud7a3'
def word_roman(w):
    if w in OVERRIDE: return OVERRIDE[w]
    sy = [dec(c) for c in w]
    for i in range(len(sy) - 1):
        F, I, V = sy[i][2], sy[i+1][0], sy[i+1][1]
        if not F: continue
        if I == 'ㅇ':                                   # 連音
            if F == 'ㅇ': continue
            if F == 'ㅎ': sy[i][2] = ''; continue
            if F in SPLIT: sy[i][2], sy[i+1][0] = SPLIT[F]; continue
            mv = F
            if V == 'ㅣ' and F == 'ㄷ': mv = 'ㅈ'           # 顎化：굳이→구지
            if V == 'ㅣ' and F == 'ㅌ': mv = 'ㅊ'           # 같이→가치
            sy[i][2], sy[i+1][0] = '', mv; continue
        if I == 'ㅎ':                                   # 送氣化：축하→추카、못해→모태
            if F in ('ㄱ','ㄲ','ㅋ'): sy[i][2], sy[i+1][0] = '', 'ㅋ'; continue
            if F in ('ㅂ','ㅍ'): sy[i][2], sy[i+1][0] = '', 'ㅍ'; continue
            if F == 'ㅈ': sy[i][2], sy[i+1][0] = '', 'ㅊ'; continue
            if F in ('ㄷ','ㅅ','ㅆ','ㅊ','ㅌ'): sy[i][2], sy[i+1][0] = '', ('ㅊ' if F == 'ㄷ' and V == 'ㅣ' else 'ㅌ'); continue
            if F == 'ㄺ': sy[i][2], sy[i+1][0] = 'ㄹ', 'ㅋ'; continue
            if F == 'ㄼ': sy[i][2], sy[i+1][0] = 'ㄹ', 'ㅍ'; continue
            if F == 'ㄵ': sy[i][2], sy[i+1][0] = 'ㄴ', 'ㅊ'; continue
            sy[i][2] = NEUT[F]; continue                   # ㄴ ㄹ ㅁ ㅇ＋ㅎ：保留 h
        if F in ('ㅎ','ㄶ','ㅀ'):                        # ㅎ 收尾：좋고→조코、좋습니다→조씀니다、좋네요→존네요
            rest = {'ㅎ':'','ㄶ':'ㄴ','ㅀ':'ㄹ'}[F]
            if I in ('ㄱ','ㄷ','ㅈ'): sy[i][2], sy[i+1][0] = rest, {'ㄱ':'ㅋ','ㄷ':'ㅌ','ㅈ':'ㅊ'}[I]; continue
            if I == 'ㅅ': sy[i][2], sy[i+1][0] = rest, 'ㅆ'; continue
            if I == 'ㄴ':
                if F == 'ㅀ': sy[i][2], sy[i+1][0] = 'ㄹ', 'ㄹ'
                else: sy[i][2] = 'ㄴ'
                continue
            sy[i][2] = rest or 'ㄷ'
        N = NEUT[sy[i][2]]
        if sy[i][2] == 'ㄺ' and I == 'ㄱ': N = 'ㄹ'        # 읽고→일꼬
        if I in ('ㄴ','ㅁ'):
            if N == 'ㄹ' and I == 'ㄴ': sy[i+1][0] = 'ㄹ'   # 설날→설랄
            else: N = NASAL.get(N, N)                      # 합니다→함니다、먹는→멍는、있는→인는
        elif I == 'ㄹ':
            if N == 'ㄴ': N = 'ㄹ'                          # 신라→실라
            elif N in ('ㅁ','ㅇ'): sy[i+1][0] = 'ㄴ'        # 종로→종노
            elif N in ('ㄱ','ㄷ','ㅂ'): sy[i+1][0] = 'ㄴ'; N = NASAL[N]   # 독립→동닙
        sy[i][2] = N
    out = ''
    for k, (c, v, f) in enumerate(sy):
        f = NEUT[f]
        r = R_CHO[c]
        if c == 'ㄹ' and k > 0 and sy[k-1][2] and NEUT[sy[k-1][2]] == 'ㄹ': r = 'l'
        out += r + R_JUNG[v] + R_JONG[f]
    return re.sub(r'([ktp])\1\1', r'\1\1', out)   # 색깔＝saekkal（不寫成 saekkkal）
# 몇、못 後面接這些母音開頭的詞：收尾音唸成 ㄷ 連到下一個字（ㅣ、ㅑ、ㅕ、ㅛ、ㅠ 開頭的不算，那是 ㄴ 添加）
LINK_V = set('ㅏㅐㅓㅔㅗㅘㅙㅚㅜㅝㅞㅟㅡㅢ')
def roman(text):
    """整句：每個詞分開拼，標點、空白照原樣保留，全部小寫。
       몇、못 和後面的詞連著唸：後面是 ㄴ／ㅁ 開頭 → 鼻音化（몇 년＝myeon nyeon）；後面是母音開頭 → 連音（몇 월＝myeodwol）。"""
    parts = re.split(r'([\uac00-\ud7a3]+)', text)     # 單數位置是韓文詞
    out = [word_roman(x) if k % 2 else x for k, x in enumerate(parts)]
    for k in range(1, len(parts) - 2, 2):
        if parts[k] in ('몇', '못') and parts[k + 1] == ' ':
            c, v, _ = dec(parts[k + 2][0]); base = {'몇': 'myeo', '못': 'mo'}[parts[k]]
            if c in ('ㄴ', 'ㅁ'): out[k] = base + 'n'
            elif c == 'ㅇ' and v in LINK_V: out[k], out[k + 1] = base + 'd', ''
    return ''.join(out)
def syll_roman(ch):
    """單一個字（字母頁）：不套連音規則。"""
    c, v, f = dec(ch)
    return R_CHO[c] + R_JUNG[v] + R_JONG[NEUT[f]]

if __name__ == '__main__':
    T = {'안녕하세요':'annyeonghaseyo','감사합니다':'gamsahamnida','고맙습니다':'gomapseumnida','괜찮아요':'gwaenchanayo','좋아요':'joayo','좋네요':'jonneyo',
         '맛있어요':'masisseoyo','맛있게':'masitge','맛없어요':'madeopseoyo','없어요':'eopseoyo','읽어요':'ilgeoyo','앉으세요':'anjeuseyo','많이':'mani','싫어요':'sireoyo',
         '같이':'gachi','굳이':'guji','축하해요':'chukahaeyo','못해요':'motaeyo','그렇군요':'geureokunyo','그렇죠':'geureochyo','어떻게':'eotteoke','어떡해요':'eotteokaeyo',
         '좋습니다':'josseumnida','먹는':'meongneun','있는':'inneun','입맛에':'immase','끝내줘요':'kkeunnaejwoyo','설날':'seollal','신라':'silla','종로':'jongno','독립':'dongnip',
         '한국어':'hangugeo','학교':'hakgyo','오랜만이에요':'oraenmanieyo','처음':'cheoeum','뵙겠습니다':'boepgetseumnida','화장실이':'hwajangsiri','잃어버렸어요':'ireobeoryeosseoyo',
         '놓쳤어요':'notchyeosseoyo','짧아요':'jjalbayo','콜라':'kolla','플러스':'peulleoseu','전화':'jeonhwa','의사':'uisa','값이':'gapsi','있습니다':'itseumnida','늦지':'neutji','읽고':'ilgo','색깔':'saekkal',}
    S = {'그럼요.':'geureomyo.','정말요?':'jeongmaryo?','준호 씨는요?':'junho ssineunyo?','별말씀을요.':'byeolmalsseumeuryo.','서울역':'seoullyeok',
         '몇 년생이에요?':'myeon nyeonsaengieyo?','몇 월 며칠이에요?':'myeodwol myeochirieyo?','몇 시예요?':'myeot siyeyo?','몇 명이에요?':'myeon myeongieyo?',
         '매운 거 잘 못 먹어요.':'maeun geo jal mon meogeoyo.','못 알아들었어요.':'modaradeureosseoyo.','못 와요?':'modwayo?','못 읽어요.':'mot ilgeoyo.','잘 못해요.':'jal motaeyo.'}
    bad = [(k, word_roman(k), v) for k, v in T.items() if word_roman(k) != v] + [(k, roman(k), v) for k, v in S.items() if roman(k) != v]
    print('romanizer self-test:', 'all ok' if not bad else bad)

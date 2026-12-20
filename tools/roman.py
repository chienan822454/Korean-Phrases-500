# -*- coding: utf-8 -*-
"""韓文羅馬拼音（依發音的「國語羅馬字表記法」RR）：
   以「詞」（空白分開的一段）為單位，詞裡面套用發音規則：連音、ㅎ 脫落、送氣化、鼻音化、流音化、顎化、收尾音 7 個代表音。
   不標硬音化（학교＝hakgyo）。ㄴ 添加等少數例外用 OVERRIDE 指定整個詞的拼法。"""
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
  '정말요':'jeongmallyo','그럼요':'geureomnyo','요즘요':'yojeumnyo','씨는요':'ssineunnyo','별말씀을요':'byeolmalsseumeullyo',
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
def roman(text):
    """整句：每個詞分開拼，標點、空白照原樣保留，全部小寫。"""
    return re.sub(r'[\uac00-\ud7a3]+', lambda m: word_roman(m.group(0)), text)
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
    bad = [(k, word_roman(k), v) for k, v in T.items() if word_roman(k) != v]
    print('romanizer self-test:', 'all ok' if not bad else bad)

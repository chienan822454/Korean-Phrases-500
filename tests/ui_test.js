// 介面測試（Playwright／Chromium）：node tests/ui_test.js 網站網址
// 手機尺寸、今日、學習卡片、片語清單、測驗、🎤 口說練習與韓文評分、🔤 字母頁、🎭 日常對話、聽力播放、設定、備份、離線、iPhone 提示、沒有韓文語音的提醒、
// 和同一個網站上的英文版互不影響（學習紀錄名稱不同）
const { chromium } = require('playwright');
const URL0 = process.argv[2] || 'http://localhost:8080/';
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('✗ ' + m) } else console.log('✓ ' + m) };
const EN_KEY = 'phrases500v1', EN_REC = '{"v":1,"s":{"1":{"st":3,"due":"2099-01-01","n":3,"ok":3,"ng":0}},"fav":[],"days":{},"quiz":[],"set":{}}';
(async () => {
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'zh-TW' });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()) });
  // 測試用的朗讀（很快念完，記下念了什麼、用什麼語言）和語音辨識（回傳 window.__say 的內容）
  await p.addInitScript(() => {
    Object.defineProperty(window, 'speechSynthesis', { value: { speak(u) { (window.__spoken = window.__spoken || []).push(u.text); (window.__langs = window.__langs || []).push(u.lang); setTimeout(() => u.onend && u.onend(), 5) }, cancel() {}, getVoices: () => [{ name: 'Test KR', lang: 'ko-KR' }, { name: 'Test TW', lang: 'zh-TW' }], onvoiceschanged: null }, configurable: true });
    window.SpeechSynthesisUtterance = function (t) { this.text = t };
    // 新版 Chromium 也有不加前綴的 SpeechRecognition，兩個都換成測試用的
    window.__srLang = [];
    window.SpeechRecognition = window.webkitSpeechRecognition = class {
      start() {
        window.__srLang.push(this.lang);
        const say = window.__say || '', err = window.__sayErr;
        setTimeout(() => { if (err) this.onerror && this.onerror({ error: err }); else this.onresult && this.onresult({ results: [[{ transcript: say }]] }); this.onend && this.onend() }, window.__sayDelay || 20);
      }
      abort() {} stop() {}
    };
  });
  await p.goto(URL0);
  // 同一個網站上英文版的學習紀錄：韓文版不能改到
  await p.evaluate(([k, v]) => localStorage.setItem(k, v), [EN_KEY, EN_REC]);
  await p.reload();
  ok(await p.locator('#lvPick .chip').count() === 5, '今日頁：五個級別');
  const NP = await p.evaluate(() => window.PH.length), C2 = await p.evaluate(() => window.PH.filter(r => r[2] <= 2).length);
  const tdy = await p.locator('#pg-today').innerText();
  ok(tdy.includes(`下一個目標：學完 ${C2} 個（入門＋基礎）`) && tdy.includes(`0 / ${NP}`), `今日頁：目標依字庫計算（${C2} 個）、進度 0 / ${NP}`);
  ok(tdy.includes('第一次學韓文') && !tdy.includes('沒有韓文語音'), '今日頁：第一次用會介紹字母；有韓文語音時不顯示提醒');
  await p.click('#goHangul');
  ok(await p.locator('#pg-hangul').isVisible() && await p.locator('.tabs button[data-pg="hangul"].on').count() === 1, '今日頁「先認識字母」→ 字母頁');
  await p.click('.tabs button[data-pg="today"]');
  await p.click('#lvPick .chip[data-lv="3"]');
  ok(await p.locator('#lvPick .chip.on').getAttribute('data-lv') === '3', '可以切換級別');
  await p.click('#lvPick .chip[data-lv="1"]');
  // 學習卡片：韓文＋羅馬拼音＋語氣標籤；新片語自動念韓文
  await p.evaluate(() => { window.__spoken = []; window.__langs = [] });
  await p.click('#goStudy');
  ok(await p.locator('#study').isVisible(), '開始今天的學習');
  const c0 = await p.evaluate(() => ({ ko: document.querySelector('#fc .ko').textContent, rom: !!document.querySelector('#fc .rom'), tone: !!document.querySelector('#fc .tone'), spoken: window.__spoken.slice(), langs: window.__langs.slice() }));
  ok(c0.rom && c0.tone && c0.spoken.includes(c0.ko) && c0.langs.every(l => l === 'ko-KR'), `學習卡片：韓文、羅馬拼音、語氣標籤；新片語用韓文念出來（${c0.ko}）`);
  await p.click('#stFlip');
  ok((await p.locator('#fc').innerText()).length > 20 && await p.locator('#fc .ex').count() === 1, '看答案：中文、例句（韓文、拼音、中文）');
  await p.click('#stNo');
  for (let i = 1; i < 10; i++) { await p.click('#stFlip'); await p.click(i % 3 ? '#stOk' : '#stNo'); }
  let guard = 0; while (await p.locator('#stFlip').count() && guard++ < 20) { await p.click('#stFlip'); await p.click('#stOk'); }
  ok((await p.locator('#study').innerText()).includes('完成'), '學完一輪');
  ok(await p.locator('#nxSpeak').count() === 1 && await p.locator('#nxWeak').count() === 1 && await p.locator('#nxListen').count() === 1, '做完會建議下一步（常忘的片語、口說練習、聽力播放）');
  await p.click('#stEnd');
  const st = await p.evaluate(() => JSON.parse(localStorage.getItem('kophrases500v1')));
  ok(Object.keys(st.s).length === 10, `學習紀錄 10 個（${Object.keys(st.s).length}）`);
  ok(await p.evaluate(ids => ids.every(id => window.PH[id - 1][2] === 1), Object.keys(st.s).map(Number)), '新片語來自選定的入門級');
  // 片語頁
  await p.click('.tabs button[data-pg="list"]');
  ok((await p.locator('#fcount').innerText()).includes(String(NP)), `片語頁共 ${NP} 個`);
  ok(await p.locator('#fc_ option').count() === 11, '情境選單：全部＋十種情境');
  await p.selectOption('#fc_', 'food');
  ok((await p.locator('#fcount').innerText()).includes('50'), '吃飯與點餐 50 個');
  await p.selectOption('#fc_', '');
  await p.click('#flv .chip[data-lv="5"]');
  const n5 = await p.evaluate(() => window.PH.filter(r => r[2] === 5).length);
  ok((await p.locator('#fcount').innerText()).includes(String(n5)), '篩選熟練級');
  await p.fill('#fq', '물 좀 주세요');
  ok(await p.locator('#phRows .ph').count() === 0, '熟練級找不到入門級的 물 좀 주세요');
  await p.fill('#fq', '감사합니다');
  await p.click('#flv .chip[data-lv="0"]');
  const kHit = await p.locator('#phRows .ph strong').allInnerTexts();
  ok(kHit.includes('감사합니다.'), '全部級別搜尋韓文找得到 감사합니다');
  await p.fill('#fq', 'gamsa hamnida');
  ok((await p.locator('#phRows .ph strong').allInnerTexts()).includes('감사합니다.'), '搜尋羅馬拼音（不分空格）也找得到');
  await p.fill('#fq', '謝謝');
  ok(await p.locator('#phRows .ph').count() >= 3, '搜尋中文找得到');
  await p.fill('#fq', '');
  await p.selectOption('#ftn', 'C');
  const nC = await p.evaluate(() => window.PH.filter(r => r[9] === 'C').length);
  ok((await p.locator('#fcount').innerText()).includes(String(nC)) && (await p.locator('#phRows .tone').allInnerTexts()).every(t => t === '半語'), `語氣篩選：半語 ${nC} 個`);
  await p.selectOption('#ftn', '');
  await p.locator('#phRows .ph').first().locator('button[data-a="fav"]').click();
  await p.selectOption('#fst', 'fav');
  ok(await p.locator('#phRows .ph').count() === 1, '收藏篩選');
  await p.selectOption('#fst', '');
  ok(await p.locator('#phRows > button[data-a="more"]').count() === 1, '顯示更多按鈕');
  await p.click('#phRows > button[data-a="more"]');
  ok(await p.locator('#phRows .ph').count() === 80, '顯示更多後 80 個');
  await p.uncheck('#from');
  ok(await p.locator('#phRows .rom').count() === 0 && await p.evaluate(() => store.set.rom === false), '可以隱藏羅馬拼音');
  await p.check('#from');
  ok(await p.locator('#phRows .rom').count() >= 80, '再打開羅馬拼音');
  // 測驗
  await p.click('.tabs button[data-pg="quiz"]');
  await p.click('#qGo');
  const qtypes = new Set();
  for (let i = 0; i < 10; i++) { qtypes.add(await p.evaluate(() => Q.items[Q.i].t)); await p.locator('#qOpts .opt').first().click(); await p.click('#qN'); }
  ok((await p.locator('#study').innerText()).includes('測驗結果'), `測驗 10 題完成（題型：${[...qtypes].join('、')}）`);
  await p.click('#qEnd');
  const cz = await p.evaluate(() => P.filter(x => clozeOf(x)).length);
  ok(cz >= 480, `例句填空：${cz} 個片語可以出填空題`);
  ok(await p.evaluate(() => { for (let k = 0; k < 3; k++) if (!P.every(x => { const o = opts(x); return o.length === 4 && o.includes(x) && o.every((a, i) => o.every((b, j) => i === j || !clash(a, b))) })) return false; return true }), '測驗選項：每題 4 個，韓文、中文意思都不重複（例如 진짜요? 和 정말요? 不會同時出現）');
  // 🎤 口說練習（看中文說韓文）
  await p.click('.tabs button[data-pg="today"]');
  await p.click('#goSpeak');
  ok((await p.locator('#study').innerText()).includes('看中文說韓文') && await p.locator('#fc .ko').count() === 0, '口說練習：先看中文（不顯示韓文）');
  const tgt = await p.evaluate(() => BYID[S.q[0]]);
  await p.click('#fc [data-a="hint"]');
  const h1 = await p.locator('.hintline').innerText();
  ok(/[ㄱ-ㅎ]/.test(h1) || [...tgt.p].filter(c => c >= '가' && c <= '힣').length <= 1, `💡 第一次提示：子音提示（${h1}）`);
  await p.click('#fc [data-a="hint"]');
  ok((await p.locator('.hintline').innerText()).includes(tgt.r), '💡 再提示：羅馬拼音');
  await p.evaluate(() => { window.__say = '바나나' });
  await p.click('#fc [data-a="sayko"]');
  await p.waitForFunction(() => document.querySelector('#say') && document.querySelector('#say').textContent.includes('聽到'));
  ok(await p.locator('#stOk').count() === 0 && (await p.locator('#say').innerText()).includes('再說一次'), '口說練習：沒說對先不給答案，可以看提示再說一次');
  ok(await p.evaluate(() => window.__srLang.every(l => l === 'ko-KR')), '語音辨識用韓文（ko-KR）');
  let spoke = 0, perfect = 0, quiet = false;
  for (let k = 0; k < 40 && await p.locator('#stEnd').count() === 0; k++) {
    if (k === 3 && await p.locator('#fc [data-a="quiet"]').count()) {
      // 🤫 現在不方便說話：這次改成看韓文想中文
      await p.click('#fc [data-a="quiet"]');
      quiet = await p.locator('#fc .ko').count() === 1 && await p.locator('#fc [data-a="sayko"]').count() === 0;
    }
    if (await p.locator('#fc [data-a="sayko"]').count()) {
      // 辨識結果常沒有空格和標點：一樣算對
      await p.evaluate(() => { window.__say = BYID[S.q[0]].p.replace(/[\s.,!?]/g, '') });
      await p.click('#fc [data-a="sayko"]');
      await p.waitForSelector('#stOk');
      spoke++; if ((await p.locator('#fc').innerText()).includes('100 分')) perfect++;
    } else if (await p.locator('#stFlip').count()) await p.click('#stFlip');
    await p.click('#stOk');
  }
  ok(spoke >= 3 && perfect === spoke, `口說練習：說對就 100 分（空格、標點不算）（${perfect}/${spoke}）`);
  ok(quiet, '口說練習：🤫 不方便說話時改看韓文');
  // 韓文評分：空格、數字（3시＝세 시、5분＝오 분、10000원＝만 원）、돼요／되요、예요／에요、화이팅／파이팅 都算對；人名不算分；說錯的字扣分
  const sc = await p.evaluate(() => [
    scoreSpeech('지금 몇 시예요?', ['지금 몇시에요']).score,
    scoreSpeech('세 시요? 좋아요, 그때 봐요.', ['3시요 좋아요 그때 봐요']).score,
    scoreSpeech('거의 다 왔어요. 오 분만 기다려 주세요.', ['거의 다 왔어요 5분만 기다려 주세요']).score,
    scoreSpeech('네, 다 해서 만 원이에요.', ['네 다 해서 10,000원이에요']).score,
    scoreSpeech('카드 돼요?', ['카드 되요']).score,
    scoreSpeech('민지 씨, 잘 지냈어요?', ['민주 씨 잘 지냈어요']).score,
    scoreSpeech('이 음료수 원 플러스 원이에요?', ['이 음료수 1+1이에요']).score >= 80 ? 100 : 0,
    scoreSpeech('내일 발표 파이팅!', ['내일 발표 화이팅']).score,
    scoreSpeech('감사합니다.', ['고맙습니다']).score,
    scoreSpeech('감사합니다.', ['감사']).score,
    scoreSpeech('감사합니다.', []).score]);
  ok(sc.slice(0, 8).every(x => x === 100) && sc[8] < 80 && sc[9] < 80 && sc[10] === 0, `韓文評分公平：常見辨識差異算對、說錯或沒說完扣分（${sc.join('/')}）`);
  const hl = await p.evaluate(() => scoreSpeech('민지 씨, 잘 지냈어요?', ['잘 지냈어요']).html);
  ok(hl.includes('class="skip"') && hl.includes('class="hit"') && hl.includes('class="miss"'), '評分畫面：綠色＝聽到、紅色＝沒聽到、灰色＝人名不算分');
  await p.click('#stEnd');
  // 🔤 字母頁
  await p.click('.tabs button[data-pg="hangul"]');
  ok(await p.locator('#pg-hangul .hg').count() === 47, '字母頁：母音 21、子音 19、收尾音 7 個音（47 格）');
  await p.evaluate(() => { window.__spoken = [] });
  await p.locator('#pg-hangul .hg', { hasText: 'ㅏ' }).first().click();
  await p.waitForFunction(() => window.__spoken.includes('아이'), null, { timeout: 5000 }).catch(() => {});
  ok(await p.evaluate(() => window.__spoken.includes('아') && window.__spoken.includes('아이')) && (await p.locator('.hgsel').innerText()).includes('小孩'), '點字母：念出 아 和例字 아이（小孩）');
  ok(await p.locator('#hbOut').innerText() === '한' && await p.locator('#hbRom').innerText() === 'han', '🧩 拼字：ㅎ＋ㅏ＋ㄴ＝한（han）');
  await p.selectOption('#hbC', '0'); await p.selectOption('#hbV', '18'); await p.selectOption('#hbF', '8');
  ok(await p.locator('#hbOut').innerText() === '글' && await p.locator('#hbRom').innerText() === 'geul', '🧩 拼字：ㄱ＋ㅡ＋ㄹ＝글（geul）');
  await p.selectOption('#hbC', '11'); await p.selectOption('#hbV', '8'); await p.selectOption('#hbF', '0');
  ok(await p.locator('#hbOut').innerText() === '오' && await p.locator('#hbRom').innerText() === 'o', '🧩 拼字：ㅇ＋ㅗ＝오（ㅇ 在字首不發音）');
  ok(await p.locator('#pg-hangul .snd').count() >= 10 && await p.locator('#pg-hangul .snd .ib').count() === await p.locator('#pg-hangul .snd').count(), '常見的音變：每個例子都可以聽');
  ok(await p.locator('#pg-hangul .tn .tone').count() === 4, '說話的禮貌程度：正式、禮貌、半語、通用');
  await p.click('#hqGo');
  const hqt = new Set();
  for (let i = 0; i < 10; i++) { hqt.add(await p.evaluate(() => HQ.items[HQ.i].t)); await p.locator('#hqOpts .opt').first().click(); await p.click('#hqN'); }
  ok((await p.locator('#study').innerText()).includes('字母小測驗：') && await p.evaluate(() => store.hq.length === 1 && store.hq[0].n === 10), `字母小測驗 10 題完成、有記錄（題型：${[...hqt].join('、')}）`);
  ok(await p.evaluate(() => { for (let k = 0; k < 30; k++) { const it = hqItems(); if (it.length !== 10 || it.some(q => !q.opts.includes(q.a) || new Set(q.opts).size !== q.opts.length)) return false } return true }), '字母小測驗：每題的答案都在選項裡、選項不重複');
  await p.click('#hqEnd');
  // 🎭 日常對話：聽整段、角色練習（看韓文念／看提示說）、說錯不會跳、名字不算分、成績、下一段
  await p.click('.tabs button[data-pg="dlg"]');
  const ND = await p.evaluate(() => window.DIALOGS.length);
  ok(ND === 20 && await p.locator('#pg-dlg .dl').count() === ND, `對話頁：${ND} 段對話`);
  await p.locator('#pg-dlg .dl[data-id="greet-1"]').click();
  ok(await p.locator('#study .bub').count() === 8 && await p.locator('#study .bub .rom').count() === 8 && await p.locator('#study .bub .zh').count() === 8 && await p.locator('#study .chip[data-ph]').count() >= 3, '對話：每句都有韓文、拼音、中文，下面列出用到的片語');
  await p.evaluate(() => { window.__spoken = []; window.__langs = [] });
  await p.click('#dListen');
  await p.waitForSelector('#dListen', { timeout: 15000 });
  ok(await p.evaluate(() => window.__spoken.length === 8 && window.__langs.every(l => l === 'ko-KR')), '對話：🎧 聽整段，用韓文念完 8 句');
  await p.selectOption('#dDiff', 'hint');
  await p.click('#dRole0');
  ok(/[ㄱ-ㅎ]/.test(await p.locator('.turn .prompt').innerText()), '角色練習：「看提示說」顯示子音提示');
  await p.click('#dStop');
  await p.selectOption('#dDiff', 'ko');
  await p.click('#dRole0');
  ok((await p.locator('.turn .prompt').innerText()).includes('안녕하세요'), '角色練習：輪到你時，要說的句子顯示在下方');
  let wrongStays = null;
  for (let k = 0; k < 20 && await p.locator('#dEnd').count() === 0; k++) {
    await p.waitForSelector('#dMic, #dEnd', { timeout: 15000 });
    if (await p.locator('#dEnd').count()) break;
    const i = await p.evaluate(() => D.i);
    if (wrongStays === null) {
      // 說錯：留在這一句（不自動跳），可以再說一次
      await p.evaluate(() => { window.__say = '바나나 사과' });
      await p.click('#dMic');
      await p.waitForFunction(() => document.querySelector('#dSay') && document.querySelector('#dSay').textContent.includes('分'));
      await p.waitForTimeout(1600);
      wrongStays = await p.evaluate(i0 => D.i === i0 && D.mode === 'role', i);
    }
    // 說對（名字被聽成別的字也不扣分）：1.2 秒後自動換下一句
    await p.evaluate(() => { window.__say = D.d.l[D.i][1].replace(/이팅/g, '이틴') });
    await p.click('#dMic');
    await p.waitForFunction(i0 => !D || D.i !== i0 || D.mode === 'done', i, { timeout: 8000 });
  }
  ok(wrongStays === true, '角色練習：說錯不會自動跳下一句');
  ok((await p.locator('#dEnd').innerText()).includes('平均 100 分'), '角色練習：每句都說對（名字不算分），平均 100 分');
  ok(await p.evaluate(() => store.dlg['greet-1'].best === 100 && store.dlg['greet-1'].n === 1), '對話成績有記錄');
  ok(await p.locator('#dNextDlg').count() === 1, '練好後可以直接「▶ 下一段」');
  await p.click('#dBack');
  ok((await p.locator('#pg-dlg .dl[data-id="greet-1"]').innerText()).includes('最佳 100 分'), '對話列表顯示最佳分數');
  await p.click('.tabs button[data-pg="today"]');
  ok((await p.locator('#pg-today').innerText()).includes(`已經練好 1 / ${ND}`) && await p.locator('#goDlg').count() === 1, '今日頁：對話練習進度和推薦的下一段');
  await p.click('#goDlg');
  ok(await p.evaluate(() => !!D && D.d.id !== 'greet-1' && D.d.lv === 1), '今日頁推薦的對話（目前級別、還沒練好的）可以直接開始');
  await p.click('#dX');
  // 🎧 聽力播放：韓文 → 中文 → 例句
  await p.click('.tabs button[data-pg="today"]');
  await p.evaluate(() => { window.__spoken = []; window.__langs = [] });
  await p.click('#goListen');
  await p.waitForFunction(() => window.__langs.includes('zh-TW') && window.__langs.filter(l => l === 'ko-KR').length >= 2, null, { timeout: 8000 }).catch(() => {});
  ok(await p.evaluate(() => window.__langs[0] === 'ko-KR' && window.__langs.includes('zh-TW')), '🎧 聽力播放：先念韓文、再念中文和例句');
  await p.click('#lsX');
  // 進度頁與設定
  await p.click('.tabs button[data-pg="stats"]');
  await p.evaluate(() => { window.__say = '안녕하세요' });
  await p.click('#sMic');
  await p.waitForFunction(() => document.querySelector('#sMicRes').textContent.includes('聽到'));
  ok((await p.locator('#sMicRes').innerText()).includes('可以用'), '設定：🎤 麥克風測試（說 안녕하세요）');
  ok((await p.locator('#pg-stats').innerText()).includes('Test KR'), '設定：顯示用哪個韓文語音');
  await p.selectOption('#sRom', '0');
  await p.click('.tabs button[data-pg="today"]'); await p.click('#goStudy');
  ok(await p.locator('#fc .rom').count() === 0, '設定：隱藏羅馬拼音後，學習卡片只顯示韓文字');
  await p.click('#stX');
  await p.click('.tabs button[data-pg="stats"]'); await p.selectOption('#sRom', '1');
  ok((await p.locator('#pg-stats').innerText()).includes('常忘的片語') && await p.locator('#wkSpeak').count() === 1, '進度頁：常忘的片語清單和練習按鈕');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#bExp')]);
  ok(/^kophrases500_backup_\d{4}-\d\d-\d\d\.json$/.test(dl.suggestedFilename()), '匯出備份檔名（和英文版的備份分開）');
  ok(await p.evaluate(() => store.lastBackup === today()) && (await p.locator('#bkLast').innerText()).includes('上次匯出'), '匯出後記下備份日期');
  await p.selectOption('#sTh', 'dark');
  ok(await p.evaluate(() => document.documentElement.classList.contains('dark')), '深色模式');
  // 重新開啟後紀錄還在
  await p.reload();
  ok(await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('kophrases500v1')).s).length) >= 10, '重新開啟後紀錄還在');
  // 離線
  await p.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller, null, { timeout: 15000 }).catch(() => {});
  await ctx.setOffline(true); await p.reload();
  ok(await p.locator('#lvPick .chip').count() === 5, '離線也能開啟');
  await p.click('.tabs button[data-pg="hangul"]');
  ok(await p.locator('#pg-hangul .hg').count() === 47, '離線也能看字母頁');
  await p.click('.tabs button[data-pg="dlg"]');
  ok(await p.locator('#pg-dlg .dl').count() === 20, '離線也能看對話頁');
  await ctx.setOffline(false);
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), '手機畫面沒有橫向捲動');
  ok(await p.evaluate(() => { const t = document.querySelector('.tabs'); return t.children.length === 6 && t.scrollWidth <= t.clientWidth + 1 && [...t.children].every(b => b.getBoundingClientRect().width >= 56) }), '底部 6 個頁籤都放得下（今日、片語、對話、字母、測驗、進度）');
  // 清除紀錄只清韓文版的，英文版的學習紀錄還在
  p.once('dialog', d => d.accept());
  await p.click('.tabs button[data-pg="stats"]'); await p.click('#bReset');
  ok(await p.evaluate(k => Object.keys(store.s).length === 0 && localStorage.getItem(k), EN_KEY) === EN_REC, '清除紀錄只清韓文版；同一個網站上英文版的學習紀錄不受影響');
  // 📱 iPhone：靜音模式提醒、語音辨識要打開聽寫
  const ctxI = await b.newContext({ viewport: { width: 390, height: 844 }, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' });
  const pi = await ctxI.newPage();
  await pi.addInitScript(() => { Object.defineProperty(window, 'speechSynthesis', { value: { speak(u) { setTimeout(() => u.onend && u.onend(), 5) }, cancel() {}, getVoices: () => [{ name: 'Yuna', lang: 'ko-KR' }] }, configurable: true }); window.SpeechSynthesisUtterance = function (t) { this.text = t } });
  await pi.goto(URL0);
  ok(await pi.evaluate(() => IOS && recErr('service-not-allowed').includes('啟用聽寫') && recErr('not-allowed').includes('網站設定') && recErr('language-not-supported').includes('韓文')), 'iPhone：語音辨識錯誤會說明要打開聽寫、允許麥克風、加入韓文鍵盤');
  await pi.click('#goListen');
  ok((await pi.locator('#study').innerText()).includes('靜音'), 'iPhone：聽力播放提醒關掉靜音模式');
  await ctxI.close();
  // 沒有韓文語音的手機：今日頁提醒去下載
  const ctxN = await b.newContext({ viewport: { width: 390, height: 844 } });
  const pn = await ctxN.newPage();
  await pn.addInitScript(() => { Object.defineProperty(window, 'speechSynthesis', { value: { speak() {}, cancel() {}, getVoices: () => [{ name: 'Test US', lang: 'en-US' }] }, configurable: true }); window.SpeechSynthesisUtterance = function (t) { this.text = t } });
  await pn.goto(URL0);
  ok((await pn.locator('#pg-today').innerText()).includes('沒有韓文語音'), '手機沒有韓文語音：今日頁提醒怎麼下載');
  await ctxN.close();
  // 舊紀錄（缺少後來加的欄位）照常顯示、更新後第一次開啟顯示新功能
  const p2 = await ctx.newPage();
  await p2.addInitScript(() => { Object.defineProperty(window, 'speechSynthesis', { value: { speak() {}, cancel() {}, getVoices: () => [], onvoiceschanged: null }, configurable: true }); window.SpeechSynthesisUtterance = function (t) { this.text = t } });
  await p2.goto(URL0);
  await p2.evaluate(() => localStorage.setItem('kophrases500v1', JSON.stringify({ v: 1, s: { 1: { st: 3, due: '2099-01-01', n: 3, ok: 3, ng: 0 }, 2: { st: 6, due: '2099-01-01', n: 6, ok: 6, ng: 0 } }, fav: [3], days: {}, quiz: [], lastVer: '0.9.0', set: { lv: 1, newN: 10 } })));
  await p2.reload();
  ok((await p2.locator('#pg-today').innerText()).includes(`2 / ${NP}`) && await p2.evaluate(() => store.set.rom === true && Array.isArray(store.hq) && typeof store.dlg === 'object' && store.set.dlgDiff === 'ko' && store.set.dlgAuto === true), '舊紀錄照常顯示，缺少的設定自動補預設值');
  await p2.waitForSelector('#toast.on', { timeout: 5000 }).catch(() => {});
  ok((await p2.locator('#toast').innerText()).includes('已更新到 V'), '更新後第一次開啟：顯示這版的新功能');
  await p2.close();
  ok(!errs.length, '沒有程式錯誤' + (errs.length ? '：' + errs.join(' | ') : ''));
  await b.close(); process.exit(fail ? 1 : 0);
})();

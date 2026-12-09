/**
 * 共通テスト実戦演習 ＆ LegoSuite 全マシマシ統合モジュール
 * 対象: （4章_探索と整列演習）トレジャーハンター猫と魔宮のアルゴリズム
 */
(function initCh4TreasureSuite() {
    if (typeof LegoSuite === 'undefined') return;

    const sound = (typeof LegoSoundEngine !== 'undefined') ? new LegoSoundEngine() : null;
    const APP_ID = 'ch4-treasure-algo';
    const PASSCODE = '探索は半分に、ソートは隣同士';

    let suiteScore = 0;
    const syncStampIfReady = () => {
        if (typeof LegoUI !== 'undefined' && LegoUI.recordStamp) {
            LegoUI.recordStamp(APP_ID, {
                title: 'トレジャーハンター猫と魔宮のアルゴリズム',
                chapter: 4,
                charName: 'トレジャーハンター猫',
                bestScore: Math.max(1800, suiteScore),
                rank: suiteScore >= 2400 ? 'SSS' : 'AAA',
                passcode: PASSCODE
            });
        }
    };

    const suite = LegoSuite.create({
        appId: APP_ID,
        appTitle: 'トレジャーハンター猫と魔宮のアルゴリズム',
        chapter: 4,
        unitTitle: '線形探索（フラグ・番兵法）＆ 選択ソート（最小値確定・計算量）',
        charName: 'トレジャーハンター猫',
        mascotSrc: './treasure_title.jpg',
        mascotQuote: '未整列の宝箱は線形探索＆番兵法！最小値を選んで左端へ並べるのが選択ソートニャ！',
        passcode: PASSCODE,
        sound,
        getScore: () => suiteScore,
        addScore: (pts) => {
            suiteScore += pts;
            if (suiteScore >= 1200) syncStampIfReady();
        },
        onMiss: () => {},
        jobLadder: [
            { minScore: 0, title: '地下迷宮見習い猫' },
            { minScore: 1000, title: '番兵法トレジャー猫' },
            { minScore: 2200, title: '選択ソート考古学者' },
            { minScore: 3400, title: '魔宮アルゴリズム大秘宝王' }
        ],
        cramFormulas: [
            { head: '線形探索と未発見フラグ', body: 'found ← -1 で初期化（添字0と区別するため！）／ 見つかったら位置を代入して「抜ける」' },
            { head: '番兵法（せんぺいほう）', body: '配列末尾に探索値Targetを置いておくことで、毎周の「範囲外判定」を省いて高速化！' },
            { head: '選択ソートの仕組み', body: '未確定範囲から「最小値」を探し出し、未確定の先頭と一時変数 temp で1回交換して確定！' },
            { head: '選択ソートの比較回数', body: '要素数nの総比較回数 ＝ (n−1)+(n−2)+…+1 ＝ n×(n−1)÷2 回（計算量 O(n²)）' }
        ],
        diagnoseMistake: (q) => {
            if (['ア', 'イ', 'ウ'].includes(q.label)) {
                return { id: 'lin_flag', name: '線形探索フラグ・番兵法うっかり症', tip: '0始まり配列で「見つからない」印に0を使うと先頭発見と区別不可！だから -1 を使う！' };
            }
            if (['エ', 'オ'].includes(q.label)) {
                return { id: 'sel_sort', name: '選択ソート1パス確定位置ミス病', tip: '選択ソートは毎回「未確定の最小値」を見つけて左端（未確定先頭）と直接1回だけ交換！' };
            }
            return { id: 'sort_cnt', name: 'ソート比較回数カウントミス症', tip: '4要素なら 3+2+1＝6回、n要素なら n(n-1)÷2 回！交換回数は最大 n-1 回！' };
        },
        problemSets: [
            {
                shortName: '類題1（基本）：線形探索（フラグ・番兵法）＆ 計算量比較',
                badge: '魔宮宝箱DNCLコード・線形vs二分比較グラフSVG（全7空欄）',
                rescueSteps: [
                    { head: 'STEP 1：宝箱配列を先頭から確認', body: '<code>Box = [14, 29, 7, 42, 18]</code>（添字0〜4）。Target=42 は 0→1→2→<b>3</b> で4回目の比較で発見！' },
                    { head: 'STEP 2：未発見印はなぜ -1 ？', body: '添字は0始まり！初期値を0にすると「先頭Box[0]で見つかった」のか「見つからなかった」のか区別できない！' },
                    { head: 'STEP 3：番兵法と計算量', body: '配列末尾にTargetを置く高速化＝<b>番兵法</b>！線形探索はデータ2倍で最悪比較回数も<b>2倍</b>！' }
                ],
                passageHtml: `
                    <p class="ls-passage-text">
                        魔宮に並ぶ未整理の宝箱配列 <code>Box = [14, 29, 7, 42, 18]</code>（添字 <code>0〜4</code>）から秘宝 <code>Target = 42</code> を探す。データが整列されていないため、先頭から1つずつ調べる<strong>図1</strong>の <span class="ls-blank-chip" id="ls-chip-0">ア</span> 探索を用いる。見つかった添字を記録する変数 <code>found</code> は、先頭要素（添字0）で見つかった場合と区別するため、あらかじめあり得ない添字である <span class="ls-blank-chip" id="ls-chip-1">イ</span> で初期化しておく。
                    </p>

                    <div class="ls-figure-box">
                        <div class="ls-figure-title">🗝️ 図1：魔宮の線形探索DNCL ＆ 図2：データ数Nと最大比較回数のグラフ</div>
                        <div class="ls-img-figure">
                            <img src="./treasure_title.jpg" alt="トレジャーハンター猫" class="ls-img-thumb">
                            <div style="flex:1;min-width:220px;">
                                <div class="ls-code-mock">Box ← [14, 29, 7, 42, 18]  // 添字 0〜4
Target ← 42
found ← ［イ］
i を 0 から 4 まで 1 ずつ増やしながら繰り返す:
    もし Box[i] = Target ならば:
        found ← i
        ［ウ］
表示する(found)</div>
                            </div>
                        </div>
                        <div class="ls-fig-grid2" style="margin-top:8px;">
                            <div class="ls-fig-sub">
                                <div class="ls-fig-cap">図2：最大比較回数の伸び方比較</div>
                                <svg class="ls-svg-light" viewBox="0 0 250 112" aria-label="線形探索と二分探索の比較回数グラフ">
                                    <line x1="30" y1="90" x2="236" y2="90" stroke="#334155" stroke-width="1.4"/>
                                    <line x1="30" y1="14" x2="30" y2="90" stroke="#334155" stroke-width="1.4"/>
                                    <line x1="30" y1="90" x2="220" y2="18" stroke="#dc2626" stroke-width="2.2"/>
                                    <text x="164" y="28" font-size="8.5" font-weight="800" fill="#dc2626">［ア］探索 O(N)</text>
                                    <path d="M30 90 Q100 72 224 68" fill="none" stroke="#2563eb" stroke-width="2.2"/>
                                    <text x="160" y="62" font-size="8.5" font-weight="800" fill="#1d4ed8">二分探索 O(logN)</text>
                                    <text x="132" y="104" text-anchor="middle" font-size="8" font-weight="700" fill="#475569">データ件数 N →</text>
                                </svg>
                            </div>
                            <div class="ls-fig-sub">
                                <div class="ls-fig-cap">表1：Target=42 の探索トレース</div>
                                <table class="ls-table">
                                    <thead><tr><th>回数</th><th>i</th><th>Box[i]</th><th>判定</th></tr></thead>
                                    <tbody>
                                        <tr><td>1</td><td>0</td><td>14</td><td>不一致</td></tr>
                                        <tr><td>2</td><td>1</td><td>29</td><td>不一致</td></tr>
                                        <tr><td>3</td><td>2</td><td>7</td><td>不一致</td></tr>
                                        <tr><td>4</td><td class="hl-blank">［エ］</td><td>42</td><td>一致!脱出</td></tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>

                    <p class="ls-passage-text">
                        見つかった直後に無駄な探索をやめるため <span class="ls-blank-chip" id="ls-chip-2">ウ</span> を実行する。<strong>表1</strong>のとおり、<code>Target = 42</code> は比較4回目・添字 <span class="ls-blank-chip" id="ls-chip-3">エ</span> で発見される。なお、配列に目的の値が存在しない場合の最悪比較回数はデータ数 <code>N</code> と同じく <span class="ls-blank-chip" id="ls-chip-4">オ</span> 回となり、図2のとおりデータ数が2倍になると最悪比較回数も <span class="ls-blank-chip" id="ls-chip-5">カ</span> になる。また、配列の末尾に探索対象をあらかじめ1つ置いてループ内の終了条件チェックを減らす工夫を <span class="ls-blank-chip" id="ls-chip-6">キ</span> という。
                    </p>
                `,
                blanks: [
                    { label: 'ア', title: '空欄［ア］：未整列の配列でも先頭から順に調べられる基本探索法（図1）', opts: ['線形', '二分', 'ハッシュ', '二分木'], ans: 0, hint: 'リニアサーチの日本語名！バラバラの宝箱でもそのまま探せる！', exp: '先頭から1件ずつ順に照合する手法が<strong>線形</strong>探索です。' },
                    { label: 'イ', title: '空欄［イ］：0始まり配列で「未発見」を表すフラグ変数 found の適切な初期値', opts: ['-1', '0', '1', '4'], ans: 0, hint: '0は先頭要素の添字なので使ってはいけない！あり得ない負の整数は？', exp: '添字0での発見と明確に区別するため、未発見の初期値には <strong>-1</strong> を使います。' },
                    { label: 'ウ', title: '空欄［ウ］：一致した瞬間にループを終了して無駄な照合を省く命令（図1）', opts: ['抜ける', '戻す', '増やす', '交換する'], ans: 0, hint: '見つかった後も最後まで回り続ける無駄を防ぐ break 命令！', exp: '発見直後に<strong>抜ける</strong>（break）ことで後続の不要な比較を省きます。' },
                    { label: 'エ', title: '空欄［エ］：表1で Box[i] = 42 が見つかったときの添字 i', opts: ['3', '2', '4', '1'], ans: 0, hint: '0番目(14), 1番目(29), 2番目(7), 3番目(42)！', exp: 'Box[3] が 42 なので、<code>found</code> には <strong>3</strong> が入ります。' },
                    { label: 'オ', title: '空欄［オ］：要素数 N の配列に目的値が存在しない場合の線形探索の比較回数', opts: ['N', '1', 'N ÷ 2', '2'], ans: 0, hint: '最後まで全部見てようやく「無い」とわかるよ！', exp: '全要素を確認する必要があるため最悪比較回数は <strong>N</strong> 回です。' },
                    { label: 'カ', title: '空欄［カ］：データ件数 N が2倍になったときの線形探索の最悪比較回数の変化', opts: ['2倍', '最大+1回', '4倍', '不変'], ans: 0, hint: '図2の赤い直線！Nに比例して一直線に増える！', exp: '線形探索の計算量はNに比例（O(N)）するため、データ2倍で最悪比較回数も<strong>2倍</strong>になります。' },
                    { label: 'キ', title: '空欄［キ］：配列末尾に探索値Targetを追加して範囲外判定を省く高速化テクニック', opts: ['番兵法', '最小二乗法', 'モンテカルロ法', '正規化法'], ans: 0, hint: '末尾に「見張り役（番兵）」を立たせて必ず止まるようにする工夫！', exp: '末尾に探索対象を置いて範囲判定を削減する線形探索の改良法を<strong>番兵法</strong>といいます。' }
                ]
            },
            {
                shortName: '類題2（応用）：選択ソート（最小値を選んで左端と交換）＆ 比較回数',
                badge: '選択ソート1パス推移SVG・比較＆交換回数表（全6空欄）',
                rescueSteps: [
                    { head: 'STEP 1：選択ソートの1パス動き', body: '未確定範囲から<b>最小値</b>を見つけ出し、左端（未確定の先頭）と<b>一時変数 temp で1回だけ交換</b>して確定！' },
                    { head: 'STEP 2：配列 [6, 2, 8, 4] を3パス追跡', body: 'パス1：最小2を先頭6と交換 → <b>[2, 6, 8, 4]</b> ／ パス2：最小4を6と交換 → <b>[2, 4, 8, 6]</b> ／ パス3：完了！' },
                    { head: 'STEP 3：総比較回数の公式', body: '要素数4 → 3+2+1＝<b>6回</b>！一般に n要素の比較回数＝<code>n×(n−1)÷2</code> 回（O(n²)）！' }
                ],
                passageHtml: `
                    <p class="ls-passage-text">
                        配列の要素を昇順（小さい順）に並べ替えるアルゴリズムのうち、<strong>図1</strong>のように未確定部分の中から「最小値」を探し出し、未確定部分の先頭要素と交換して左端から1つずつ確定させていく手法を <span class="ls-blank-chip" id="ls-chip-0">ア</span> ソートという。2つの要素を安全に入れ替える際は、元の値が上書き消滅しないよう一時変数 <code>temp</code> を使う <span class="ls-blank-chip" id="ls-chip-1">イ</span>（交換）処理を行う。
                    </p>

                    <div class="ls-figure-box">
                        <div class="ls-figure-title">👑 図1：［ア］ソートによる [6, 2, 8, 4] の昇順推移 ＆ 表1：比較回数と交換回数</div>
                        <div class="ls-fig-grid2">
                            <div class="ls-fig-sub">
                                <div class="ls-fig-cap">図1：左端から最小値が確定！</div>
                                <svg class="ls-svg-light" viewBox="0 0 256 128" aria-label="選択ソート推移図">
                                    <text x="8" y="16" font-size="8.5" font-weight="800" fill="#334155">初期:</text>
                                    <rect x="46" y="4" width="38" height="20" rx="3" fill="#fee2e2" stroke="#dc2626"/><text x="65" y="17" text-anchor="middle" font-size="9" font-weight="800" fill="#991b1b">6</text>
                                    <rect x="90" y="4" width="38" height="20" rx="3" fill="#fef08a" stroke="#ca8a04"/><text x="109" y="17" text-anchor="middle" font-size="9" font-weight="800" fill="#854d0e">2★</text>
                                    <rect x="134" y="4" width="38" height="20" rx="3" fill="#f1f5f9" stroke="#94a3b8"/><text x="153" y="17" text-anchor="middle" font-size="9" fill="#334155">8</text>
                                    <rect x="178" y="4" width="38" height="20" rx="3" fill="#f1f5f9" stroke="#94a3b8"/><text x="197" y="17" text-anchor="middle" font-size="9" fill="#334155">4</text>

                                    <text x="8" y="48" font-size="8.5" font-weight="800" fill="#15803d">パス1:</text>
                                    <rect x="46" y="36" width="38" height="20" rx="3" fill="#bbf7d0" stroke="#16a34a" stroke-width="1.6"/><text x="65" y="49" text-anchor="middle" font-size="9" font-weight="900" fill="#14532d">2確</text>
                                    <rect x="90" y="36" width="38" height="20" rx="3" fill="#fee2e2" stroke="#dc2626"/><text x="109" y="49" text-anchor="middle" font-size="9" font-weight="800" fill="#991b1b">6</text>
                                    <rect x="134" y="36" width="38" height="20" rx="3" fill="#f1f5f9" stroke="#94a3b8"/><text x="153" y="49" text-anchor="middle" font-size="9" fill="#334155">8</text>
                                    <rect x="178" y="36" width="38" height="20" rx="3" fill="#fef08a" stroke="#ca8a04"/><text x="197" y="49" text-anchor="middle" font-size="9" font-weight="800" fill="#854d0e">4★</text>

                                    <text x="8" y="80" font-size="8.5" font-weight="800" fill="#15803d">パス2:</text>
                                    <rect x="46" y="68" width="38" height="20" rx="3" fill="#bbf7d0" stroke="#16a34a" stroke-width="1.6"/><text x="65" y="81" text-anchor="middle" font-size="9" font-weight="900" fill="#14532d">2確</text>
                                    <rect x="90" y="68" width="38" height="20" rx="3" fill="#bbf7d0" stroke="#16a34a" stroke-width="1.6"/><text x="109" y="81" text-anchor="middle" font-size="9" font-weight="900" fill="#14532d">4確</text>
                                    <rect x="134" y="68" width="38" height="20" rx="3" fill="#fee2e2" stroke="#dc2626"/><text x="153" y="81" text-anchor="middle" font-size="9" font-weight="800" fill="#991b1b">［ウ］</text>
                                    <rect x="178" y="68" width="38" height="20" rx="3" fill="#fef08a" stroke="#ca8a04"/><text x="197" y="81" text-anchor="middle" font-size="9" font-weight="800" fill="#854d0e">6★</text>

                                    <text x="8" y="112" font-size="8.5" font-weight="800" fill="#1d4ed8">完了:</text>
                                    <rect x="46" y="100" width="38" height="20" rx="3" fill="#dbeafe" stroke="#2563eb"/><text x="65" y="113" text-anchor="middle" font-size="9" font-weight="900" fill="#1e3a8a">2</text>
                                    <rect x="90" y="100" width="38" height="20" rx="3" fill="#dbeafe" stroke="#2563eb"/><text x="109" y="113" text-anchor="middle" font-size="9" font-weight="900" fill="#1e3a8a">4</text>
                                    <rect x="134" y="100" width="38" height="20" rx="3" fill="#dbeafe" stroke="#2563eb"/><text x="153" y="113" text-anchor="middle" font-size="9" font-weight="900" fill="#1e3a8a">6</text>
                                    <rect x="178" y="100" width="38" height="20" rx="3" fill="#dbeafe" stroke="#2563eb"/><text x="197" y="113" text-anchor="middle" font-size="9" font-weight="900" fill="#1e3a8a">8</text>
                                </svg>
                            </div>
                            <div class="ls-fig-sub">
                                <div class="ls-fig-cap">表1：要素数4（n=4）の比較回数</div>
                                <table class="ls-table">
                                    <thead><tr><th>パス</th><th>比較回数</th><th>確定要素</th></tr></thead>
                                    <tbody>
                                        <tr><td>パス1</td><td>3回</td><td>先頭 2</td></tr>
                                        <tr><td>パス2</td><td>2回</td><td>2番目 4</td></tr>
                                        <tr><td>パス3</td><td>1回</td><td>3・4番目</td></tr>
                                        <tr><td><strong>合計</strong></td><td class="hl-blank">［エ］回</td><td>全4個完了</td></tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>

                    <p class="ls-passage-text">
                        <strong>図1</strong>のパス2（<code>6</code> と <code>4</code> を交換した直後）では、3番目の要素［ウ］には <span class="ls-blank-chip" id="ls-chip-2">ウ</span> が残っている。<strong>表1</strong>のとおり、要素数4の選択ソートにおける総比較回数は <span class="ls-blank-chip" id="ls-chip-3">エ</span> 回であり、一般に要素数 <code>n</code> のときは <code>n × (n − 1) ÷ 2</code> 回（n=10なら <span class="ls-blank-chip" id="ls-chip-4">オ</span> 回）となる。また、選択ソートの交換回数は各パスにつき最大1回であるため、隣同士を何度も交換するバブルソートに比べて <span class="ls-blank-chip" id="ls-chip-5">カ</span> が少なく済む特徴がある。
                    </p>
                `,
                blanks: [
                    { label: 'ア', title: '空欄［ア］：未確定範囲から最小値を選び出して先頭と交換する整列法（図1）', opts: ['選択', 'バブル', '挿入', 'マージ'], ans: 0, hint: '最小値を「選択（Selection）」して左端へ運ぶソート！', exp: '毎回最小値を選択して未確定の先頭と交換する手法を<strong>選択</strong>ソートといいます。' },
                    { label: 'イ', title: '空欄［イ］：一時変数 temp を用いて2要素の中身を入れ替える基本操作', opts: ['スワップ', 'プッシュ', 'ポップ', 'シフト'], ans: 0, hint: '英語の Swap（取り替える・交換する）！', exp: '一時変数を使って2つの変数の値を入れ替える操作を<strong>スワップ</strong>（交換）といいます。' },
                    { label: 'ウ', title: '空欄［ウ］：図1のパス2（6と4を交換）直後の3番目の要素［ウ］の値', opts: ['8', '6', '4', '2'], ans: 0, hint: 'パス1後の [2, 6, 8, 4] で 6 と 4 だけを交換したので、8 は元の3番目にそのまま残るよ！', exp: 'パス2で [2, 4, <strong>8</strong>, 6] となるため、3番目は 8 です。' },
                    { label: 'エ', title: '空欄［エ］：表1における要素数4の選択ソートの合計比較回数', opts: ['6', '4', '8', '12'], ans: 0, hint: '3回 ＋ 2回 ＋ 1回 ＝ ？', exp: '3 ＋ 2 ＋ 1 ＝ <strong>6回</strong> です（4 × 3 ÷ 2 = 6）。' },
                    { label: 'オ', title: '空欄［オ］：要素数 n=10 の選択ソートにおける総比較回数 n(n-1)÷2', opts: ['45', '10', '90', '100'], ans: 0, hint: '10 × 9 ÷ 2 を計算しよう！', exp: '10 × 9 ÷ 2 ＝ <strong>45回</strong> となります。' },
                    { label: 'カ', title: '空欄［カ］：選択ソートがバブルソートと比べて一般的に少なく済む操作回数', opts: ['要素の交換回数', '要素の総数', '配列の添字数', '変数の宣言数'], ans: 0, hint: '比較回数はどちらも最大 n(n-1)÷2 だが、交換は各パス最大1回！', exp: '選択ソートは最小値を見つけてから1回だけスワップするため<strong>要素の交換回数</strong>が大幅に少なくなります。' }
                ]
            }
        ],
        redPenCases: [
            {
                id: 'tr-rp1', tab: '答案1：未発見フラグに0を使う罠', student: '🗝️ うっかり探検猫の答案',
                intro: '0始まり配列の線形探索で「見つからなかった印」に 0 を使って大混乱！<strong>間違い箇所をタップ</strong>せよ！',
                segments: [
                    { text: '添字 0〜4 の宝箱配列から秘宝を探す線形探索プログラムを作ったニャ。', isWrong: false },
                    { text: '「見つからなかった」ことを表すため、最初に found ← 0 と初期化したニャ！', isWrong: true },
                    { text: '先頭要素 Box[0] で見つかったときも found=0 になり区別がつかないので -1 にすべきニャ。', isWrong: false }
                ],
                tsukkomiPrompt: '🖍️ なぜ found ← 0 が危険なのかビシッと指摘せよ！',
                tsukkomiOpts: [
                    '0始まり配列では「Box[0]で発見」も0になる！未発見の印はあり得ない添字「-1」にせよ！',
                    'found の初期値は配列の最大値と同じ999にしないとエラーが出る！',
                    '線形探索では found 変数を使わず毎回配列を消去して判定する！'
                ],
                tsukkomiAns: 0,
                diag: { id: 'lin_flag', name: '線形探索フラグ0衝突病', tip: '0始まり配列で未発見を表すフラグ初期値は必ず「-1」！' },
                exp: '0始まり配列では <code>0</code> が正当な先頭添字！未発見の印には必ず <strong>-1</strong> を使います。'
            },
            {
                id: 'tr-rp2', tab: '答案2：選択ソートで毎回即交換？', student: '👑 せっかち発掘猫の答案',
                intro: '選択ソートとバブルソートの仕組みを取り違えている！<strong>間違い箇所をタップ</strong>せよ！',
                segments: [
                    { text: '選択ソートで昇順並べ替えを行うアルゴリズムを説明したニャ。', isWrong: false },
                    { text: '選択ソートは必ず隣り合う要素同士だけを比較して交換し、右端から確定していく手法ニャ！', isWrong: true },
                    { text: 'それはバブルソートの説明！選択ソートは未確定部分の最小値を見つけて先頭と交換するニャ。', isWrong: false }
                ],
                tsukkomiPrompt: '🖍️ 選択ソートの正しい特徴へ直せ！',
                tsukkomiOpts: [
                    '隣同士の交換はバブルソート！選択ソートは未確定の最小値を選んで先頭と1回交換する！',
                    '選択ソートは配列を毎回半分に割って中央値だけ取り出す探索法だ！',
                    '選択ソートは比較回数が常に1回だけで終わる魔法のソートだ！'
                ],
                tsukkomiAns: 0,
                diag: { id: 'sel_sort', name: '選択ソート⇔バブルソート混同病', tip: '最小値を選んで先頭と交換＝選択ソート ／ 隣同士を比較交換＝バブルソート！' },
                exp: '未確定範囲の最小値を選んで先頭と交換するのが<strong>選択ソート</strong>です！'
            },
            {
                id: 'tr-rp3', tab: '答案3：n要素の比較＝n回？', student: '📜 楽観トレジャー猫の答案',
                intro: '要素数nの選択ソート・バブルソートの比較回数を過小評価している！<strong>間違い箇所をタップ</strong>せよ！',
                segments: [
                    { text: '100個の宝箱を昇順に並べ替えるため選択ソートを実行することにしたニャ。', isWrong: false },
                    { text: '要素数が100個なので、比較回数は全部合わせても約100回くらいで終わるはずニャ！', isWrong: true },
                    { text: '実際は n(n-1)÷2 ＝ 100×99÷2 ＝ 4,950回もの比較が必要になるニャ。', isWrong: false }
                ],
                tsukkomiPrompt: '🖍️ 正しい比較回数公式を叩き込め！',
                tsukkomiOpts: [
                    '総比較回数は n×(n−1)÷2 回！100個なら4,950回（データ10倍で比較約100倍）だ！',
                    '選択ソートの総比較回数は二分探索と同じ log2(100) ≈ 7回だけだ！',
                    '100個の並べ替えには100回ちょうど比較すれば必ず完了する！'
                ],
                tsukkomiAns: 0,
                diag: { id: 'sort_cnt', name: 'O(n²)比較回数甘く見すぎ病', tip: '選択・バブルソートの最大比較回数は n×(n−1)÷2 回！' },
                exp: '二重ループで比較するため総回数は <strong>n×(n−1)÷2</strong>（n=100なら4,950回）に増大します！'
            }
        ],
        generateSpeedQ: () => {
            const pool = [
                { tag: '線形探索', text: '0始まり配列で「未発見」を表すフラグ found の適切な初期値は？', o: ['-1', '0', '1', '100'], a: 0 },
                { tag: '工夫', text: '配列末尾に探索値を置き範囲外判定を省く線形探索の工夫は？', o: ['番兵法', '最小二乗法', 'モンテカルロ法', '補数法'], a: 0 },
                { tag: '選択ソート', text: '未確定範囲から最小値を選び先頭と交換して確定させるソートは？', o: ['選択ソート', 'バブルソート', '挿入ソート', 'クイックソート'], a: 0 },
                { tag: '比較回数', text: '要素数5個の選択ソートにおける総比較回数 5×4÷2 は？', o: ['10回', '5回', '20回', '25回'], a: 0 },
                { tag: '交換', text: '一時変数 temp を使って2要素の値を安全に入れ替える操作は？', o: ['スワップ', 'プッシュ', 'シフト', 'ハッシュ'], a: 0 },
                { tag: '計算量', text: '線形探索でデータ数が10倍になると最悪比較回数は何倍？', o: ['10倍', '2倍', '100倍', '+1回'], a: 0 }
            ];
            const p = pool[Math.floor(Math.random() * pool.length)];
            const ansTxt = p.o[p.a];
            const sh = [...p.o].sort(() => Math.random() - 0.5);
            return { tag: p.tag, text: p.text, opts: sh, ans: sh.indexOf(ansTxt) };
        },
        projectorQuestions: [
            { badge: 'LIVE Q1 // 未発見フラグ', q: '0始まり配列の線形探索で「見つからなかった」印に 0 を使ってはいけない理由は？', choices: ['① 0はエラーになるから', '② 先頭要素[0]での発見と区別できないから', '③ 偶数が探せなくなるから', '④ ループが止まらないから'], ans: 1, exp: 'Box[0]で見つかった場合も found=0 になるため、未発見には「-1」を使う！' },
            { badge: 'LIVE Q2 // 番兵法', q: '線形探索で配列末尾に探索値をあらかじめ置いて終了判定を省く工夫は？', choices: ['① 番兵法', '② 二分法', '③ 再帰法', '④ 層別法'], ans: 0, exp: '末尾に探索対象（番兵）を立たせて範囲外チェックを省く「番兵法」！' },
            { badge: 'LIVE Q3 // 選択ソート', q: '[7, 3, 9, 1] を選択ソート（昇順）で1パス実行した直後の配列は？', choices: ['① [3, 7, 1, 9]', '② [1, 3, 9, 7]', '③ [1, 7, 3, 9]', '④ [3, 1, 7, 9]'], ans: 1, exp: '最小値1（末尾）と先頭7を直接1回交換 → [1, 3, 9, 7]！' },
            { badge: 'LIVE Q4 // 比較回数', q: '要素数 6 の選択ソートで比較は合計何回行われる？', choices: ['① 6回', '② 12回', '③ 15回', '④ 36回'], ans: 2, exp: '5 + 4 + 3 + 2 + 1 ＝ 6×5÷2 ＝ 15回！' },
            { badge: 'LIVE Q5 // 選択vsバブル', q: '選択ソートがバブルソートに比べて少なく済むことが多いのはどれ？', choices: ['① 配列の要素数', '② データの交換（スワップ）回数', '③ 配列の添字', '④ 比較する変数の型'], ans: 1, exp: '選択ソートは各パス最大1回しか交換しないため交換回数が少ない！' }
        ]
    });

    window.appExamSuite = suite;
    const bindBtns = () => {
        document.getElementById('btn-suite-mock')?.addEventListener('click', () => suite.openMock());
        document.getElementById('btn-suite-hub')?.addEventListener('click', () => suite.openHub());
        document.querySelectorAll('[data-suite-open="mock"]').forEach((b) => b.addEventListener('click', () => suite.openMock()));
        document.querySelectorAll('[data-suite-open="hub"]').forEach((b) => b.addEventListener('click', () => suite.openHub()));
    };
    if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', bindBtns);
    else bindBtns();
})();

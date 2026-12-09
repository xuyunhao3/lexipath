/* 30 天学习日历（30 分钟/天 · 第一个月）
   节奏：每周 5 天新课 + 第 6 天周测验与复习 + 第 7 天完全休息
   k: 'l' 新课（ref 指向课程内容） / 'q' 周测验 / 'r' 休息 / 't' 月末测试 / 'v' 复盘 */
window.COURSE_PLAN = {
  /* ===== 第 1 周：认识英语句子 ===== */
  1: { k: 'l', ref: 1 },
  2: { k: 'l', ref: 2 },
  3: { k: 'l', ref: 3 },
  4: { k: 'l', ref: 4 },
  5: { k: 'l', ref: 5 },
  6: {
    k: 'q', week: 1, refs: [1, 2, 3, 4, 5],
    t: '第 1 周复习与测验',
    goal: '检查词性、句子成分、be 动词与基本句型：能不能分清谁在做什么、谁是什么、谁拥有什么。'
  },
  7: {
    k: 'r', week: 1,
    t: '休息日',
    goal: '今天不安排新内容。睡够、散步、听点英文歌都算学习。休息也是计划的一部分。'
  },

  /* ===== 第 2 周：掌握基础时态 ===== */
  8: { k: 'l', ref: 40 },
  9: { k: 'l', ref: 41 },
  10: { k: 'l', ref: 9 },
  11: { k: 'l', ref: 10 },
  12: { k: 'l', ref: 42 },
  13: {
    k: 'q', week: 2, refs: [40, 41, 9, 10, 42],
    t: '第 2 周复习与测验',
    goal: '检验一般现在时、第三人称单数、过去时、将来时和三种时态的综合判断。'
  },
  14: {
    k: 'r', week: 2,
    t: '休息日',
    goal: '这周开始接触时态，今天彻底放松。可以只花 5 分钟翻一眼错题本，不做新题。'
  },

  /* ===== 第 3 周：学会表达完整句子 ===== */
  15: { k: 'l', ref: 43 },
  16: { k: 'l', ref: 44 },
  17: { k: 'l', ref: 45 },
  18: { k: 'l', ref: 47 },
  19: { k: 'l', ref: 46 },
  20: {
    k: 'q', week: 3, refs: [43, 44, 45, 47, 46],
    t: '第 3 周复习与测验',
    goal: '检验否定句、一般疑问句、特殊疑问句和进行时：能不能把一句话说完整、问清楚。'
  },
  21: {
    k: 'r', week: 3,
    t: '休息日',
    goal: '今天不学新内容。如果手痒，只做「轻复习 10 个词」，5 分钟就够。'
  },

  /* ===== 第 4 周：句子综合应用 ===== */
  22: { k: 'l', ref: 15 },
  23: { k: 'l', ref: 16 },
  24: { k: 'l', ref: 18 },
  25: { k: 'l', ref: 23 },
  26: { k: 'l', ref: 25 },
  27: {
    k: 'q', week: 4, refs: [15, 16, 18, 23, 25],
    t: '第 4 周复习与测验',
    goal: '检验主谓一致、情态动词、There be、连接词和长句拆分，为月末测试做最后准备。'
  },
  28: {
    k: 'r', week: 4,
    t: '休息日',
    goal: '月末测试前先休息。睡好一觉，比熬夜刷题更能提高明天的分数。'
  },

  29: { k: 't', t: '月末综合测试', goal: '基础水平测试：词汇、语法、翻译、阅读、听力与写作，检验第一个月的真实水平。' },
  30: { k: 'v', ref: 30, t: '复盘与第二个月计划', goal: '根据测试与错题本，找出最薄弱的 2 个点，决定第二个月的重点。' }
};

/* 新增课程：第三周句型与进行时拆分，保证每天只学一个点 */
window.COURSE_EXTRA = {
  "40": {
    t: "一般现在时",
    goal: "用一般现在时表达习惯、事实和规律。",
    p: [
      "一般现在时表示经常发生的动作、客观事实或规律。",
      "主语是 I / you / we / they 时，动词用原形：I work. They play football.",
      "常见时间词：every day、usually、often、sometimes、never。",
      "否定用 don't + 动词原形；疑问用 Do + 主语 + 动词原形。"
    ],
    tb: [["肯定", "I work every day."], ["否定", "I don't work here."], ["疑问", "Do you work here?"]],
    ex: [
      ["I go to school every day.", "我每天去上学。"],
      ["They play football on Sundays.", "他们周日踢足球。"],
      ["Do you like English?", "你喜欢英语吗？"]
    ],
    q: [
      ["I ___ to school every day.", ["go", "goes", "went", "going"], 0, "主语 I，every day 表示习惯，用原形 go。"],
      ["They ___ football on Sundays.", ["play", "plays", "played", "playing"], 0, "主语 they，动词用原形。"],
      ["We ___ English every morning.", ["study", "studies", "studied", "studying"], 0, "主语 we，动词用原形。"],
      ["I ___ like coffee.", ["don't", "doesn't", "didn't", "isn't"], 0, "主语 I，实义动词否定用 don't。"],
      ["___ you work here?", ["Do", "Does", "Did", "Are"], 0, "主语 you，一般疑问用 Do。"]
    ],
    ls: [
      ["I go to school every day.", "我每天去上学。"],
      ["They play football on Sundays.", "他们周日踢足球。"],
      ["Do you like English?", "你喜欢英语吗？"]
    ],
    w: "用一般现在时写 3 句你的日常习惯。"
  },
  "41": {
    t: "第三人称单数",
    goal: "掌握一般现在时里 he / she / it 作主语时动词的变化。",
    p: [
      "主语是 he、she、it 或单数名词时，动词要变三单。",
      "一般加 -s：works、likes；以 s / x / ch / sh / o 结尾加 -es：goes、watches。",
      "辅音字母 + y 变 ies：study → studies；特殊变化 have → has。",
      "否定用 doesn't + 动词原形；疑问用 Does + 主语 + 动词原形。"
    ],
    tb: [["一般 +s", "work → works"], ["+es", "go → goes / watch → watches"], ["y → ies", "study → studies"], ["否定 / 疑问", "doesn't work / Does he work?"]],
    ex: [
      ["She works in a hospital.", "她在医院工作。"],
      ["He doesn't like coffee.", "他不喜欢咖啡。"],
      ["Does your sister study English?", "你妹妹学英语吗？"]
    ],
    q: [
      ["She ___ in a bank.", ["work", "works", "working", "worked"], 1, "主语 she，动词加 -s。"],
      ["He ___ TV every evening.", ["watch", "watches", "watching", "watched"], 1, "以 ch 结尾加 -es。"],
      ["My brother ___ to school by bus.", ["go", "goes", "going", "went"], 1, "以 o 结尾加 -es。"],
      ["She ___ like coffee.", ["don't", "doesn't", "isn't", "not"], 1, "三单否定用 doesn't + 动词原形。"],
      ["___ he play football?", ["Do", "Does", "Is", "Are"], 1, "三单疑问用 Does 开头。"],
      ["Tom ___ two sisters.", ["have", "has", "having", "had"], 1, "have 的三单是 has。"]
    ],
    ls: [
      ["She works in a hospital.", "她在医院工作。"],
      ["He goes to school by bus.", "他坐公交车上学。"],
      ["My sister has a new bike.", "我妹妹有一辆新自行车。"]
    ],
    w: "用 he / she / it 各写 1 句日常习惯，注意动词三单。"
  },
  "42": {
    t: "三种时态综合对比",
    goal: "分清一般现在时、一般过去时和一般将来时，按时间词选对动词形式。",
    p: [
      "一般现在：经常发生或客观事实；动词用原形或三单；时间词 every day、usually。",
      "一般过去：过去发生并已结束；动词用过去式；时间词 yesterday、last week、ago。",
      "一般将来：以后发生；用 will + 动词原形，或 be going to + 动词原形；时间词 tomorrow、next week。",
      "做题顺序：先找时间词，再定动词形式；否定和疑问分别借助 do / does / did 或 will。"
    ],
    tb: [["现在", "I work every day."], ["过去", "I worked yesterday."], ["将来", "I will work tomorrow."]],
    ex: [
      ["I get up at seven every day.", "我每天七点起床。"],
      ["She went to the park yesterday.", "她昨天去了公园。"],
      ["We will have a test next week.", "我们下周有一场考试。"]
    ],
    q: [
      ["I ___ to school every day.", ["go", "went", "will go", "going"], 0, "every day 表示现在习惯。"],
      ["She ___ shopping yesterday.", ["goes", "went", "will go", "going"], 1, "yesterday 表示过去。"],
      ["We ___ visit our teacher tomorrow.", ["visit", "visited", "will visit", "visiting"], 2, "tomorrow 表示将来，用 will。"],
      ["He ___ TV last night.", ["watches", "watched", "will watch", "watching"], 1, "last night 表示过去。"],
      ["They ___ football every Sunday.", ["play", "played", "will play", "playing"], 0, "every Sunday 表示习惯，主语复数用原形。"],
      ["Look at the clouds! It ___ rain.", ["will", "is going to", "was", "has"], 1, "有明显迹象的预测用 be going to。"]
    ],
    ls: [
      ["I get up at seven every day.", "我每天七点起床。"],
      ["She went to the park yesterday.", "她昨天去了公园。"],
      ["We will have a test next week.", "我们下周有一场考试。"]
    ],
    w: "分别用一般现在时、一般过去时、一般将来时各写 1 句。"
  },
  "43": {
    t: "否定句",
    goal: "会用 be、实义动词和情态动词三种方式构成否定句。",
    p: [
      "be 动词后加 not：She is not a teacher. / They aren't here.",
      "实义动词用 don't / doesn't / didn't + 动词原形：I don't like tea. He doesn't work here. They didn't come.",
      "情态动词后加 not：can't、shouldn't、mustn't。",
      "never、nothing、nobody 本身表示否定，句子不再加 not。"
    ],
    tb: [["be", "She isn't a doctor."], ["实义动词", "He doesn't work here."], ["过去", "They didn't come."], ["情态动词", "You can't smoke here."]],
    ex: [
      ["I don't like coffee.", "我不喜欢咖啡。"],
      ["She doesn't work on Sundays.", "她周日不工作。"],
      ["They didn't come to the party yesterday.", "他们昨天没来参加聚会。"]
    ],
    q: [
      ["She ___ a doctor.", ["isn't", "doesn't", "don't", "not"], 0, "be 动词否定直接加 not。"],
      ["I ___ like coffee.", ["am not", "don't", "doesn't", "didn't"], 1, "主语 I，实义动词否定用 don't。"],
      ["He ___ work on Sundays.", ["don't", "doesn't", "isn't", "not"], 1, "三单否定用 doesn't。"],
      ["They ___ come to the party yesterday.", ["don't", "doesn't", "didn't", "weren't"], 2, "过去时否定用 didn't。"],
      ["You ___ smoke here.", ["can't", "don't can", "not can", "can not to"], 0, "情态动词后加 not，can't。"],
      ["She ___ goes to bed late.", ["don't", "doesn't", "never", "not"], 2, "never 本身表示否定，后面不再加 not。"]
    ],
    ls: [
      ["She doesn't like coffee.", "她不喜欢咖啡。"],
      ["They didn't go to school yesterday.", "他们昨天没去上学。"],
      ["I can't swim.", "我不会游泳。"]
    ],
    w: "自己写 3 个肯定句，再把它们分别改成否定句。"
  },
  "44": {
    t: "一般疑问句",
    goal: "会用 be、情态动词和 do/does/did 构成一般疑问句并作答。",
    p: [
      "be 动词提前：Are you a student? — Yes, I am. / No, I'm not.",
      "情态动词提前：Can you swim? — Yes, I can.",
      "实义动词借 do / does / did：Do you work here? Does she like tea? Did they come?",
      "回答用 Yes / No + 对应主语和助动词，不要用 Yes + 动词原形。"
    ],
    tb: [["be 提前", "Are you ready?"], ["情态动词提前", "Can he swim?"], ["do / does / did", "Do you like it? / Does she work? / Did they come?"]],
    ex: [
      ["Do you like English?", "你喜欢英语吗？"],
      ["Does she live here?", "她住在这里吗？"],
      ["Did they come yesterday?", "他们昨天来了吗？"]
    ],
    q: [
      ["___ you a student?", ["Do", "Are", "Is", "Does"], 1, "主语 you + be 动词用 Are。"],
      ["___ she like music?", ["Do", "Does", "Is", "Are"], 1, "实义动词 like，主语 she，用 Does。"],
      ["___ they come yesterday?", ["Do", "Does", "Did", "Are"], 2, "yesterday 表示过去，用 Did。"],
      ["___ you swim?", ["Can", "Do", "Are", "Does"], 0, "情态动词 can 直接提前。"],
      ["— Does he work here? — ___", ["Yes, he does.", "Yes, he is.", "Yes, he works.", "Yes, he do."], 0, "Does 提问用 does 回答。"],
      ["___ your father a teacher?", ["Do", "Does", "Is", "Are"], 2, "your father 是单数，be 动词用 Is。"]
    ],
    ls: [
      ["Do you like English?", "你喜欢英语吗？"],
      ["Does she live here?", "她住在这里吗？"],
      ["Are you ready?", "你准备好了吗？"]
    ],
    w: "把 3 个陈述句改成一般疑问句，并写出 Yes / No 回答。"
  },
  "45": {
    t: "特殊疑问句",
    goal: "会用 what / where / when / who / why / how 提问并回答。",
    p: [
      "结构：疑问词 + 一般疑问句语序；疑问词作主语时，后面直接用动词。",
      "what 问内容，where 问地点，when 问时间，who 问人，why 问原因，how 问方式或程度。",
      "实义动词：What do you do? Where does he live? When did they arrive?",
      "回答要给出具体信息，不能用 Yes / No。"
    ],
    tb: [["what", "What do you want?"], ["where", "Where do you live?"], ["when", "When does he get up?"], ["why", "Why are you late?"], ["how", "How do you go to school?"]],
    ex: [
      ["Where do you live?", "你住在哪里？"],
      ["When does he get up?", "他什么时候起床？"],
      ["How do you go to school?", "你怎么去上学？"]
    ],
    q: [
      ["___ do you live?", ["What", "Where", "When", "Who"], 1, "问地点用 where。"],
      ["___ does he get up?", ["What", "Where", "When", "Who"], 2, "问时间用 when。"],
      ["___ are you late?", ["What", "Where", "Why", "Who"], 2, "问原因用 why。"],
      ["___ is that man?", ["What", "Where", "When", "Who"], 3, "问人用 who。"],
      ["___ do you go to school? — By bike.", ["What", "How", "Why", "When"], 1, "问方式用 how。"],
      ["___ does she like?", ["What", "Where", "When", "How"], 0, "问喜欢的内容用 what。"]
    ],
    ls: [
      ["Where do you live?", "你住在哪里？"],
      ["When do you get up?", "你什么时候起床？"],
      ["Why are you late?", "你为什么迟到？"]
    ],
    w: "用 what / where / when 各写 1 个问句并回答。"
  },
  "47": {
    t: "现在进行时",
    goal: "用 am / is / are + doing 描述此刻正在发生的事。",
    p: [
      "结构：am / is / are + doing，表示此刻正在发生。",
      "主语 I 用 am，he / she / it 用 is，you / we / they 用 are。",
      "常见时间词：now、at the moment、look、listen。",
      "表示状态的动词一般不用进行时：know、like、want、believe。"
    ],
    tb: [["I", "I am reading."], ["he / she", "She is reading."], ["you / we / they", "They are reading."]],
    ex: [
      ["She is reading a book now.", "她现在正在看书。"],
      ["They are playing football now.", "他们现在正在踢足球。"],
      ["I am watching TV at the moment.", "我此刻正在看电视。"]
    ],
    q: [
      ["She ___ reading a book now.", ["is", "are", "am", "be"], 0, "主语 she，be 动词用 is。"],
      ["They ___ football now.", ["play", "plays", "are playing", "played"], 2, "now 表示正在进行，主语 they 用 are playing。"],
      ["I ___ TV at the moment.", ["watch", "am watching", "watched", "watches"], 1, "at the moment 表示此刻，主语 I 用 am watching。"],
      ["He ___ sleeping now.", ["isn't", "doesn't", "don't", "not"], 0, "进行时否定在 be 动词后加 not，isn't。"],
      ["___ you listening?", ["Do", "Are", "Is", "Does"], 1, "主语 you，进行时疑问用 Are。"],
      ["I ___ the answer.", ["am knowing", "know", "knowing", "knows"], 1, "know 表示状态，不用进行时。"]
    ],
    ls: [
      ["She is reading a book now.", "她现在正在看书。"],
      ["They are playing football now.", "他们现在正在踢足球。"],
      ["I am watching TV at the moment.", "我此刻正在看电视。"]
    ],
    w: "描述此刻你身边正在发生的 3 件事，用现在进行时。"
  },
  "46": {
    t: "过去进行时与综合应用",
    goal: "用 was / were + doing 描述过去某一时刻正在发生的事，并与一般过去时配合。",
    p: [
      "结构：was / were + doing，表示过去某一时刻正在进行。",
      "时间标志：at 8 last night、at that time、when he called。",
      "when + 一般过去时，主句常用过去进行时：I was reading when he called.",
      "while + 过去进行时，表示两个动作同时进行：She was cooking while I was reading."
    ],
    tb: [["过去进行", "I was watching TV at 8."], ["否定", "They weren't playing."], ["疑问", "Were you reading?"]],
    ex: [
      ["I was watching TV at eight last night.", "昨晚八点我正在看电视。"],
      ["They were playing football at five yesterday.", "他们昨天五点正在踢足球。"],
      ["She was reading when I called.", "我打电话时她正在看书。"]
    ],
    q: [
      ["I ___ TV at 8 last night.", ["watch", "watched", "was watching", "am watching"], 2, "过去某一时刻正在进行，用 was watching。"],
      ["They ___ football at five yesterday.", ["play", "played", "were playing", "are playing"], 2, "主语 they 用 were + doing。"],
      ["She ___ when the phone rang.", ["cooks", "cooked", "was cooking", "is cooking"], 2, "电话响时正在做饭，用过去进行时。"],
      ["We ___ homework at that time.", ["do", "did", "were doing", "are doing"], 2, "at that time 表示过去那一刻，用 were doing。"],
      ["He ___ his bike when it began to rain.", ["rides", "rode", "was riding", "is riding"], 2, "开始下雨时正在骑车，用过去进行时。"],
      ["While I ___ , my mother was cooking.", ["read", "reads", "was reading", "am reading"], 2, "while 引导的同时动作，用过去进行时。"]
    ],
    ls: [
      ["I was watching TV at eight last night.", "昨晚八点我正在看电视。"],
      ["They were playing football at five.", "他们五点正在踢足球。"],
      ["She was reading when I called.", "我打电话时她正在看书。"]
    ],
    w: "用过去进行时描述昨晚 8 点你和家人正在做什么，写 4 句。"
  }
};

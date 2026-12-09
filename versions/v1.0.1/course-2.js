/* 30 天英语基础重建 · 第 15–30 天 + 月末测试 */
window.COURSE_B = {
  days: {
    "15": {
      t: "主谓一致",
      goal: "让主语和谓语在人称与数上保持一致。",
      p: [
        "第三人称单数主语用单数谓语：He works. / She is.",
        "each、every、everyone、everybody 视为单数：Everyone is here.",
        "people 是复数，news 是不可数名词（单数）。",
        "there be 遵循就近原则：There is a pen and two books."
      ],
      ex: [["Everyone is here now.", "现在大家都到了。"], ["The news is very good today.", "今天这个消息很好。"]],
      q: [
        ["Everyone ___ here now.", ["is", "are", "be", "were"], 0, "everyone 视为单数，用 is。"],
        ["The news ___ good today.", ["is", "are", "were", "be"], 0, "news 是不可数名词，用 is。"],
        ["There ___ a pen and two books on the desk.", ["is", "are", "have", "has"], 0, "there be 就近原则，靠近 a pen 用 is。"]
      ],
      ls: [["Everyone is here now.", "现在大家都到了。"], ["The news is very good.", "这个消息很好。"]],
      w: "用 everyone、people、news 各写 1 句，注意主谓一致。"
    },
    "16": {
      t: "情态动词：can、could、should、must",
      goal: "用情态动词表达能力、许可、建议与义务。",
      p: [
        "can 表示能力或许可：I can swim. / Can I come in?",
        "could 表示委婉请求或过去能力：Could you help me?",
        "should 表示建议：You should rest.",
        "must 表示必须；mustn't 表示禁止；don't have to 表示不必。"
      ],
      tb: [["能力", "can / could"], ["建议", "should"], ["必须", "must"], ["禁止", "mustn't"]],
      ex: [["You should see a doctor.", "你应该去看医生。"], ["You mustn't smoke here.", "你不能在这里吸烟。"]],
      q: [
        ["You ___ see a doctor. You look ill.", ["should", "can", "mustn't", "need"], 0, "表示建议用 should。"],
        ["___ you help me, please?", ["Could", "Must", "Should", "May not"], 0, "礼貌请求用 Could。"],
        ["You ___ smoke here. It's not allowed.", ["mustn't", "needn't", "can", "should"], 0, "禁止做某事用 mustn't。"]
      ],
      ls: [["You should see a doctor.", "你应该去看医生。"], ["You mustn't smoke here.", "你不能在这里吸烟。"]],
      w: "用 can、should、must 各写 1 句，描述你的能力、建议和规则。"
    },
    "17": {
      t: "被动语态",
      goal: "理解\"be + 过去分词\"，能在合适场景使用被动。",
      p: [
        "结构：be + 过去分词，时态体现在 be 上。",
        "不知道或不必说明执行者时用被动：The room is cleaned every day.",
        "需要说明执行者时用 by：This book was written by him.",
        "常见错误：漏掉 be 动词，或过去分词写成原形。"
      ],
      tb: [["一般现在被动", "is cleaned"], ["一般过去被动", "was sent"], ["将来被动", "will be finished"]],
      ex: [["The room is cleaned every day.", "这个房间每天都被打扫。"], ["The letter was sent yesterday.", "信昨天寄出去了。"]],
      q: [
        ["The room ___ every day.", ["cleans", "is cleaned", "cleaned", "is cleaning"], 1, "房间被打扫，用被动 is cleaned。"],
        ["This book ___ by many students.", ["reads", "is read", "read", "reading"], 1, "书被人读，用被动 is read。"],
        ["The letter ___ yesterday.", ["sent", "was sent", "is sent", "sends"], 1, "过去时的被动用 was sent。"]
      ],
      ls: [["The room is cleaned every day.", "这个房间每天都被打扫。"], ["The letter was sent yesterday.", "信昨天寄出去了。"]],
      w: "把 3 个主动句改写成被动句（例如：They clean the room. → The room is cleaned.）。"
    },
    "18": {
      t: "There be 句型",
      goal: "用 there be 表达\"某处有某物\"，与 have 区分开。",
      p: [
        "There is + 单数/不可数；There are + 复数。",
        "否定：There isn't / There aren't；疑问：Is there...? / Are there...?",
        "there be 表示\"存在\"，have 表示\"拥有\"。",
        "就近原则：There is a book and two pens."
      ],
      ex: [["There is some water in the glass.", "杯子里有一些水。"], ["There are many people in the park.", "公园里有很多人。"]],
      q: [
        ["___ some water in the glass.", ["There is", "There are", "It is", "There have"], 0, "water 不可数，用 There is。"],
        ["___ many people in the park.", ["There is", "There are", "It has", "There have"], 1, "people 复数，用 There are。"],
        ["___ a book on the table?", ["Is there", "Are there", "There is", "Has there"], 0, "单数名词疑问用 Is there。"],
      ],
      ls: [["There is some water in the glass.", "杯子里有一些水。"], ["There are many people in the park.", "公园里有很多人。"]],
      w: "用 There is / There are 各写 2 句，描述你的房间。"
    },
    "19": {
      t: "比较级与最高级",
      goal: "正确构成比较级和最高级，表达比较关系。",
      p: [
        "单音节词加 -er/-est：taller, tallest；以 e 结尾加 -r/-st。",
        "多音节词用 more/most：more interesting, most interesting。",
        "不规则：good→better→best，bad→worse→worst，far→farther→farthest。",
        "比较用 than，最高级前加 the；同级比较用 as ... as。"
      ],
      tb: [["比较级", "taller than"], ["最高级", "the tallest"], ["同级", "as tall as"]],
      ex: [["This book is more interesting than that one.", "这本书比那本更有趣。"], ["She is the tallest student in our class.", "她是我们班最高的学生。"]],
      q: [
        ["This book is ___ than that one.", ["interesting", "more interesting", "most interesting", "interestinger"], 1, "多音节词比较级用 more。"],
        ["She is the ___ student in our class.", ["tall", "taller", "tallest", "more tall"], 2, "三者以上比较用最高级 tallest。"],
        ["Today is ___ than yesterday.", ["hot", "hotter", "hottest", "more hot"], 1, "单音节词比较级双写辅音加 er。"],
      ],
      ls: [["This book is more interesting than that one.", "这本书比那本更有趣。"], ["She is the tallest student in our class.", "她是我们班最高的学生。"]],
      w: "用比较级和最高级各写 2 句，比较你身边的物品或人。"
    },
    "20": {
      t: "动词不定式与动名词",
      goal: "记住常见动词后接 to do 还是 doing。",
      p: [
        "want、hope、decide、plan、need + to do。",
        "enjoy、finish、mind、practice、keep + doing。",
        "介词后一律用 doing：good at swimming。",
        "作主语时常用 doing：Reading is helpful."
      ],
      tb: [["+ to do", "want / hope / decide"], ["+ doing", "enjoy / finish / mind"]],
      ex: [["I want to learn English well.", "我想学好英语。"], ["She enjoys reading books.", "她喜欢读书。"]],
      q: [
        ["I want ___ English well.", ["learn", "to learn", "learning", "learned"], 1, "want 后接 to do。"],
        ["She enjoys ___ books.", ["read", "to read", "reading", "reads"], 2, "enjoy 后接 doing。"],
        ["He decided ___ home.", ["go", "to go", "going", "went"], 1, "decide 后接 to do。"]
      ],
      ls: [["I want to learn English well.", "我想学好英语。"], ["She enjoys reading books.", "她喜欢读书。"]],
      w: "用 want to、enjoy doing、good at doing 各写 1 句。"
    },
    "21": {
      t: "第 3 周复习与自测",
      goal: "综合巩固主谓一致、情态动词、被动、比较级与不定式。",
      p: [
        "主谓一致看主语形式与就近原则。",
        "情态动词后接动词原形，否定形式要分清 mustn't 与 don't have to。",
        "被动语态 = be + 过去分词。",
        "比较级/最高级与 to do / doing 的固定搭配。"
      ],
      ex: [["English is spoken all over the world.", "全世界都在说英语。"]],
      q: [
        ["Each student ___ a book.", ["have", "has", "are", "were"], 1, "each + 单数，用 has。"],
        ["You ___ finish it today. Take your time.", ["mustn't", "don't have to", "shouldn't", "can't"], 1, "表示\"不必\"用 don't have to。"],
        ["English ___ all over the world.", ["speaks", "is spoken", "spoke", "is speaking"], 1, "英语被说，用被动 is spoken。"],
        ["There ___ two chairs in the room.", ["is", "are", "has", "have"], 1, "two chairs 复数，用 are。"],
        ["He is the ___ boy in the team.", ["fast", "faster", "fastest", "more fast"], 2, "团队中比较用最高级 fastest。"]
      ],
      ls: [["English is spoken all over the world.", "全世界都在说英语。"], ["Each student has a book.", "每个学生都有一本书。"]],
      w: "整理本周错题，每题写一句正确的句子。"
    },
    "22": {
      t: "If 条件句",
      goal: "掌握零条件、第一条件和第二条件句的基本用法。",
      p: [
        "零条件（客观事实）：If you heat ice, it melts.",
        "第一条件（真实将来）：If it rains tomorrow, we will stay at home.（主将从现）",
        "第二条件（与现在事实相反）：If I were rich, I would travel the world.",
        "记住：if 从句中不用 will，用一般现在时表将来。"
      ],
      tb: [["零条件", "If + 现在时, 现在时"], ["第一条件", "If + 现在时, will + 动词原形"], ["第二条件", "If + 过去时, would + 动词原形"]],
      ex: [["If it rains tomorrow, we will stay at home.", "如果明天下雨，我们就待在家里。"], ["If I were you, I would take the job.", "如果我是你，我会接受这份工作。"]],
      q: [
        ["If it ___ tomorrow, we will stay at home.", ["rains", "will rain", "rained", "raining"], 0, "if 从句用一般现在时表将来。"],
        ["If I ___ rich, I would travel the world.", ["am", "was", "were", "be"], 2, "与现在事实相反的虚拟条件用 were。"],
        ["If you heat ice, it ___.", ["melts", "will melt", "melted", "melting"], 0, "客观事实用一般现在时。"]
      ],
      ls: [["If it rains tomorrow, we will stay at home.", "如果明天下雨，我们就待在家里。"], ["If I were you, I would take the job.", "如果我是你，我会接受这份工作。"]],
      w: "用第一条件句写 3 句关于你学习计划的句子。"
    },
    "23": {
      t: "连接词：because、although、when",
      goal: "用连接词把两个句子合成一个逻辑清晰的长句。",
      p: [
        "because 表原因；so 表结果，两者不连用。",
        "although 表让步，不能与 but 同时使用。",
        "when 表\"当……时\"，while 强调\"与此同时\"。",
        "连接词后接完整句子，注意标点。"
      ],
      tb: [["原因", "because"], ["让步", "although"], ["时间", "when / while"], ["结果", "so"]],
      ex: [["Although he was tired, he finished the work.", "虽然他累了，但他完成了工作。"], ["I stayed at home because it was raining.", "因为下雨，我待在家里。"]],
      q: [
        ["___ he was tired, he finished the work.", ["Although", "Because", "So", "But"], 0, "前后是让步关系，用 Although。"],
        ["I stayed at home ___ it was raining.", ["although", "because", "but", "so"], 1, "后句是原因，用 because。"],
        ["___ I was walking home, I met an old friend.", ["When", "Although", "Because", "If"], 0, "表示\"当……时\"用 When。"]
      ],
      ls: [["Although he was tired, he finished the work.", "虽然他累了，但他完成了工作。"], ["I stayed at home because it was raining.", "因为下雨，我待在家里。"]],
      w: "用 because、although、when 各写 1 个复合句。"
    },
    "24": {
      t: "简单定语从句",
      goal: "用 who/which/that/whose 修饰名词，把两个短句合成一句。",
      p: [
        "who 指人，which 指物，that 人或物都可（口语常用）。",
        "whose 表示所属关系：the girl whose father is a teacher。",
        "关系词紧跟被修饰的名词（先行词）。",
        "从句中缺少主语或宾语时，用关系代词。"
      ],
      ex: [["The man who lives next door is a doctor.", "住在隔壁的那个人是医生。"], ["This is the book which I bought yesterday.", "这就是我昨天买的那本书。"]],
      q: [
        ["The man ___ lives next door is a doctor.", ["which", "who", "whom", "what"], 1, "先行词是人，从句缺主语，用 who。"],
        ["This is the book ___ I bought yesterday.", ["who", "whose", "which", "what"], 2, "先行词是物，用 which。"],
        ["I know a girl ___ father is a teacher.", ["who", "which", "whose", "that"], 2, "表示\"她的父亲\"，用 whose。"]
      ],
      ls: [["The man who lives next door is a doctor.", "住在隔壁的那个人是医生。"], ["This is the book which I bought yesterday.", "这就是我昨天买的那本书。"]],
      w: "把 3 组短句用 who/which/whose 合成定语从句。"
    },
    "25": {
      t: "长句拆分与基础阅读",
      goal: "学会先找主谓、再拆修饰成分，读懂中等长度句子。",
      p: [
        "第一步找主干：谁 + 做了什么。",
        "第二步圈出从句和介词短语（in、with、because 等）。",
        "第三步处理生词：先猜词性，再猜意思。",
        "阅读时先看题目，再回原文定位。"
      ],
      rd: "Tom is a student in Beijing. He gets up at six every morning and runs for half an hour. After breakfast, he goes to school by bike. He likes English very much because he wants to travel around the world. After school, he usually plays basketball with his friends. In the evening, he does his homework and reads for twenty minutes.",
      ex: [["主干：He gets up ... and runs ...", "他起床……并跑步……"]],
      q: [
        ["What time does Tom get up?", ["At five.", "At six.", "At seven.", "At eight."], 1, "原文：He gets up at six every morning."],
        ["Why does Tom like English?", ["Because it is easy.", "Because he wants to travel around the world.", "Because his teacher is kind.", "Because his parents ask him to."], 1, "原文：because he wants to travel around the world."],
        ["He goes to school ___ bike.", ["by", "on", "in", "with"], 0, "固定搭配 by bike。"]
      ],
      ls: [["He gets up at six every morning.", "他每天早上六点起床。"], ["He wants to travel around the world.", "他想环游世界。"]],
      w: "用 3 句话概括上面的短文（Tom 的日常）。"
    },
    "26": {
      t: "综合语法强化",
      goal: "在混合语境中快速判断时态、语态与句型。",
      p: [
        "先判断时间与动作关系，再选时态。",
        "注意主语与谓语的数是否一致。",
        "看到\"被……\"先想被动语态。",
        "固定搭配要整体记忆：since/for、to do/doing。"
      ],
      ex: [["She has lived in Shanghai since 2019.", "她自 2019 年起住在上海。"]],
      q: [
        ["She ___ in Shanghai since 2019.", ["lives", "lived", "has lived", "is living"], 2, "since 2019 表示持续到现在，用现在完成时。"],
        ["The homework ___ by the students every day.", ["does", "is done", "did", "doing"], 1, "作业被做，用被动 is done。"],
        ["I'd like ___ some coffee.", ["have", "to have", "having", "had"], 1, "would like 后接 to do。"],
        ["There ___ a lot of information online.", ["are", "is", "have", "has"], 1, "information 不可数，用 is。"]
      ],
      ls: [["She has lived in Shanghai since 2019.", "她自 2019 年起住在上海。"], ["The homework is done every day.", "作业每天都被完成。"]],
      w: "重做本周错误最多的 3 道题，并写出判断理由。"
    },
    "27": {
      t: "写作训练：80 词短文",
      goal: "用\"主题句 + 支撑句 + 结尾\"结构写出一篇 80 词短文。",
      p: [
        "结构：第一句点明主题，中间 2–4 句举例子或说明，最后一句总结。",
        "连接词：first、then、after that、because、however、in a word。",
        "时态统一：写日常用一般现在时，写经历用一般过去时。",
        "检查清单：主谓一致、时态、拼写、连接词。"
      ],
      ex: [["In a word, a good plan makes my study easier.", "总之，好的计划让我的学习更轻松。"]],
      q: [
        ["写短文时，第一句最好用来说明什么？", ["举例子", "点明主题", "写结论", "提问"], 1, "第一句应点明主题，让读者知道文章要讲什么。"],
        ["选出更自然的连接词用法。", ["Because I was tired, so I went to bed.", "Because I was tired, I went to bed.", "I was tired, because so I went to bed.", "Although I was tired, but I went to bed."], 1, "because 与 so 不连用。"],
        ["短文结尾通常用来做什么？", ["引入新话题", "总结或表达看法", "重复标题", "列举数据"], 1, "结尾总结或表达看法。"]
      ],
      ls: [["In a word, a good plan makes my study easier.", "总之，好的计划让我的学习更轻松。"]],
      w: "以 My Study Plan 为题，写一篇约 80 词的短文，至少使用 2 个连接词。"
    },
    "28": {
      t: "第 4 周复习与自测",
      goal: "整合条件句、连接词、定语从句与综合语法。",
      p: [
        "If 从句用现在时表将来，主句用 will。",
        "定语从句关系词看先行词是人还是物。",
        "现在完成时常见搭配 already/yet/since/for。",
        "写作注意结构与连接词。"
      ],
      ex: [["If she studies harder, she will pass the exam.", "如果她更努力学习，就会通过考试。"]],
      q: [
        ["If she ___ harder, she will pass.", ["studies", "will study", "studied", "study"], 0, "if 从句用一般现在时。"],
        ["The boy ___ won the prize is my brother.", ["which", "who", "whose", "what"], 1, "先行词是人，用 who。"],
        ["I have ___ finished the report.", ["yet", "already", "ever", "never"], 1, "肯定句中\"已经\"用 already。"],
        ["There ___ some books and a pen on the desk.", ["is", "are", "has", "have"], 1, "就近原则靠近 books，用 are。"],
        ["He is used to ___ up early.", ["get", "getting", "got", "gets"], 1, "be used to 后接 doing。"],
        ["The letters ___ yesterday morning.", ["sent", "were sent", "are sent", "send"], 1, "过去被动用 were sent。"]
      ],
      ls: [["If she studies harder, she will pass the exam.", "如果她更努力学习，就会通过考试。"], ["The letters were sent yesterday.", "信昨天寄出去了。"]],
      w: "把本月所有写作练习通读一遍，挑一篇修改到 80 词以上。"
    },
    "29": {
      t: "月末综合测试",
      goal: "用 100 分制检验第一个月的语法、翻译、阅读、听力与写作。",
      special: "test"
    },
    "30": {
      t: "复盘与第二个月计划",
      goal: "根据测试结果找出薄弱环节，决定下个月的学习重点。",
      special: "review",
      p: [
        "测试低于 60 分：重做第 1–7 天，重点补时态与句型。",
        "60–79 分：重做错题对应章节，加强听力与写作。",
        "80 分以上：进入第二个月，开始短篇阅读与情景对话。",
        "无论分数如何，保持每天 10 个新词 + 到期复习的节奏。"
      ],
      w: "写 3 句话总结第一个月最大的收获和最难的地方。"
    }
  },

  test: {
    mcq: [
      ["She ___ to school by bike every day.", ["go", "goes", "going", "went"], 1, "一般现在时，三单用 goes。"],
      ["There ___ some water in the bottle.", ["is", "are", "have", "has"], 0, "water 不可数，用 is。"],
      ["I ___ my keys yesterday.", ["lose", "lost", "have lost", "losing"], 1, "yesterday 用一般过去时。"],
      ["He ___ to work by bus every day.", ["go", "goes", "going", "went"], 1, "every day 表示习惯，主语 he 用三单 goes。"],
      ["She ___ like coffee.", ["don't", "doesn't", "isn't", "not"], 1, "三单否定用 doesn't + 动词原形。"],
      ["___ you a student?", ["Do", "Are", "Is", "Does"], 1, "主语 you 的 be 动词用 Are。"],
      ["He ___ football every Sunday.", ["play", "plays", "played", "playing"], 1, "every Sunday 表示习惯，主语 he 用 plays。"],
      ["They ___ to the park yesterday.", ["go", "went", "will go", "going"], 1, "yesterday 表示过去，用 went。"],
      ["___ does he get up?", ["What", "Where", "When", "Who"], 2, "问时间用 When。"],
      ["You ___ smoke here. It's not allowed.", ["mustn't", "needn't", "can", "should"], 0, "禁止用 mustn't。"],
      ["___ you help me, please?", ["Could", "Must", "Should", "May not"], 0, "礼貌请求用 Could。"],
      ["They ___ football at five yesterday.", ["play", "played", "were playing", "are playing"], 2, "过去某时刻正在进行，用过去进行时。"],
      ["My mother ___ dinner now.", ["cooks", "cooked", "is cooking", "cook"], 2, "now 用现在进行时。"],
      ["I ___ TV at eight last night.", ["watch", "watched", "was watching", "am watching"], 2, "过去某一时刻正在进行，用过去进行时。"],
      ["There ___ two books on the desk.", ["is", "are", "has", "have"], 1, "two books 是复数，用 are。"],
      ["___ she live here?", ["Do", "Does", "Is", "Are"], 1, "实义动词 live，主语 she，用 Does。"],
      ["___ he was tired, he finished the work.", ["Although", "Because", "So", "But"], 0, "让步关系用 Although。"],
      ["My brother ___ two sisters.", ["have", "has", "having", "had"], 1, "主语 my brother 是单数，用 has。"],
      ["We ___ visit my grandmother next week.", ["are going to", "is going to", "was going to", "go to"], 0, "be going to 表计划，主语 we 用 are。"],
      ["There ___ a pen and two books on the desk.", ["is", "are", "have", "has"], 0, "there be 就近原则用 is。"]
    ],
    tr: [
      ["我每天七点起床。", "I get up at seven every day.", ["get up", "seven"]],
      ["她在一家公司工作。", "She works in a company.", ["works", "company"]],
      ["他们昨天去了公园。", "They went to the park yesterday.", ["went", "park"]],
      ["我们下周将要考试。", "We will have an exam next week.", ["will", "exam"]],
      ["他不喜欢咖啡。", "He doesn't like coffee.", ["doesn't", "coffee"]]
    ],
    read: {
      p: "Li Hua studies in a middle school in Beijing. Every morning he gets up at six thirty and goes to school by bike. His favourite subject is English, because he wants to travel around the world one day. After school, he usually plays basketball with his friends for an hour. In the evening, he does his homework and then reads for twenty minutes. On weekends, he helps his parents do housework. Last Sunday, his family went to the park and had a picnic. They had a great time.",
      q: [
        ["How does Li Hua go to school?", ["By bus.", "By bike.", "On foot.", "By car."], 1, "原文：goes to school by bike。"],
        ["Why does Li Hua like English?", ["It is easy.", "He wants to travel around the world.", "His teacher is kind.", "His parents ask him to."], 1, "原文：because he wants to travel around the world。"],
        ["What did his family do last Sunday?", ["Went shopping.", "Visited a museum.", "Went to the park and had a picnic.", "Stayed at home."], 2, "原文：went to the park and had a picnic。"],
        ["What does \"favourite\" mean?", ["讨厌的", "最喜欢的", "困难的", "普通的"], 1, "favourite 意为\"最喜欢的\"。"],
        ["How long does Li Hua read in the evening?", ["For ten minutes.", "For twenty minutes.", "For an hour.", "For two hours."], 1, "原文：then reads for twenty minutes。"]
      ]
    },
    listen: {
      ls: [
        ["I usually get up at six thirty.", "我通常六点半起床。"],
        ["My brother works in a hospital.", "我哥哥在一家医院工作。"],
        ["We are going to visit our grandparents this weekend.", "我们这个周末要去看望祖父母。"],
        ["She has lived in Shanghai for five years.", "她在上海住了五年。"],
        ["The meeting was cancelled yesterday.", "会议昨天被取消了。"]
      ],
      q: [
        ["What time does the speaker get up?", ["At six.", "At six thirty.", "At seven.", "At seven thirty."], 1, "听到：I usually get up at six thirty."],
        ["Where does the brother work?", ["In a school.", "In a hospital.", "In a bank.", "In a shop."], 1, "听到：My brother works in a hospital."],
        ["How long has she lived in Shanghai?", ["For two years.", "For three years.", "For five years.", "For ten years."], 2, "听到：She has lived in Shanghai for five years."],
        ["What are they going to do this weekend?", ["Visit grandparents.", "Go shopping.", "Play football.", "Stay at home."], 0, "听到：We are going to visit our grandparents this weekend."],
        ["What happened to the meeting?", ["It was cancelled.", "It was moved.", "It was long.", "It was interesting."], 0, "听到：The meeting was cancelled yesterday."]
      ]
    },
    write: {
      prompt: "以 My Day 为题，写 5–8 个英文句子（约 50 词），描述你一天的学习与生活安排。",
      min: 50,
      checks: ["至少 5 个完整句子", "用一般现在时描述日常", "至少使用 2 个时间表达或频率副词", "至少包含 1 个否定句或疑问句", "结尾有一句总结"]
    }
  }
};

/* LexiPath 六维能力测评题库
   字段说明：
   level  CEFR 等级（A1–C2），用于能力定位
   diff   独立题目难度 1–5，与 CEFR 分开管理
   topic  知识点，用于薄弱项统计与错题归类
   anchor 锚定题：每次测评固定出现，保证不同月份的分数可比较；
          非锚定题作为同难度替换题，避免短期内反复出现同一道题。
   语法 / 阅读 / 听力使用选择题；写作与口语为任务型测评。 */
window.SKILL_BANK = {
  /* ---------------- 语法 ---------------- */
  grammar: [
    /* A1 · diff 1 */
    { id: 'g-a1-1', level: 'A1', diff: 1, topic: 'be 动词', anchor: true, q: 'She ___ a teacher.', opts: ['is', 'are', 'do', 'does'], ans: 0, why: '主语 she 是第三人称单数，be 动词用 is。' },
    { id: 'g-a1-2', level: 'A1', diff: 1, topic: 'there be', anchor: false, q: 'There ___ two books on the desk.', opts: ['is', 'are', 'has', 'have'], ans: 1, why: 'two books 是复数，there be 用 are。' },
    { id: 'g-a1-3', level: 'A1', diff: 2, topic: '一般现在时', anchor: false, q: 'He ___ to school every day.', opts: ['go', 'goes', 'going', 'went'], ans: 1, why: 'every day 表示一般现在时，主语 he 用 goes。' },
    { id: 'g-a1-4', level: 'A1', diff: 2, topic: '物主代词', anchor: false, q: 'This is ___ book. (I)', opts: ['I', 'me', 'my', 'mine'], ans: 2, why: '修饰名词 book 要用形容词性物主代词 my。' },

    /* A2 · diff 2 */
    { id: 'g-a2-1', level: 'A2', diff: 2, topic: '一般过去时', anchor: true, q: 'We ___ to the park yesterday.', opts: ['go', 'goes', 'went', 'going'], ans: 2, why: 'yesterday 表示过去，用过去式 went。' },
    { id: 'g-a2-2', level: 'A2', diff: 2, topic: '比较级', anchor: false, q: 'This bag is ___ than that one.', opts: ['cheap', 'cheaper', 'cheapest', 'more cheap'], ans: 1, why: '单音节形容词比较级加 -er，后接 than。' },
    { id: 'g-a2-3', level: 'A2', diff: 2, topic: '情态动词', anchor: false, q: 'You look ill. You ___ see a doctor.', opts: ['should', 'can', 'mustn\'t', 'need'], ans: 0, why: '表示建议用 should。' },
    { id: 'g-a2-4', level: 'A2', diff: 2, topic: '不可数名词', anchor: false, q: 'There ___ some milk in the fridge.', opts: ['is', 'are', 'have', 'has'], ans: 0, why: 'milk 不可数，be 动词用 is。' },

    /* B1 · diff 3 */
    { id: 'g-b1-1', level: 'B1', diff: 3, topic: '现在完成时', anchor: true, q: 'She ___ here since 2020.', opts: ['works', 'worked', 'has worked', 'is working'], ans: 2, why: 'since 2020 是时间点，用现在完成时 has worked。' },
    { id: 'g-b1-2', level: 'B1', diff: 3, topic: '被动语态', anchor: false, q: 'The room ___ every day.', opts: ['cleans', 'is cleaned', 'cleaned', 'is cleaning'], ans: 1, why: '房间被打扫，用一般现在时被动 is cleaned。' },
    { id: 'g-b1-3', level: 'B1', diff: 3, topic: '定语从句', anchor: false, q: 'The man ___ lives next door is a doctor.', opts: ['which', 'who', 'whom', 'what'], ans: 1, why: '先行词是人且作从句主语，用 who。' },
    { id: 'g-b1-4', level: 'B1', diff: 3, topic: '条件句', anchor: false, q: 'If it ___ tomorrow, we will stay at home.', opts: ['rains', 'will rain', 'rained', 'raining'], ans: 0, why: 'if 条件句主将从现，从句用一般现在时。' },

    /* B2 · diff 4 */
    { id: 'g-b2-1', level: 'B2', diff: 4, topic: '虚拟语气', anchor: true, q: 'If I ___ you, I would take the job.', opts: ['am', 'was', 'were', 'be'], ans: 2, why: '与现在事实相反的虚拟语气，if I were you。' },
    { id: 'g-b2-2', level: 'B2', diff: 4, topic: '过去完成时', anchor: false, q: 'By the time we arrived, the film ___.', opts: ['started', 'had started', 'has started', 'starts'], ans: 1, why: '过去的过去用过去完成时 had started。' },
    { id: 'g-b2-3', level: 'B2', diff: 4, topic: '非谓语动词', anchor: false, q: 'She suggested ___ earlier.', opts: ['to leave', 'leaving', 'leave', 'left'], ans: 1, why: 'suggest 后接 doing，接 to do 是错误搭配。' },
    { id: 'g-b2-4', level: 'B2', diff: 4, topic: '倒装', anchor: false, q: 'Hardly ___ when the phone rang.', opts: ['I had sat down', 'had I sat down', 'I sat down', 'did I sat'], ans: 1, why: 'Hardly 置于句首时用部分倒装 had I sat down。' },

    /* C1 · diff 5 */
    { id: 'g-c1-1', level: 'C1', diff: 5, topic: '分词结构', anchor: true, q: '___ in 1990, the bridge is still in use.', opts: ['Built', 'Building', 'To build', 'Build'], ans: 0, why: '桥与 build 是被动关系，用过去分词 Built 作状语。' },
    { id: 'g-c1-2', level: 'C1', diff: 5, topic: '名词性从句', anchor: false, q: 'What surprised me ___ his calmness.', opts: ['was', 'were', 'is being', 'has been'], ans: 0, why: '主语从句 What surprised me 视为单数，用 was。' },
    { id: 'g-c1-3', level: 'C1', diff: 5, topic: '非限定从句', anchor: false, q: 'The results, ___ were published yesterday, show a clear trend.', opts: ['which', 'what', 'that', 'whose'], ans: 0, why: '非限定性定语从句指物用 which，不能用 that。' },
    { id: 'g-c1-4', level: 'C1', diff: 5, topic: '倒装', anchor: false, q: 'Not until he left ___ how much he mattered.', opts: ['did I realize', 'I realized', 'I had realized', 'had I realized'], ans: 0, why: 'Not until 置于句首，主句用部分倒装 did I realize。' },

    /* C2 · diff 5 */
    { id: 'g-c2-1', level: 'C2', diff: 5, topic: '固定句型', anchor: true, q: '___ had she spoken than the audience erupted.', opts: ['No sooner', 'Hardly', 'Scarcely', 'Only'], ans: 0, why: 'No sooner ... than 是固定搭配；Hardly/Scarcely 后接 when。' },
    { id: 'g-c2-2', level: 'C2', diff: 5, topic: '独立主格', anchor: false, q: 'The professor, ___ a great scholar, was also a kind man.', opts: ['being', 'been', 'be', 'to be'], ans: 0, why: 'being a great scholar 作补充说明，表示身份。' },
    { id: 'g-c2-3', level: 'C2', diff: 5, topic: '介词短语', anchor: false, q: '___ the weather, the event was a success.', opts: ['Considering', 'Considered', 'To consider', 'Consider'], ans: 0, why: 'Considering 意为“考虑到”，是固定的介词用法。' },
    { id: 'g-c2-4', level: 'C2', diff: 5, topic: '固定搭配', anchor: false, q: 'There is no point ___ about it now.', opts: ['to complain', 'complaining', 'complain', 'complained'], ans: 1, why: 'there is no point (in) doing sth 是固定搭配。' },

    /* 改错题：找出句子中错误的一项 */
    { id: 'g-fix-a2', level: 'A2', diff: 2, topic: '改错', anchor: false, type: '改错', q: '找出错误：She go to school by bike every day.', opts: ['She', 'go', 'to school', 'every day'], ans: 1, why: '主语 she 是第三人称单数，go 应改为 goes。' },
    { id: 'g-fix-b1', level: 'B1', diff: 3, topic: '改错', anchor: false, type: '改错', q: '找出错误：I have bought this book for three years.', opts: ['I', 'have bought', 'this book', 'for three years'], ans: 1, why: 'buy 是瞬间动词，不能与 for three years 连用，应改为 have had。' },
    { id: 'g-fix-b2', level: 'B2', diff: 4, topic: '改错', anchor: false, type: '改错', q: '找出错误：If I would have known, I would have called you.', opts: ['If', 'would have known', 'I would have called', 'you'], ans: 1, why: '与过去事实相反的虚拟条件句用 had known，不用 would have known。' },
    { id: 'g-fix-c1', level: 'C1', diff: 5, topic: '改错', anchor: false, type: '改错', q: '找出错误：The data suggests that the number of students have increased.', opts: ['suggests', 'that', 'the number of students', 'have increased'], ans: 3, why: 'the number of ... 作主语视为单数，应用 has increased。' }
  ],

  /* ---------------- 阅读 ---------------- */
  reading: [
    /* A1 */
    { id: 'r-a1-1', level: 'A1', diff: 1, topic: '细节理解', anchor: true, pid: 'r-a1',
      passage: 'Tom is a student in Beijing. He gets up at six thirty every morning and goes to school by bike. His favourite subject is English, because he wants to travel around the world. After school, he plays basketball with his friends. In the evening, he does his homework and reads for twenty minutes.',
      q: 'How does Tom go to school?', opts: ['By bus.', 'By bike.', 'On foot.', 'By car.'], ans: 1, why: '原文：goes to school by bike。' },
    { id: 'r-a1-2', level: 'A1', diff: 1, topic: '细节理解', anchor: true, pid: 'r-a1',
      passage: 'Tom is a student in Beijing. He gets up at six thirty every morning and goes to school by bike. His favourite subject is English, because he wants to travel around the world. After school, he plays basketball with his friends. In the evening, he does his homework and reads for twenty minutes.',
      q: 'What is Tom\'s favourite subject?', opts: ['English.', 'Maths.', 'Chinese.', 'PE.'], ans: 0, why: '原文：His favourite subject is English。' },
    { id: 'r-a1-3', level: 'A1', diff: 2, topic: '原因细节', anchor: false, pid: 'r-a1',
      passage: 'Tom is a student in Beijing. He gets up at six thirty every morning and goes to school by bike. His favourite subject is English, because he wants to travel around the world. After school, he plays basketball with his friends. In the evening, he does his homework and reads for twenty minutes.',
      q: 'Why does Tom like English?', opts: ['It is easy.', 'He wants to travel around the world.', 'His teacher is kind.', 'His parents ask him to.'], ans: 1, why: '原文：because he wants to travel around the world。' },
    { id: 'r-a1-4', level: 'A1', diff: 2, topic: '细节理解', anchor: false, pid: 'r-a1',
      passage: 'Tom is a student in Beijing. He gets up at six thirty every morning and goes to school by bike. His favourite subject is English, because he wants to travel around the world. After school, he plays basketball with his friends. In the evening, he does his homework and reads for twenty minutes.',
      q: 'What does Tom do after school?', opts: ['He reads.', 'He plays basketball.', 'He does his homework.', 'He goes home.'], ans: 1, why: '原文：After school, he plays basketball with his friends。' },

    /* A2 */
    { id: 'r-a2-1', level: 'A2', diff: 2, topic: '时间细节', anchor: true, pid: 'r-a2',
      passage: 'Last Saturday, Lily and her family went to the countryside. They left home at eight in the morning and arrived after an hour. The weather was sunny and warm. They had a picnic by the lake and took many photos. In the afternoon, they visited a small farm and saw some cows and sheep. Lily\'s little brother was afraid of the cows at first, but soon he began to feed them. They got home at six and felt tired but happy.',
      q: 'When did Lily\'s family leave home?', opts: ['At six.', 'At seven.', 'At eight.', 'At nine.'], ans: 2, why: '原文：They left home at eight in the morning。' },
    { id: 'r-a2-2', level: 'A2', diff: 2, topic: '天气细节', anchor: true, pid: 'r-a2',
      passage: 'Last Saturday, Lily and her family went to the countryside. They left home at eight in the morning and arrived after an hour. The weather was sunny and warm. They had a picnic by the lake and took many photos. In the afternoon, they visited a small farm and saw some cows and sheep. Lily\'s little brother was afraid of the cows at first, but soon he began to feed them. They got home at six and felt tired but happy.',
      q: 'What was the weather like?', opts: ['Rainy.', 'Cloudy.', 'Sunny and warm.', 'Cold.'], ans: 2, why: '原文：The weather was sunny and warm。' },
    { id: 'r-a2-3', level: 'A2', diff: 2, topic: '情绪细节', anchor: false, pid: 'r-a2',
      passage: 'Last Saturday, Lily and her family went to the countryside. They left home at eight in the morning and arrived after an hour. The weather was sunny and warm. They had a picnic by the lake and took many photos. In the afternoon, they visited a small farm and saw some cows and sheep. Lily\'s little brother was afraid of the cows at first, but soon he began to feed them. They got home at six and felt tired but happy.',
      q: 'How did Lily\'s brother feel about the cows at first?', opts: ['Excited.', 'Afraid.', 'Bored.', 'Angry.'], ans: 1, why: '原文：was afraid of the cows at first。' },
    { id: 'r-a2-4', level: 'A2', diff: 2, topic: '主旨大意', anchor: false, pid: 'r-a2',
      passage: 'Last Saturday, Lily and her family went to the countryside. They left home at eight in the morning and arrived after an hour. The weather was sunny and warm. They had a picnic by the lake and took many photos. In the afternoon, they visited a small farm and saw some cows and sheep. Lily\'s little brother was afraid of the cows at first, but soon he began to feed them. They got home at six and felt tired but happy.',
      q: 'What is the passage mainly about?', opts: ['A school day.', 'A family trip to the countryside.', 'A farm\'s animals.', 'Lily\'s homework.'], ans: 1, why: '全文围绕一次家庭乡村出游展开。' },

    /* B1 */
    { id: 'r-b1-1', level: 'B1', diff: 3, topic: '细节理解', anchor: true, pid: 'r-b1',
      passage: 'More and more people are learning English online. Unlike traditional classes, online courses allow learners to study at any time and anywhere. They can pause a video, replay a difficult part, or practise speaking with a computer program. However, online learning also has problems. Without a teacher nearby, some learners find it hard to stay focused, and they may give up after a few weeks. Experts suggest setting a clear goal and a fixed study time. They also advise learners to join a group so that they can encourage each other.',
      q: 'What advantage of online courses is mentioned?', opts: ['They are cheaper.', 'Learners can study at any time.', 'Lessons are longer.', 'There is no homework.'], ans: 1, why: '原文：allow learners to study at any time and anywhere。' },
    { id: 'r-b1-2', level: 'B1', diff: 3, topic: '词义猜测', anchor: true, pid: 'r-b1',
      passage: 'More and more people are learning English online. Unlike traditional classes, online courses allow learners to study at any time and anywhere. They can pause a video, replay a difficult part, or practise speaking with a computer program. However, online learning also has problems. Without a teacher nearby, some learners find it hard to stay focused, and they may give up after a few weeks. Experts suggest setting a clear goal and a fixed study time. They also advise learners to join a group so that they can encourage each other.',
      q: 'What does "stay focused" mean?', opts: ['保持专注', '保持安静', '保持联系', '保持健康'], ans: 0, why: 'focus 意为集中注意力，stay focused 即保持专注。' },
    { id: 'r-b1-3', level: 'B1', diff: 3, topic: '推理判断', anchor: false, pid: 'r-b1',
      passage: 'More and more people are learning English online. Unlike traditional classes, online courses allow learners to study at any time and anywhere. They can pause a video, replay a difficult part, or practise speaking with a computer program. However, online learning also has problems. Without a teacher nearby, some learners find it hard to stay focused, and they may give up after a few weeks. Experts suggest setting a clear goal and a fixed study time. They also advise learners to join a group so that they can encourage each other.',
      q: 'What problem may online learners have?', opts: ['They cannot find videos.', 'They may give up after a few weeks.', 'They have no computer.', 'They forget grammar.'], ans: 1, why: '原文：they may give up after a few weeks。' },
    { id: 'r-b1-4', level: 'B1', diff: 3, topic: '主旨大意', anchor: false, pid: 'r-b1',
      passage: 'More and more people are learning English online. Unlike traditional classes, online courses allow learners to study at any time and anywhere. They can pause a video, replay a difficult part, or practise speaking with a computer program. However, online learning also has problems. Without a teacher nearby, some learners find it hard to stay focused, and they may give up after a few weeks. Experts suggest setting a clear goal and a fixed study time. They also advise learners to join a group so that they can encourage each other.',
      q: 'What is the passage mainly about?', opts: ['How to teach online.', 'The benefits and problems of online learning.', 'The history of English.', 'Why teachers are important.'], ans: 1, why: '文章先讲优势，再讲问题，最后给出建议。' },

    /* B2 */
    { id: 'r-b2-1', level: 'B2', diff: 4, topic: '细节理解', anchor: true, pid: 'r-b2',
      passage: 'Remote work has become common in many companies. Employees enjoy saving time on commuting and having more control over their schedules. Some report that they can concentrate better at home. Managers, however, worry about teamwork and communication. When people do not meet in person, small problems may be ignored until they become serious. Many companies now try a mixed model: two or three days at home and the rest in the office. This seems to satisfy both sides, although it requires careful planning.',
      q: 'What do employees like about remote work?', opts: ['Free lunch.', 'Saving commuting time.', 'Longer holidays.', 'Fewer meetings.'], ans: 1, why: '原文：saving time on commuting。' },
    { id: 'r-b2-2', level: 'B2', diff: 4, topic: '细节理解', anchor: true, pid: 'r-b2',
      passage: 'Remote work has become common in many companies. Employees enjoy saving time on commuting and having more control over their schedules. Some report that they can concentrate better at home. Managers, however, worry about teamwork and communication. When people do not meet in person, small problems may be ignored until they become serious. Many companies now try a mixed model: two or three days at home and the rest in the office. This seems to satisfy both sides, although it requires careful planning.',
      q: 'What do managers worry about?', opts: ['Salary costs.', 'Teamwork and communication.', 'Office rent.', 'Customer service.'], ans: 1, why: '原文：Managers, however, worry about teamwork and communication。' },
    { id: 'r-b2-3', level: 'B2', diff: 4, topic: '词义猜测', anchor: false, pid: 'r-b2',
      passage: 'Remote work has become common in many companies. Employees enjoy saving time on commuting and having more control over their schedules. Some report that they can concentrate better at home. Managers, however, worry about teamwork and communication. When people do not meet in person, small problems may be ignored until they become serious. Many companies now try a mixed model: two or three days at home and the rest in the office. This seems to satisfy both sides, although it requires careful planning.',
      q: 'The word "mixed" is closest in meaning to?', opts: ['混合的', '严格的', '临时的', '昂贵的'], ans: 0, why: 'mixed model 指居家与到办公室混合的模式。' },
    { id: 'r-b2-4', level: 'B2', diff: 4, topic: '作者态度', anchor: false, pid: 'r-b2',
      passage: 'Remote work has become common in many companies. Employees enjoy saving time on commuting and having more control over their schedules. Some report that they can concentrate better at home. Managers, however, worry about teamwork and communication. When people do not meet in person, small problems may be ignored until they become serious. Many companies now try a mixed model: two or three days at home and the rest in the office. This seems to satisfy both sides, although it requires careful planning.',
      q: 'What is the author\'s attitude towards the mixed model?', opts: ['Completely against.', 'Generally positive.', 'Unclear.', 'Strongly doubtful.'], ans: 1, why: '原文：This seems to satisfy both sides，态度总体正面。' },

    /* C1 */
    { id: 'r-c1-1', level: 'C1', diff: 5, topic: '细节理解', anchor: true, pid: 'r-c1',
      passage: 'Urban green spaces are often praised for improving air quality and reducing stress. Recent studies, however, suggest that their benefits depend heavily on how they are designed and managed. A small park surrounded by busy roads may attract few visitors, while a well-connected network of paths can encourage walking and social contact. Researchers also warn that green spaces can raise house prices, pushing poorer residents away from the very areas that were improved. For planners, the challenge is therefore not simply to add more trees, but to ensure that green spaces remain accessible to everyone.',
      q: 'What determines the benefits of green spaces according to the passage?', opts: ['Their size.', 'Their design and management.', 'Their location only.', 'Their cost.'], ans: 1, why: '原文：depend heavily on how they are designed and managed。' },
    { id: 'r-c1-2', level: 'C1', diff: 5, topic: '词义猜测', anchor: true, pid: 'r-c1',
      passage: 'Urban green spaces are often praised for improving air quality and reducing stress. Recent studies, however, suggest that their benefits depend heavily on how they are designed and managed. A small park surrounded by busy roads may attract few visitors, while a well-connected network of paths can encourage walking and social contact. Researchers also warn that green spaces can raise house prices, pushing poorer residents away from the very areas that were improved. For planners, the challenge is therefore not simply to add more trees, but to ensure that green spaces remain accessible to everyone.',
      q: 'What does "accessible" mean?', opts: ['可接近的', '昂贵的', '拥挤的', '危险的'], ans: 0, why: 'accessible 意为容易到达、可使用的。' },
    { id: 'r-c1-3', level: 'C1', diff: 5, topic: '推理判断', anchor: false, pid: 'r-c1',
      passage: 'Urban green spaces are often praised for improving air quality and reducing stress. Recent studies, however, suggest that their benefits depend heavily on how they are designed and managed. A small park surrounded by busy roads may attract few visitors, while a well-connected network of paths can encourage walking and social contact. Researchers also warn that green spaces can raise house prices, pushing poorer residents away from the very areas that were improved. For planners, the challenge is therefore not simply to add more trees, but to ensure that green spaces remain accessible to everyone.',
      q: 'What problem may green spaces cause?', opts: ['Less walking.', 'Higher house prices.', 'More traffic.', 'Poor air.'], ans: 1, why: '原文：green spaces can raise house prices。' },
    { id: 'r-c1-4', level: 'C1', diff: 5, topic: '写作目的', anchor: false, pid: 'r-c1',
      passage: 'Urban green spaces are often praised for improving air quality and reducing stress. Recent studies, however, suggest that their benefits depend heavily on how they are designed and managed. A small park surrounded by busy roads may attract few visitors, while a well-connected network of paths can encourage walking and social contact. Researchers also warn that green spaces can raise house prices, pushing poorer residents away from the very areas that were improved. For planners, the challenge is therefore not simply to add more trees, but to ensure that green spaces remain accessible to everyone.',
      q: 'What is the main purpose of the passage?', opts: ['To praise city parks.', 'To discuss how green spaces should be planned.', 'To compare cities.', 'To criticize residents.'], ans: 1, why: '文章最后落在规划者应如何保证绿地公平可达。' },

    /* C2 */
    { id: 'r-c2-1', level: 'C2', diff: 5, topic: '观点理解', anchor: true, pid: 'r-c2',
      passage: 'The debate about artificial intelligence and creativity often assumes that machines either imitate human work or produce something entirely new. Both views miss a subtler point. What matters is not whether a machine can generate a surprising image or a convincing paragraph, but how such outputs change the way people create. When tools become collaborators, artists may spend less time on execution and more on judgement. This shift is neither good nor bad in itself; it depends on whether creators remain willing to question the suggestions they receive. The real risk is not that machines will replace imagination, but that we stop noticing when we have stopped imagining.',
      q: 'What is the author\'s view of the two common views?', opts: ['They are both correct.', 'They both miss an important point.', 'They are equally dangerous.', 'They cannot be tested.'], ans: 1, why: '原文：Both views miss a subtler point。' },
    { id: 'r-c2-2', level: 'C2', diff: 5, topic: '词义猜测', anchor: true, pid: 'r-c2',
      passage: 'The debate about artificial intelligence and creativity often assumes that machines either imitate human work or produce something entirely new. Both views miss a subtler point. What matters is not whether a machine can generate a surprising image or a convincing paragraph, but how such outputs change the way people create. When tools become collaborators, artists may spend less time on execution and more on judgement. This shift is neither good nor bad in itself; it depends on whether creators remain willing to question the suggestions they receive. The real risk is not that machines will replace imagination, but that we stop noticing when we have stopped imagining.',
      q: 'What does "subtler" mean?', opts: ['更微妙的', '更简单的', '更明显的', '更危险的'], ans: 0, why: 'subtle 意为细微、不易察觉的。' },
    { id: 'r-c2-3', level: 'C2', diff: 5, topic: '推理判断', anchor: false, pid: 'r-c2',
      passage: 'The debate about artificial intelligence and creativity often assumes that machines either imitate human work or produce something entirely new. Both views miss a subtler point. What matters is not whether a machine can generate a surprising image or a convincing paragraph, but how such outputs change the way people create. When tools become collaborators, artists may spend less time on execution and more on judgement. This shift is neither good nor bad in itself; it depends on whether creators remain willing to question the suggestions they receive. The real risk is not that machines will replace imagination, but that we stop noticing when we have stopped imagining.',
      q: 'According to the author, the real risk is that ___.', opts: ['machines become too creative', 'people stop questioning and imagining', 'machines replace artists', 'art becomes cheaper'], ans: 1, why: '原文：The real risk is ... that we stop noticing when we have stopped imagining。' },
    { id: 'r-c2-4', level: 'C2', diff: 5, topic: '语气态度', anchor: false, pid: 'r-c2',
      passage: 'The debate about artificial intelligence and creativity often assumes that machines either imitate human work or produce something entirely new. Both views miss a subtler point. What matters is not whether a machine can generate a surprising image or a convincing paragraph, but how such outputs change the way people create. When tools become collaborators, artists may spend less time on execution and more on judgement. This shift is neither good nor bad in itself; it depends on whether creators remain willing to question the suggestions they receive. The real risk is not that machines will replace imagination, but that we stop noticing when we have stopped imagining.',
      q: 'What is the tone of the passage?', opts: ['Reflective and cautious.', 'Excited and optimistic.', 'Angry and sarcastic.', 'Neutral and indifferent.'], ans: 0, why: '作者冷静分析并提醒风险，语气是反思而谨慎的。' }
  ],

  /* ---------------- 听力 ---------------- */
  listening: [
    /* A1 */
    { id: 'l-a1-1', level: 'A1', diff: 1, topic: '时间信息', anchor: true, audio: 'I usually get up at six thirty.', q: 'What time does the speaker get up?', opts: ['At six.', 'At six thirty.', 'At seven.', 'At seven thirty.'], ans: 1, why: '听到 six thirty。' },
    { id: 'l-a1-2', level: 'A1', diff: 1, topic: '地点信息', anchor: false, audio: 'My brother works in a hospital.', q: 'Where does the brother work?', opts: ['In a school.', 'In a hospital.', 'In a bank.', 'In a shop.'], ans: 1, why: '听到 in a hospital。' },
    { id: 'l-a1-3', level: 'A1', diff: 2, topic: '物品位置', anchor: false, audio: 'The keys are on the table near the window.', q: 'Where are the keys?', opts: ['On the table.', 'In the bag.', 'Under the bed.', 'On the chair.'], ans: 0, why: '听到 on the table。' },

    /* A2 */
    { id: 'l-a2-1', level: 'A2', diff: 2, topic: '时间信息', anchor: true, audio: 'We went to the park last Sunday.', q: 'When did they go to the park?', opts: ['Last Saturday.', 'Last Sunday.', 'This morning.', 'Next week.'], ans: 1, why: '听到 last Sunday。' },
    { id: 'l-a2-2', level: 'A2', diff: 2, topic: '数字信息', anchor: false, audio: 'She bought two tickets for the concert.', q: 'How many tickets did she buy?', opts: ['One.', 'Two.', 'Three.', 'Four.'], ans: 1, why: '听到 two tickets。' },
    { id: 'l-a2-3', level: 'A2', diff: 2, topic: '时间信息', anchor: false, audio: 'The meeting starts at nine fifteen.', q: 'When does the meeting start?', opts: ['At nine.', 'At nine fifteen.', 'At nine fifty.', 'At ten.'], ans: 1, why: '听到 nine fifteen。' },

    /* B1 */
    { id: 'l-b1-1', level: 'B1', diff: 3, topic: '细节信息', anchor: true, audio: 'The train to London leaves from platform three at half past eight.', q: 'Which platform does the train leave from?', opts: ['Platform one.', 'Platform two.', 'Platform three.', 'Platform eight.'], ans: 2, why: '听到 platform three。' },
    { id: 'l-b1-2', level: 'B1', diff: 3, topic: '时长信息', anchor: false, audio: 'I have been learning French for two years.', q: 'How long has the speaker been learning French?', opts: ['For one year.', 'For two years.', 'For three years.', 'For four years.'], ans: 1, why: '听到 for two years。' },
    { id: 'l-b1-3', level: 'B1', diff: 3, topic: '细节信息', anchor: false, audio: 'The museum is closed on Mondays.', q: 'When is the museum closed?', opts: ['On Sundays.', 'On Mondays.', 'On Fridays.', 'On weekends.'], ans: 1, why: '听到 closed on Mondays。' },

    /* B2 */
    { id: 'l-b2-1', level: 'B2', diff: 4, topic: '条件信息', anchor: true, audio: 'The company plans to launch the product in the second quarter, provided the tests go well.', q: 'What must happen before the product is launched?', opts: ['The price must fall.', 'The tests must go well.', 'A new manager must join.', 'The office must move.'], ans: 1, why: 'provided the tests go well 表示前提条件。' },
    { id: 'l-b2-2', level: 'B2', diff: 4, topic: '原因推断', anchor: false, audio: 'She would have attended the meeting if she had known about it earlier.', q: 'Why did she not attend the meeting?', opts: ['She was ill.', 'She did not know about it in time.', 'She was on holiday.', 'She forgot the time.'], ans: 1, why: 'if she had known about it earlier 表示她没提前知道。' },
    { id: 'l-b2-3', level: 'B2', diff: 4, topic: '趋势判断', anchor: false, audio: 'The report suggests that sales have declined slightly compared with last year.', q: 'What happened to sales?', opts: ['They rose sharply.', 'They fell slightly.', 'They stayed the same.', 'They doubled.'], ans: 1, why: 'declined slightly 意为略有下降。' },
    { id: 'l-b2-4', level: 'B2', diff: 4, topic: '态度推断', anchor: false, audio: 'While the initial results are promising, we should remain cautious until further data is available.', q: 'What is the speaker\'s attitude?', opts: ['Completely optimistic.', 'Cautiously optimistic.', 'Completely pessimistic.', 'Indifferent.'], ans: 1, why: 'promising 表示乐观，但 remain cautious 表示仍需谨慎。' },
    { id: 'l-b2-5', level: 'B2', diff: 4, topic: '细节理解', anchor: false, audio: 'The conference has been rescheduled from the 15th to the 22nd due to unforeseen circumstances.', q: 'When is the conference now?', opts: ['On the 15th.', 'On the 22nd.', 'Next month.', 'It has been canceled.'], ans: 1, why: 'rescheduled from the 15th to the 22nd 表示改到22号。' },
    { id: 'l-b2-6', level: 'B2', diff: 4, topic: '主旨理解', anchor: false, audio: 'Contrary to popular belief, the study indicates that moderate coffee consumption may actually have some health benefits.', q: 'What is the main point?', opts: ['Coffee is always bad for health.', 'Moderate coffee drinking might be beneficial.', 'Everyone should drink more coffee.', 'The study was inconclusive.'], ans: 1, why: 'contrary to popular belief 和 may actually have some health benefits 是主旨。' },
    { id: 'l-b2-7', level: 'B2', diff: 4, topic: '隐含意义', anchor: false, audio: 'Given the current economic climate, the management has decided to postpone the expansion plans indefinitely.', q: 'What does "indefinitely" imply?', opts: ['The plans will start next week.', 'The plans are canceled permanently.', 'The plans are delayed with no set date.', 'The plans will be revised soon.'], ans: 2, why: 'indefinitely 表示无限期推迟，没有确定日期。' },
    { id: 'l-b2-8', level: 'B2', diff: 4, topic: '对比信息', anchor: false, audio: 'The new model is not only more energy-efficient but also significantly cheaper than its predecessor.', q: 'How does the new model compare to the old one?', opts: ['More expensive and less efficient.', 'Cheaper but less efficient.', 'More efficient and more expensive.', 'More efficient and cheaper.'], ans: 3, why: 'not only more energy-efficient but also significantly cheaper 表示更高效且更便宜。' },

    /* C1 */
    { id: 'l-c1-1', level: 'C1', diff: 5, topic: '观点理解', anchor: true, audio: 'What the committee failed to consider was the long-term cost of the project.', q: 'What did the committee overlook?', opts: ['The project\'s long-term cost.', 'The project\'s start date.', 'The number of workers.', 'The design of the building.'], ans: 0, why: '听到 the long-term cost of the project。' },
    { id: 'l-c1-2', level: 'C1', diff: 5, topic: '虚拟推断', anchor: false, audio: 'Had the funding been approved, the research would have continued.', q: 'What happened to the research?', opts: ['It continued.', 'It stopped because funding was not approved.', 'It moved to another country.', 'It received more money.'], ans: 1, why: '虚拟条件句表示事实上资金未获批，研究没有继续。' },
    { id: 'l-c1-3', level: 'C1', diff: 5, topic: '态度判断', anchor: false, audio: 'The proposal is by no means perfect, but it is the best we have.', q: 'What is the speaker\'s attitude?', opts: ['Completely supportive.', 'Accepting but not fully satisfied.', 'Strongly opposed.', 'Totally indifferent.'], ans: 1, why: 'by no means perfect 表示并不完美，但仍是最好方案。' },

    /* C2 */
    { id: 'l-c2-1', level: 'C2', diff: 5, topic: '反应推断', anchor: true, audio: 'Scarcely had the announcement been made when criticism began to pour in.', q: 'What was the reaction to the announcement?', opts: ['People welcomed it.', 'Criticism came almost immediately.', 'Nobody noticed.', 'It was delayed.'], ans: 1, why: 'Scarcely ... when 表示刚一宣布就出现大量批评。' },
    { id: 'l-c2-2', level: 'C2', diff: 5, topic: '重点判断', anchor: false, audio: 'It is not so much the cost as the inconvenience that worries customers.', q: 'What worries customers most?', opts: ['The cost.', 'The inconvenience.', 'The design.', 'The service.'], ans: 1, why: 'not so much A as B 表示真正令人担心的是 B。' },
    { id: 'l-c2-3', level: 'C2', diff: 5, topic: '作者立场', anchor: false, audio: 'The author stops short of claiming that the policy caused the decline.', q: 'What does the author do?', opts: ['Claims the policy caused the decline.', 'Avoids saying the policy caused the decline.', 'Praises the policy strongly.', 'Denies the decline happened.'], ans: 1, why: 'stop short of claiming 表示没有直接断言因果。' }
  ],

  /* ---------------- 写作 ---------------- */
  writing: [
    { id: 'w-a1', level: 'A1', diff: 1, topic: '日常描述', anchor: true,
      prompt: '以 My Day 为题，用一般现在时写 5 句左右，介绍你一天的学习或生活安排。',
      min: 40, keys: ['I', 'every day', 'at'],
      checks: ['用一般现在时描述日常', '至少写了 3 个完整句子', '包含具体时间或频率表达'] },
    { id: 'w-a2', level: 'A2', diff: 2, topic: '经历描述', anchor: true,
      prompt: '写一段话描述你上周末做的一件事（约 60 词），用一般过去时说明时间、地点和感受。',
      min: 60, keys: ['last', 'went', 'because'],
      checks: ['用一般过去时叙述', '交代了时间和地点', '写了自己的感受'] },
    { id: 'w-b1', level: 'B1', diff: 3, topic: '书信写作', anchor: true,
      prompt: '给你的朋友写一封约 80 词的邮件，介绍你接下来的英语学习计划，并邀请他一起练习。',
      min: 80, keys: ['plan', 'will', 'together'],
      checks: ['有称呼和结尾', '说明了学习计划', '发出了邀请'] },
    { id: 'w-b2', level: 'B2', diff: 4, topic: '观点议论', anchor: true,
      prompt: '写一段约 100 词的短文，讨论远程办公的优点和缺点，并给出你的看法。',
      min: 100, keys: ['however', 'advantage', 'disadvantage'],
      checks: ['同时写了优点和缺点', '使用了连接词组织观点', '最后给出了明确看法'] },
    { id: 'w-c1', level: 'C1', diff: 5, topic: '评论写作', anchor: true,
      prompt: '写一段约 120 词的评论，讨论城市绿地对居民生活的影响，注意论证的逻辑与衔接。',
      min: 120, keys: ['benefit', 'however', 'therefore'],
      checks: ['提出了清晰的中心观点', '给出了至少两个理由或例子', '使用了恰当的衔接手段'] },
    { id: 'w-c2', level: 'C2', diff: 5, topic: '议论文写作', anchor: true,
      prompt: '写一篇约 150 词的议论文，讨论人工智能是否会削弱人的创造力，要求立场明确、论证充分。',
      min: 150, keys: ['creativity', 'on the one hand', 'conclusion'],
      checks: ['立场明确且贯穿全文', '考虑了反方观点', '有总结性的结论'] }
  ],

  /* ---------------- 口语 ---------------- */
  speaking: [
    { id: 's-a1', level: 'A1', diff: 1, topic: '自我介绍', anchor: true,
      prompt: '用 30 秒介绍你自己：名字、工作或学习、喜欢的一件事。',
      tips: ['用 I am ... / I like ... 开头', '每句尽量说完整', '不会的词可以换一种说法'],
      min: 40, sample: 'Hello, my name is ... I am a student. I like music and I study English every day.' },
    { id: 's-a2', level: 'A2', diff: 2, topic: '日常经历', anchor: true,
      prompt: '用 45 秒说说你上周末做了什么，至少使用 3 个过去式动词。',
      tips: ['先用 Last weekend ... 开头', '按时间顺序说', '结尾说一句感受'],
      min: 55, sample: 'Last weekend I went to the park with my friend. We walked around the lake and took photos. I felt very happy.' },
    { id: 's-b1', level: 'B1', diff: 3, topic: '计划表达', anchor: true,
      prompt: '用 1 分钟谈谈你未来一年的学习计划，说明目标、原因和具体做法。',
      tips: ['使用 I plan to / I am going to', '给出至少两个理由', '用 first / then / finally 组织'],
      min: 80, sample: 'In the next year, I plan to improve my English. First, I will study thirty minutes every day. Then I will ...' },
    { id: 's-b2', level: 'B2', diff: 4, topic: '观点陈述', anchor: true,
      prompt: '用 1 分钟谈谈线上学习和线下学习你更偏好哪一种，并说明理由。',
      tips: ['先给出明确立场', '用 however / because 连接理由', '用具体例子支撑'],
      min: 100, sample: 'I prefer ... because ... However, ... For example, ...' },
    { id: 's-c1', level: 'C1', diff: 5, topic: '抽象讨论', anchor: true,
      prompt: '用 1.5 分钟谈谈“科技让人更孤独还是更连接”，要求给出观点和例子。',
      tips: ['先界定问题', '从两个角度分析', '用 that is to say / in other words 解释'],
      min: 130, sample: 'Technology connects us in ways ... That is to say, ... On the other hand, ...' },
    { id: 's-c2', level: 'C2', diff: 5, topic: '思辨表达', anchor: true,
      prompt: '用 2 分钟讨论：如果机器可以完成大部分写作，人类还有必要学习写作吗？',
      tips: ['使用让步结构 even if / while', '区分工具与能力', '结尾给出有保留的结论'],
      min: 160, sample: 'Even if machines can produce fluent texts, ... While it is true that ..., ...' }
  ]
};

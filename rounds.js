(function (root) {
  'use strict';
  const ROUND_SIZE = 12;
  const ROUND_COUNT = 10;
  const categories = {
    care: {label: '辅助', paths: ['renewal', 'stars', 'time'], note: '你愿意让出自己的时间和机会，替具体的人减轻负担。'},
    risk: {label: '战斗', paths: ['flame', 'frost', 'thunder'], note: '遇到可以退出的挑战，你仍愿意亲自下场，承担自己选择的输赢。'},
    dark: {label: '暗系', paths: ['death', 'shadow', 'dream', 'mirror'], note: '在不同故事中，你都曾用对方不知道的信息或不愿承担的代价，换取自己的优势。'},
    special: {label: '特殊', paths: ['fate', 'pledge'], note: '你对可以验证的预判、可以兑现的约定表现出持续兴趣。'}
  };
  const styles = [
    {name: '观测', note: '你愿意花时间核对证据，再决定如何使用能力。', scene: '这一轮，你经常先把现场细节对上，再采取行动。'},
    {name: '应变', note: '原本的路走不通时，你善于留下替换方案。', scene: '这一轮，你更常换一种做法，给事情留下转圜。'},
    {name: '护持', note: '你会优先照应受影响的人，也尊重他们自己的选择。', scene: '这一轮，你经常先给当事人留出说话或退出的余地。'},
    {name: '破局', note: '碰到僵局，你愿意亲自试出下一步。', scene: '这一轮，你常常是那个率先作出决定、承担后果的人。'}
  ];
  // Positive evidence records an observable choice; neutral options carry no moral penalty.
  const intake = [
    ['终点前的岔路','公会越野赛快到终点，一位新人扭了脚，还能慢慢走。旁边有值守员，北坡则是今天新开的计时挑战。你接下来会怎么做？',[
      ['陪新人走完最后这段路，今天自己的名次就算了。',{care:2}],
      ['告诉值守员伤者的位置，再去跑北坡，试试自己的本事。',{risk:2}],
      ['问他要不要拐杖。需要的话，我跑去前方驿站租一根再折返，可能赶不上完赛。',{care:2,risk:1}],
      ['陪他等到值守员接手，再沿熟悉的路线跑完比赛。',{care:1}]]],
    ['市集选摊','你和另一位学徒明天第一次各自出摊。你上周看过铺，知道正门热闹，拐角候车的人却更常买东西。他来问你，两个空位都还能申请。你会怎么答？',[
      ['告诉他拐角的实际销量，也说清自己准备申请那里。',{care:1}],
      ['请他等我递完自己的申请，再来交流选位经验。',{}],
      ['给他看正门最拥挤时的照片，等他选了正门，我再申请拐角。',{dark:2}],
      ['提议各付一半摊费，午间交换位置，先说好费用和换位时间。',{special:2}]]],
    ['没人知道是谁做的','展览收场，你提前做完了活。还有二十只灯需要重新标价。今晚帮忙不记工时，也没人知道是谁做的。离跟朋友约好的夜市只剩四十分钟。你会怎么安排？',[
      ['按约出门，留张条子，写清还有多少只灯。',{}],
      ['给朋友带个信，把灯全标完，夜市能赶上多少算多少。',{care:2}],
      ['先标十只，再按约出门，早班同伴还能赶在开门前做完。',{care:1}],
      ['问早班同伴哪一箱最费时间，先把那箱做完再走。',{care:2}]]],
    ['旧星塔开放日','测绘作业已经交齐。四项活动都由公会带队，安全条件相同，也没有学分。你想把自由活动的一小时花在哪里？',[
      ['走今天首次开放的悬廊，亲自试试那段陌生的路。',{risk:1}],
      ['再走一回熟悉的塔顶步道，把上次错过的港景看够。',{}],
      ['对照两期潮图，写下明早船会靠哪岸，明天再来核对。',{special:2}],
      ['找比自己略强的对手比一场，看看临场判断管不管用。',{risk:2}]]],
    ['名册少了一个人','公会名册上的壁画只署了你的名，搭档还不知道。现在补签可能错过初评，今晚你能找登记员一趟。你会怎么做？',[
      ['把名册原样发给搭档，告诉他得失，一起决定。',{care:2}],
      ['请登记员先把两人姓名都写上展牌，评奖按正式流程走。',{care:1,special:1}],
      ['告诉搭档“登记都妥了”，先用一人署名参加初评，领奖后再补他的名字。',{dark:2}],
      ['问登记员能否用两人来往的画稿暂时代替签字，在截止前确认答复。',{special:2}]]],
    ['渡口换班','过去三天总有一班船迟到，旅客常在风里白等。两位船主今天都在场，离你交班只剩十分钟。你会先做什么？',[
      ['把等得最久的人带进屋，给下一班留下他们的去向。',{care:2}],
      ['对照三天靠岸记录，说出明天最可能迟到的那班，交给下一班验证。',{special:2}],
      ['与两位船主约好，谁先发现晚点谁就挂旗；让接班人也确认看得见。',{special:2}],
      ['抄好两艘船的实际到离时间，按时交接。',{}]]],
    ['空出来的头牌','巡演只剩一个特别演出的名额。对手与你同分，最终用谁由导演决定。你听说剧院还接受临时加试，今晚你会怎么做？',[
      ['挑战一段没上过台的新节目，加试输掉我也认。',{risk:2}],
      ['把双方都签过的选角约定翻出来，问导演加试结果是否算数。',{special:2}],
      ['明知对手只缺一小节，我让导演以为他整支曲子都不熟，替自己争机会。',{dark:2}],
      ['照平常把自己的节目演好，让导演按原来的表现来选。',{}]]],
    ['雾中接力','地图公会招募志愿者，四份差事都算一天报酬。你和新搭档同时看中最后一只导航盘。取盘之前，你会怎么安排？',[
      ['把盘留给第一次来的搭档，自己带纸图多走一段。',{care:2}],
      ['报名独自走还没人完成的加赛支线，由我承担退出的损失。',{risk:2}],
      ['拿这几天的雾向先作一次预报，留封信给返程的人核对。',{special:2}],
      ['我知道明天还有盘，却让搭档以为只剩一个，借机逼他接受由我分配全部报酬。',{dark:2}]]]
  ];
  // A bounded ninth question compares the competing motives before the three vocational questions.
  const motiveChoices = {
    care: ['陪手伤的装订工做完当天的交接，他今晚能按时去接孩子。','替刚搬来的住户挨家认门，把原本用来逛街的时间让出来。'],
    risk: ['参加临时组建的夜航接力，成败都记在自己的参赛簿上。','选没人试过的新赛道，由自己承担超时没有积分的风险。'],
    special: ['根据历次封桥记录预测今晚的封桥时刻，把猜测交给值班人核验。','召集借灯的几家订好轮用与赔付的办法，请每家确认都愿意。'],
    dark: ['有意略掉大家关心的限制，用这张申请表先锁定只对自己有利的条件。','把别人的提议只署上自己的名字，赶在原作者回家前交给评委。']
  };
  // Each row contains its own four choices. In a category, every vocation can earn a
  // full point on every item. Extra options rotate the meaning of the fourth slot.
  const branches = {
    care: [
      ['雨夜宿营','一群旅客错过渡船，全员安全，今夜留宿临时营地。别人能接下剩余工作，你最愿意负责哪一项？',[
        ['陪晕船的老人缓过来，按他平常的习惯准备饮食。','renewal'],['认清黑暗中的便道，给晚到的家庭带一趟路。','stars'],['拆分煮饭和铺床的顺序，让早班旅客多睡半小时。','time'],['把磨破脚的旅客接到医帐，留下陪他做完照护。','renewal']]],
      ['迟到的新生','开学第一周，你可以留一个午休给错过报到的新生。他们困难各不同，你想接哪份差事？',[
        ['去药房帮一名同学取他平常用的东西，等他恢复精神再上课。','renewal'],['沿校园最难找的门走一遍，把走失的人带去教室。','stars'],['重排三场手续的时段，为赶末班车的人凑出空档。','time'],['到岔路口接外地同学，画一份能自己找回宿舍的图。','stars']]],
      ['码头晚班','渡轮进港，码头向你借半个班。哪一件事情交到你手上最合适？',[
        ['把受凉的船员带进暖屋，照看他，直到替班的医官赶到。','renewal'],['在岔开的栈桥间引路，让刚下船的人不走回头路。','stars'],['接手轮换表，设法让两班工人都赶上最后一班车。','time'],['把只够用一小时的吊机时间拆开，先替赶潮的小船卸货。','time']]]
    ],
    risk: [
      ['擂台练习','公会擂台给了你一次加赛机会，输赢都由自己承担。你想选哪种赛制？',[
        ['只发一套基础工具，允许选手在场内临时改造器材。','flame'],['双方看得到脚印，谁先预判对手三次换位谁赢。','frost'],['起跑令只响一次，选手要在第一轮抢到空着的赛门。','thunder'],['可在每局间重做自己的器材，用新设计打下一局。','flame']]],
      ['雪线试赛','赛道将在一小时后重新打开。大家可任选一种准备，你会选哪项？',[
        ['借工坊的台面，把自己的滑板改到更适合冰面。','flame'],['绕场读旧雪痕，挑一处能等对手露出破绽的弯道。','frost'],['反复练发令后的第一次转向，争取领先半步。','thunder'],['守在容易变滑的阴坡，看清哪一条线能封住对手的赶超。','frost']]],
      ['公会对练','决胜局中对手临时换了打法，你还有一次主动选择的机会。你更愿意怎样争胜？',[
        ['调整手中器械，把自己原本的不顺手变成新招。','flame'],['让出眼前的一分，引对手走进你熟悉的狭窄赛段。','frost'],['趁对手还没站定，抢先用刚练熟的短招得分。','thunder'],['赌对手下一步会迟疑，听见信号就把速度提到最高。','thunder']]]
    ],
    dark: [
      ['迟来的道歉','曾经抢过你功劳的搭档来请求重新组队。组队能争取双倍展位，你负责谈条件。你最可能怎么做？',[
        ['我早已决定答应，仍让他多等一个晚上，让他记住当初我是什么滋味。','death'],['答应前悄悄翻他落在桌上的私人手账，确认他还对别人说过什么。','shadow'],['把我想要的分工说成公会的惯例，省得他提别的办法。','dream'],['请他在这次展牌上把两人的作品分开署名，拿各自的本事说话。','mirror']]],
      ['被错寄的私信','你在为工坊争取常设摊位。竞争工坊误把一封商谈私信放进你的信箱，信封没拆，对方已经来问。你会怎么处理？',[
        ['告诉他找到了，却让他跑两趟再还，借这次机会给曾经小瞧我的人一点教训。','death'],['直接归还原封的信，同时从公开投标记录查他们报过的价格。','shadow'],['声称信箱的钥匙在同伴手里，要他先接受我定的会面条件才安排归还。','dream'],['听他提到还没公开的宣传口号，赶在归还信件前把这句话挂到我摊上。','mirror']]],
      ['交接当天','你准备离开一间带了三个月的工作室。接班人要拿到钥匙才能在庆典前完工。你也希望以后还被请回来。你会怎样交接？',[
        ['把钥匙交给他，请负责人写清接手时间，让双方从今天起各担各的责任。','death'],['留下一把没登记的备用钥匙，方便我回头查他们究竟怎么评价我。','shadow'],['只交一半工序，另外一半始终由我安排，让下一班离不开我的指挥。','dream'],['要求庆典继续只挂我的名牌，才肯把最后一只工具柜打开给他。','mirror']]]
    ],
    special: [
      ['河上的两家灯塔','两家灯塔轮值时总会漏掉一晚。你可以留下半天，打算交付怎样一份结果？',[
        ['用一年记录推算下一次空档，把日期封好等后来验证。','fate'],['请两家说清交接条件，签下谁最后熄灯、谁首先点灯的约定。','pledge'],['押一个最可能出错的轮次，亲自到场看预判能否应验。','fate'],['见证两家交换备用灯，记下使用条件与归还期限。','pledge']]],
      ['遗失的货箱','两艘商船都说货箱不在自己船上。委托人允许你任选一种调查工作。你接哪一项？',[
        ['按潮汐推断哪处货栈先收到箱子，次日提前去等。','fate'],['分别确认双方何时承担保管责任，让双方在同一份记录下签名。','pledge'],['拆开三种可能的运送经过，预先写下哪条最有希望找到箱子。','fate'],['主持交接听证，把各自亲眼看见和愿意担保的事记清。','pledge']]],
      ['新航季','两位船长打算一起开新航线，临行前各请你留一样东西。哪件最像你的手笔？',[
        ['一封写着头一次延误何时发生的封缄信。','fate'],['一张列明搁浅时由谁决定返航的联署航约。','pledge'],['一册预先写下好坏征兆、可在航后逐条核验的日志。','fate'],['一页双方都能退出、也都愿意履行的分账规则。','pledge']]]
    ]
  };
  function rotate(options, offset) {
    const shift = ((offset % options.length) + options.length) % options.length;
    return options.slice(shift).concat(options.slice(0, shift));
  }
  const intakeQuestions = intake.map(([scene, question, options], index) => ({
    scene, question, options: rotate(options.map(([text, weights]) => ({text, weights})), [3,2,0,3,0,0,3,2][index])
  }));
  const classKeys = Object.keys(categories);
  const ceiling = Object.fromEntries(classKeys.map(key => [key, intakeQuestions.reduce((sum, question) =>
    sum + Math.max(...question.options.map(option => option.weights[key] || 0)), 0)]));
  const categoryRow = key => ({key, sum: 0, hits: 0, score: 0});
  function evidence(answers) {
    const stats = Object.fromEntries(classKeys.map(key => [key, categoryRow(key)]));
    intakeQuestions.forEach((question, index) => {
      const option = question.options[answers[index]];
      if (!option) return;
      for (const [key, weight] of Object.entries(option.weights)) {
        stats[key].sum += weight;
        stats[key].hits++;
      }
    });
    for (const row of Object.values(stats)) row.score = row.sum / ceiling[row.key];
    return Object.values(stats).filter(row => row.key !== 'dark' || row.hits >= 2)
      .sort((a, b) => b.score - a.score || b.hits - a.hits);
  }
  function preferenceQuestion(answers) {
    const ranked = evidence(answers);
    const near = ranked.filter(row => ranked[0].score - row.score <= 0.16 + 1e-9);
    const contenders = near.length < 2 ? ranked.slice(0, 2) : near;
    const options = [];
    for (let n = 0; n < 4; n++) {
      const key = contenders[n % contenders.length].key;
      const text = motiveChoices[key][Math.floor(n / contenders.length)];
      options.push({text, value:key});
    }
    return {scene:'暮钟前的一小时', question:'今天没有指定轮值，以下几件事分别有人负责。若能再挑一件亲自参与，你想把最后一小时花在哪里？', options:rotate(options, (answers[1] || 0) + (answers[6] || 0))};
  }
  function categoryResult(answers) {
    const ranked = evidence(answers);
    const preferred = preferenceQuestion(answers).options[answers[8]]?.value;
    const chosen = ranked.find(row => row.key === preferred && ranked[0].score - row.score <= 0.16 + 1e-9) || ranked[0];
    const secondary = ranked.find(row => row !== chosen && row.hits > 0 && Math.abs(row.score - chosen.score) <= 0.16 + 1e-9);
    return {category:chosen.key, secondary:secondary?.key || null, evidenceCount:chosen.hits};
  }
  function branchQuestion(key, stage) {
    const [scene, question, choices] = branches[key][stage];
    return {scene, question, options:rotate(choices.map(([text,value]) => ({text,value})), [1,3,2][stage])};
  }
  const opening = [...intakeQuestions, preferenceQuestion([]), ...branches.care.map((_,i) => branchQuestion('care',i))];
  const rounds = [{title:'初次共鸣', intro:'按你平时最可能采取的行动选择。前 9 题辨别类别，最后 3 题随你的选择变化。', questions:opening},
    ...root.ASCENSION_CHAPTERS.map(([title, intro, rows], chapter) => ({title,intro,
      questions:rows.map(([scene,question,...options], index) => ({
        scene, question, options:rotate(options.map((text,value) => ({text,value})), (index + chapter) % 4)
      }))
    }))];
  function getQuestion(round, index, answers = []) {
    if (round === 0 && index === 8) return preferenceQuestion(answers);
    if (round === 0 && index >= 9) return branchQuestion(categoryResult(answers).category, index - 9);
    return rounds[round].questions[index];
  }
  function validate(answers) {
    if (!Array.isArray(answers) || answers.length !== ROUND_SIZE || !Array.from(answers).every(v => Number.isInteger(v) && v >= 0 && v < 4)) {
      throw new Error('必须完成本轮 12 题。');
    }
  }
  function getAssessment(answers) {
    validate(answers);
    const {category, secondary, evidenceCount} = categoryResult(answers);
    const picks = branches[category].map((_, i) => branchQuestion(category,i).options[answers[9+i]].value);
    const votes = Object.fromEntries(categories[category].paths.map(key => [key, 0]));
    for (const key of picks) votes[key]++;
    const top = Math.max(...Object.values(votes));
    // If the three practical preferences differ, the final, direct vocational choice decides.
    const pathKey = picks.slice().reverse().find(key => votes[key] === top);
    const categoryLabel = categories[category].label;
    const secondaryLabel = secondary ? categories[secondary].label : null;
    const note = '本次故事偏向' + categoryLabel + '类。' + (evidenceCount < 2 ? '前几次选择的倾向较接近，最后的值班选择帮助确定了方向。' : categories[category].note) +
      (secondaryLabel ? '你的选择也带有' + secondaryLabel + '类倾向。' : '') +
      '职业根据最后三次情境中的取舍确定。';
    return {category, categoryLabel, secondary, secondaryLabel, pathKey, note};
  }
  function getPath(answers) { return root.PATHS.find(path => path.key === getAssessment(answers).pathKey); }
  function styleCounts(round, answers) {
    validate(answers);
    const counts = styles.map(() => 0);
    for (const [index, answer] of answers.entries()) counts[rounds[round].questions[index].options[answer].value]++;
    return counts;
  }
  function scoreRound(round, answers) {
    if (round === 0) return getAssessment(answers).pathKey;
    const counts = styleCounts(round, answers);
    const best = Math.max(...counts);
    return answers.map((answer, i) => rounds[round].questions[i].options[answer].value).reverse().find(value => counts[value] === best);
  }
  function classify(completed) {
    const totals = styles.map(() => 0);
    for (let round = 1; round < completed.length; round++) {
      styleCounts(round, completed[round]).forEach((count,i) => { totals[i] += count; });
    }
    if (!totals.some(Boolean)) return [];
    return styles.filter((_,i) => totals[i] === Math.max(...totals));
  }
  root.ASCENSION = {ROUND_COUNT, ROUND_SIZE, rounds, styles, getQuestion, getAssessment, getPath, scoreRound, classify};
})(typeof window === 'undefined' ? globalThis : window);

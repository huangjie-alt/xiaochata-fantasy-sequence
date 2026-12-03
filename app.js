(function () {
  'use strict';
  const { ROUND_SIZE, ROUND_COUNT, rounds, getPath, scoreRound, classify, styles } = window.ASCENSION;
  const KEY = 'xiaochata-fantasy-ascension-v5';
  const $ = (id) => document.getElementById(id);
  const blank = () => ({ completed: [], answers: Array(ROUND_SIZE).fill(null), index: 0, atResult: false });
  const isAnswer = (value) => Number.isInteger(value) && value >= 0 && value < 4;
  let state = load();
  let toastTimeout;
  let resultArtRun = 0;
  let posterZoomed = false;

  function load() {
    try {
      const value = JSON.parse(localStorage.getItem(KEY));
      if (value && Array.isArray(value.completed) && value.completed.length <= ROUND_COUNT
        && value.completed.every(answers => Array.isArray(answers) && answers.length === ROUND_SIZE && answers.every(isAnswer))
        && Array.isArray(value.answers) && value.answers.length === ROUND_SIZE
        && value.answers.every(answer => answer === null || isAnswer(answer))
        && Number.isInteger(value.index) && value.index >= 0 && value.index < ROUND_SIZE
        && typeof value.atResult === 'boolean' && (!value.atResult || value.completed.length > 0)
        && (value.atResult || value.completed.length < ROUND_COUNT)) return value;
    } catch { /* Storage can be unavailable in private browsing. */ }
    return blank();
  }
  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* The quiz still works in memory. */ }
  }
  function show(screen, focusedId) {
    for (const id of ['home', 'quiz', 'result']) {
      $(id).hidden = screen !== id;
      $(id).classList.toggle('hidden', screen !== id);
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (focusedId) $(focusedId).focus({ preventScroll: true });
  }
  function toast(message) {
    $('toast').textContent = message;
    $('toast').classList.add('show');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => $('toast').classList.remove('show'), 3000);
  }
  function renderHome() {
    const count = state.completed.length;
    const hasProgress = count > 0 || state.answers.some(isAnswer);
    $('start').textContent = hasProgress ? (state.atResult ? '返回我的序列档案' : '继续答题') : '进入异界';
    $('home-progress').textContent = hasProgress
      ? '已保存本机进度 · 已结算 ' + count + ' / 10 轮'
      : '全程最多 120 题 · 序列 0 解锁完整路径档案';
    show('home', 'start');
  }
  function updateProgress() {
    const answered = state.answers.filter(isAnswer).length;
    const percentage = Math.round(answered / ROUND_SIZE * 100) + '%';
    $('progress-percent').textContent = percentage;
    $('progress-fill').style.width = percentage;
    $('progress').setAttribute('aria-valuenow', String(answered));
    $('next').disabled = !isAnswer(state.answers[state.index]);
  }
  function renderQuestion() {
    const round = state.completed.length;
    const chapter = rounds[round];
    const question = chapter.questions[state.index];
    const path = round > 0 ? getPath(state.completed[0]) : null;
    $('chapter').textContent = '第 ' + (round + 1) + ' / 10 轮 · ' + (path ? path.name + '途径 · 晋升序列 ' + (9 - round) : '初入异界');
    $('chapter-title').textContent = chapter.title;
    $('chapter-intro').textContent = chapter.intro;
    $('question-index').textContent = String(state.index + 1).padStart(2, '0');
    $('question-scene').textContent = question.scene;
    $('question').textContent = question.question;
    $('progress-label').textContent = '本轮第 ' + (state.index + 1) + ' / ' + ROUND_SIZE + ' 题';
    $('back').disabled = state.index === 0;
    $('next').textContent = state.index === ROUND_SIZE - 1 ? '解锁本轮结果' : '下一题';
    const group = $('options');
    group.replaceChildren();
    question.options.forEach(({ text }, index) => {
      const option = document.createElement('button');
      option.type = 'button';
      option.className = 'option';
      option.setAttribute('aria-pressed', String(state.answers[state.index] === index));
      const letter = document.createElement('span');
      letter.className = 'option-letter';
      letter.setAttribute('aria-hidden', 'true');
      letter.textContent = String.fromCharCode(65 + index);
      const label = document.createElement('span');
      label.textContent = text;
      option.append(letter, label);
      option.addEventListener('click', () => {
        state.answers[state.index] = index;
        [...group.children].forEach((button, ordinal) => button.setAttribute('aria-pressed', String(ordinal === index)));
        updateProgress();
        persist();
      });
      group.append(option);
    });
    updateProgress();
    show('quiz', 'question');
  }
  function current() {
    const path = getPath(state.completed[0]);
    const round = state.completed.length - 1;
    return { path, round, rank: path.ranks[round] };
  }
  function skillDetails(rank) {
    const lines = [];
    if (rank.weapon) {
      lines.push('专属武器「' + rank.weapon.name + '」');
      if (rank.weapon.acquisition) lines.push(rank.weapon.acquisition);
    }
    for (const skill of rank.skills) {
      lines.push(skill.type + '【' + skill.name + '】' + skill.ability);
      lines.push('场景：' + skill.scene);
    }
    lines.push('代价：' + rank.cost);
    if (rank.release) lines.push('破解条件：' + rank.release);
    if (rank.kingdom) lines.push('神国「' + rank.kingdom.name + '」' + rank.kingdom.description);
    if (rank.wide) lines.push('大范围使用：' + rank.wide);
    return lines;
  }
  function renderArchive(path, round) {
    const full = round === ROUND_COUNT - 1;
    $('archive-heading').textContent = full ? '完整路径档案' : '本轮记录';
    $('archive-code').textContent = '已解锁 ' + (round + 1) + ' / 10 阶';
    $('result-insight').textContent = round === 0
      ? path.insight + '\n第一轮的选择决定途径，晋升回答将记入你自己的行动档案。'
      : styles[scoreRound(round, state.completed[round])].scene;
    const analysis = $('full-analysis');
    const history = $('rank-history');
    analysis.hidden = !full;
    history.hidden = !full;
    history.replaceChildren();
    if (!full) return;
    const profile = classify(state.completed);
    analysis.textContent = '小岔的批注 · ' + path.name + '途径\n' + path.insight + '\n'
      + '你从序列 9 到序列 0 的九轮晋升中，最常选择「' + profile.map(style => style.name).join('、') + '」。'
      + profile.map(style => style.note).join('') + '\n结果为架空故事解读，仅供娱乐。';
    for (const [index, rank] of path.ranks.entries()) {
      const item = document.createElement('li');
      const number = document.createElement('strong');
      const name = document.createElement('span');
      const details = document.createElement('p');
      const expanded = document.createElement('details');
      const summary = document.createElement('summary');
      const scene = document.createElement('p');
      number.textContent = '序列 ' + rank.rank;
      name.textContent = rank.title;
      details.textContent = rank.brief + (rank.nextPotion ? ' · 下一瓶魔药「' + rank.nextPotion + '」' : ' · 神国「' + rank.kingdom.name + '」');
      summary.textContent = '查看这一阶的完整档案';
      scene.textContent = [...skillDetails(rank), index === 0 ? path.insight : styles[scoreRound(index, state.completed[index])].scene].join('\n');
      expanded.append(summary, scene);
      item.append(number, name, details, expanded);
      history.append(item);
    }
  }
  function renderLore(path, rank) {
    const combat = rank.rank <= 6;
    $('weapon-lore').hidden = !rank.weapon;
    $('weapon-heading').textContent = rank.weapon ? '专属武器 · ' + rank.weapon.name : '';
    $('result-weapon').textContent = rank.weapon?.acquisition || '';
    $('result-weapon').hidden = !rank.weapon?.acquisition;
    $('result-power-name').textContent = '【' + rank.powerName + '】';
    $('result-skill-type').textContent = rank.skills[0].type;
    $('result-power').textContent = rank.power;
    $('result-scene-heading').textContent = combat ? '一对一实战场景' : '使用场景';
    $('result-scene').textContent = rank.scene;
    $('result-scope').textContent = rank.wide ? '一对一决斗 · 特定条件下可大范围使用' : rank.scope;
    $('result-cost').textContent = rank.cost;
    $('result-release').textContent = rank.release;
    $('result-release-row').hidden = !rank.release;
    $('divine-lore').hidden = !rank.kingdom;
    $('kingdom-heading').textContent = rank.kingdom ? '神国 · ' + rank.kingdom.name : '神国';
    $('result-kingdom').textContent = rank.kingdom?.description || '';
    $('wide-lore').hidden = !rank.wide;
    $('result-wide').textContent = rank.wide || '';
    const extras = rank.skills.slice(1).map(skill => {
      const block = document.createElement('section');
      block.className = 'extra-skill';
      const title = document.createElement('h4');
      title.className = 'skill-name';
      title.textContent = '【' + skill.name + '】';
      const type = document.createElement('span');
      type.className = 'skill-type';
      type.textContent = skill.type;
      title.append(type);
      const power = document.createElement('p');
      power.className = 'power-lore-ability';
      power.textContent = skill.ability;
      const scene = document.createElement('p');
      scene.className = 'extra-skill-scene';
      scene.textContent = skill.scene;
      block.append(title, power, scene);
      return block;
    });
    $('extra-skills').replaceChildren(...extras);
    $('extra-skills').hidden = extras.length === 0;
    $('path-symbolism').textContent = path.symbolism;
    $('path-roots').open = false;
    const milestones = [
      ['序列 9 · 初次觉醒', path.ranks[0].brief],
      ['序列 6 · 初次进攻', path.ranks[3].brief],
      ['序列 5 · 权能质变', path.ranks[4].brief],
      ['序列 3 · 获得专属武器', path.weapon.name],
      ['序列 0 · 神座', path.ranks[9].name + ' · ' + path.ranks[9].kingdom.name],
    ];
    const branches = milestones.map(([name, description]) => {
      const item = document.createElement('div');
      const term = document.createElement('dt');
      const definition = document.createElement('dd');
      term.textContent = name;
      definition.textContent = description;
      item.append(term, definition);
      return item;
    });
    $('path-branches').replaceChildren(...branches);
  }
  function renderResult() {
    const { path, round, rank } = current();
    const nextRank = path.ranks[round + 1];
    $('result-heading').textContent = '序列 ' + rank.rank + ' · ' + rank.name;
    $('result-intro').textContent = nextRank
      ? path.name + '途径 · 第 ' + (round + 1) + ' 轮结算' + (rank.rank === 5 ? ' · 权能发生质变' : '')
      : path.name + '途径 · 登临神座 · 10 轮已完成';
    renderResultArt(path, rank);
    renderLore(path, rank);
    $('promotion').hidden = !nextRank;
    if (nextRank) {
      $('potion-title').textContent = '下一瓶魔药 · 「' + nextRank.potion + '」';
      const milestone = nextRank.rank === 5 ? ' · 权能质变' : nextRank.rank === 0 ? ' · 登临神座' : '';
      $('potion-note').textContent = '答完下一轮 12 题，晋升至序列 ' + nextRank.rank + ' · ' + nextRank.name + milestone + '。也可以暂留当前序列。';
      $('drink').textContent = '饮下魔药，开启下一轮';
    }
    renderArchive(path, round);
    show('result', 'result-heading');
  }
  function renderResultArt(path, rank) {
    const invocation = ++resultArtRun;
    const isGod = rank.rank === 0;
    $('pathway-result').hidden = !isGod;
    const views = [{
      image: $('result-nameplate'), caption: $('nameplate-caption'), save: $('save'),
      alt: rank.subtitle + ' · ' + rank.name + ' · ' + rank.brief + ' · 代价 ' + rank.cardCost,
      source: './cards/' + rank.id + '.png',
      label: '专属人物卡', render: art => window.drawAscensionPoster(rank, art),
      ready: '可直接截图，或保存 1080 × 1440 PNG。',
    }];
    if (isGod) {
      views.push({
        image: $('pathway-image'), caption: $('pathway-caption'), save: $('save-pathway'),
        alt: path.name + '途径完整图鉴，从序列 9 到序列 0 的技能、代价、魔药与专属武器进阶',
        label: '完整途径图鉴', render: art => window.drawPathOverview(path, art),
        ready: '图鉴含十阶技能、晋升魔药、代价与武器成长，可放大或下载原图。',
      });
    }
    for (const view of views) {
      view.image.alt = view.alt;
      view.image.hidden = true;
      view.image.removeAttribute('src');
      view.save.disabled = true;
      view.caption.textContent = (view.source ? '正在加载' : '正在生成') + view.label + '…';
    }

    let artwork;
    const isCurrentResult = () => invocation === resultArtRun && state.atResult;
    function reveal(view) {
      view.image.hidden = false;
      view.caption.textContent = view.ready;
      view.save.disabled = false;
    }

    async function loadView(view) {
      if (view.source && typeof view.image.decode === 'function') {
        try {
          view.image.src = view.source;
          await view.image.decode();
          if (isCurrentResult()) reveal(view);
          return;
        } catch { /* Draw the card locally if its published PNG cannot be loaded. */ }
      }
      if (!isCurrentResult()) return;
      try {
        if (typeof Image === 'function' && !artwork) artwork = window.loadAscensionArt(rank);
        const art = artwork ? await artwork : null;
        if (isCurrentResult()) {
          view.image.src = view.render(art).toDataURL('image/png');
          reveal(view);
        }
      } catch {
        if (!isCurrentResult()) return;
        view.image.removeAttribute('src');
        view.caption.textContent = view.label + '暂未载入。刷新页面后可以重试。';
      }
    }
    for (const view of views) loadView(view);
  }

  $('start').addEventListener('click', () => state.atResult ? renderResult() : renderQuestion());
  $('back').addEventListener('click', () => {
    if (state.index === 0) return;
    state.index -= 1;
    persist();
    renderQuestion();
  });
  $('next').addEventListener('click', () => {
    if (state.atResult || !isAnswer(state.answers[state.index])) return;
    if (state.index < ROUND_SIZE - 1) {
      state.index += 1;
      persist();
      renderQuestion();
      return;
    }
    if (!state.answers.every(isAnswer)) return;
    state.completed.push(state.answers.slice());
    state.atResult = true;
    persist();
    renderResult();
  });
  $('drink').addEventListener('click', () => {
    if (!state.atResult || state.completed.length === ROUND_COUNT) return;
    state.answers = Array(ROUND_SIZE).fill(null);
    state.index = 0;
    state.atResult = false;
    persist();
    renderQuestion();
  });
  $('pause-quiz').addEventListener('click', renderHome);
  $('pause-result').addEventListener('click', renderHome);
  $('restart').addEventListener('click', () => {
    if (!window.confirm('重新测试会清除这条途径的本机进度。确定继续？')) return;
    state = blank();
    try { localStorage.removeItem(KEY); } catch { /* No persisted state. */ }
    renderHome();
  });
  $('copy').addEventListener('click', async () => {
    const { path, rank } = current();
    const lines = [
      '我在小岔的平行人生解锁了【' + path.name + '途径 · 序列 ' + rank.rank + ' · ' + rank.name + '】',
      '名牌铭文：' + rank.motto, '作用范围：' + $('result-scope').textContent,
      ...skillDetails(rank),
    ];
    if (rank.nextPotion) lines.push('晋升魔药「' + rank.nextPotion + '」');
    if (rank.kingdom) lines.push($('full-analysis').textContent);
    lines.push('12 条原创魔幻途径 · 趣味测试，仅供娱乐。');
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      toast('结果文案已复制');
    } catch {
      const field = document.createElement('textarea');
      field.value = lines.join('\n');
      field.style.position = 'fixed';
      field.style.opacity = '0';
      document.body.appendChild(field);
      field.select();
      let copied = false;
      try { copied = document.execCommand('copy'); } catch { /* Copy unavailable. */ }
      field.remove();
      toast(copied ? '结果文案已复制' : '复制未成功，可保存或截屏结果图');
    }
  });
  function setPosterZoom(zoomed) {
    posterZoomed = zoomed;
    $('poster-frame').setAttribute('data-zoomed', String(zoomed));
    $('poster-frame').scrollTop = 0;
    $('poster-frame').scrollLeft = 0;
    $('poster-zoom').textContent = zoomed ? '适应屏幕' : '放大看字';
    $('poster-zoom').setAttribute('aria-pressed', String(zoomed));
  }
  function openPoster(isPathway) {
    if ($(isPathway ? 'save-pathway' : 'save').disabled) return;
    const { rank, path } = current();
    const image = $(isPathway ? 'pathway-image' : 'result-nameplate');
    const dialog = $('poster-dialog');
    $('poster-dialog-title').textContent = isPathway ? path.name + '途径图鉴' : rank.name + '人物卡';
    $('poster-dialog-help').textContent = isPathway
      ? '点「放大看字」后可拖动阅读，或下载 1500 × 2250 原图。'
      : '可直接截图、长按保存，或下载 1080 × 1440 原图。';
    $('poster-zoom').hidden = !isPathway;
    dialog.classList.toggle('poster-dialog--overview', isPathway);
    setPosterZoom(false);
    $('poster-image').src = image.src;
    $('poster-image').alt = image.alt;
    $('poster-download').href = image.src;
    $('poster-download').download = isPathway
      ? path.name + '途径-完整图鉴.png' : rank.path + '途径-序列' + rank.rank + '-' + rank.name + '.png';
    if (!dialog.open) dialog.showModal();
  }
  $('save').addEventListener('click', () => openPoster(false));
  $('save-pathway').addEventListener('click', () => openPoster(true));
  $('poster-zoom').addEventListener('click', () => setPosterZoom(!posterZoomed));
  $('close-poster').addEventListener('click', () => $('poster-dialog').close());

  renderHome();
})();

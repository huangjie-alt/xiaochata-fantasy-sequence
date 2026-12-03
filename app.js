(function () {
  'use strict';
  const { ROUND_SIZE, ROUND_COUNT, rounds, getQuestion, getAssessment, getPath, scoreRound, classify, styles } = window.ASCENSION;
  const KEY = 'xiaochata-fantasy-ascension-v10';
  const $ = (id) => document.getElementById(id);
  const blank = () => ({ completed: [], answers: Array(ROUND_SIZE).fill(null), index: 0, atResult: false });
  const isAnswer = (value) => Number.isInteger(value) && value >= 0 && value < 4;
  let state = load();
  let toastTimeout;
  let stopResultArt = () => {};
  let warmedCard;
  let posterZoomed = false;
  let posterRequest;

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
    if (screen !== 'result') stopResultArt();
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
    try {
      const legacy = JSON.parse(localStorage.getItem('xiaochata-fantasy-ascension-v5'));
      $('legacy-progress').hidden = !(legacy?.completed?.length || legacy?.answers?.some(isAnswer));
    } catch { $('legacy-progress').hidden = true; }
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
    const question = getQuestion(round, state.index, state.answers);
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
        if (round === 0 && state.index <= 8 && isAnswer(state.answers[state.index]) && state.answers[state.index] !== index) {
          state.answers.fill(null, Math.max(8, state.index + 1));
        }
        state.answers[state.index] = index;
        [...group.children].forEach((button, ordinal) => button.setAttribute('aria-pressed', String(ordinal === index)));
        updateProgress();
        persist();
      });
      group.append(option);
    });
    updateProgress();
    show('quiz', 'question');
    if (path && state.index === Math.floor(ROUND_SIZE / 2) && typeof Image === 'function'
      && !navigator.connection?.saveData && !/2g/.test(navigator.connection?.effectiveType || '')) {
      const source = previewUrl(path.ranks[round]);
      if (warmedCard?.getAttribute('src') !== source) {
        warmedCard = new Image();
        warmedCard.fetchPriority = 'low';
        warmedCard.src = source;
      }
    }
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
    const assessment = getAssessment(state.completed[0]);
    $('result-reason').textContent = assessment.note;
    $('result-heading').textContent = '序列 ' + rank.rank + ' · ' + rank.name;
    $('result-intro').textContent = assessment.categoryLabel + '类 · ' + (nextRank
      ? path.name + '途径 · 第 ' + (round + 1) + ' 轮结算' + (rank.rank === 5 ? ' · 权能发生质变' : '')
      : path.name + '途径 · 登临神座 · 10 轮已完成');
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
  const imageVersion = '10';
  const pocketSheets = new Map();
  const imageUrl = (file, retry = false) =>
    file + '?v=' + imageVersion + (retry ? '&retry=' + Date.now() : '');

  function compactImages() {
    const connection = navigator.connection;
    return window.matchMedia('(max-width: 600px)').matches || connection?.saveData
      || /2g/.test(connection?.effectiveType || '');
  }

  function previewUrl(rank, compact = compactImages(), retry = false) {
    return imageUrl('./' + (compact ? 'cards-mobile/' : 'cards-preview/') + rank.id + '.webp', retry);
  }

  function originalUrl(rank) {
    return imageUrl('./cards/' + rank.id + '.png');
  }

  function loadImage(source, timeout, signal) {
    return new Promise((resolve, reject) => {
      const warm = warmedCard && warmedCard.getAttribute('src') === source;
      const image = warm ? warmedCard : new Image();
      if (warm) warmedCard = null;
      function cleanup() {
        clearTimeout(timer);
        signal.removeEventListener('abort', fail);
        image.onload = image.onerror = null;
      }
      function fail() {
        cleanup();
        image.removeAttribute('src');
        reject(new Error('图片暂不可用'));
      }
      const timer = setTimeout(fail, timeout);
      image.onload = () => {
        if (!image.naturalWidth) return fail();
        cleanup();
        resolve(image);
      };
      image.onerror = fail;
      signal.addEventListener('abort', fail, { once: true });
      if (signal.aborted) fail();
      else if (warm && image.complete && image.naturalWidth) image.onload();
      else if (!warm || image.complete) image.src = source;
    });
  }

  // Move the loaded image into the document. Reassigning src can start a second
  // request in WebViews when the host has disabled its HTTP cache.
  function displayImage(id, image) {
    const previous = $(id);
    image.id = id;
    image.alt = previous.alt;
    for (const attribute of ['width', 'height']) {
      if (previous.hasAttribute(attribute)) image.setAttribute(attribute, previous.getAttribute(attribute));
    }
    previous.replaceWith(image);
  }

  function posterBlob(canvas) {
    return new Promise((resolve, reject) => {
      canvas.toBlob(blob => blob ? resolve(URL.createObjectURL(blob)) : reject(new Error('无法生成图像')), 'image/png');
    });
  }

  function renderResultArt(path, rank) {
    stopResultArt();
    const cardId = 'result-nameplate';
    const overviewId = 'pathway-image';
    const summary = $('card-summary');
    const figure = summary.closest('figure');
    figure.classList.remove('show-original');
    summary.querySelector('canvas')?.remove();
    const active = new Map();
    const blobUrls = [];
    let overviewObserver;
    const isGod = rank.rank === 0;

    function startRequest(id) {
      active.get(id)?.abort();
      const controller = new AbortController();
      active.set(id, controller);
      return controller.signal;
    }

    stopResultArt = () => {
      active.forEach(controller => controller.abort());
      overviewObserver?.disconnect();
      blobUrls.forEach(url => URL.revokeObjectURL(url));
    };

    $(cardId).alt = rank.subtitle + ' · ' + rank.name + ' · ' + rank.brief + ' · 代价 ' + rank.cardCost;
    $('card-summary-path').textContent = path.name + '途径 · 序列 ' + rank.rank;
    $('card-summary-title').textContent = rank.name;
    $('card-summary-power').textContent = rank.brief;
    $(overviewId).alt = path.name + '途径完整图鉴，从序列 9 到序列 0 的技能、代价、魔药与专属武器进阶';
    for (const id of [cardId, overviewId]) {
      $(id).hidden = true;
      $(id).removeAttribute('src');
      delete $(id).dataset.fallbackDownload;
    }
    summary.hidden = false;
    $('pathway-result').hidden = !isGod;
    $('save').disabled = false;
    $('save-pathway').disabled = !isGod;
    $('retry-overview').hidden = true;
    $('pathway-caption').textContent = '滚动至此可查看途径图鉴。';

    async function loadPreview(overview, retry = false) {
      const id = overview ? overviewId : cardId;
      const caption = $(overview ? 'pathway-caption' : 'nameplate-caption');
      const retryButton = $(overview ? 'retry-overview' : 'retry-card');
      const signal = startRequest(id);
      let pocketStarted = false;
      let fullPreviewFailed = false;
      const pocketCaption = '已显示轻量人物图，可重试清晰卡面或继续答题。';
      async function showPocket() {
        if (overview || pocketStarted || signal.aborted || summary.hidden) return;
        pocketStarted = true;
        try {
          let sheet = pocketSheets.get(path.key);
          if (!sheet) {
            sheet = await loadImage(imageUrl('./pocket-art/' + path.key + '.webp', retry), 7500, signal);
            if (signal.aborted) return;
            pocketSheets.set(path.key, sheet);
          }
          if (summary.hidden || figure.classList.contains('show-original') || summary.querySelector('canvas')) return;
          const tile = document.createElement('canvas');
          tile.width = sheet.naturalWidth / 10;
          tile.height = sheet.naturalHeight;
          tile.setAttribute('aria-hidden', 'true');
          tile.getContext('2d').drawImage(sheet, (9-rank.rank)*tile.width, 0, tile.width, tile.height,
            0, 0, tile.width, tile.height);
          summary.prepend(tile);
          if (fullPreviewFailed) caption.textContent = pocketCaption;
        } catch { /* Text stays available even when the entire image host is offline. */ }
      }
      retryButton.hidden = true;
      caption.textContent = overview ? '正在加载途径图鉴…' : '正在加载人物卡，可先阅读下方技能。';
      const pocketTimer = overview ? null : setTimeout(showPocket, pocketSheets.has(path.key) ? 0 : 1400);
      const showSlowHint = setTimeout(() => {
        if (signal.aborted) return;
        caption.textContent = '网络较慢，可先阅读档案或重新加载图片。';
        retryButton.hidden = false;
      }, 3500);

      try {
        const compact = compactImages();
        const sources = overview
          ? [imageUrl('./overview-preview/' + path.key + '.webp', retry)]
          : [previewUrl(rank, compact, retry), previewUrl(rank, !compact, retry)];
        for (const source of sources) {
          try {
            const image = await loadImage(source, 8500, signal);
            if (signal.aborted) return;
            displayImage(id, image);
            if (!overview) { figure.classList.remove('show-original'); summary.hidden = true; }
            caption.textContent = overview ? '可放大阅读或保存完整图鉴。' : '可截图分享，保存按钮可打开高清人物卡。';
            return;
          } catch {
            if (signal.aborted) return;
          }
        }

        // Both the static cards and the original illustrations are local to the
        // release. The PNG generator also works when only the illustration survived.
        const art = await loadImage(imageUrl(rank.portrait, retry), 10000, signal);
        if (signal.aborted) return;
        if (!overview) {
          displayImage(id, art);
          figure.classList.add('show-original');
          summary.hidden = false;
          caption.textContent = '已显示人物原画，正在合成卡面。';
        }
        const canvas = overview ? window.drawPathOverview(path, art) : window.drawAscensionPoster(rank, art);
        const url = await posterBlob(canvas);
        if (signal.aborted) { URL.revokeObjectURL(url); return; }
        blobUrls.push(url);
        const image = await loadImage(url, 5000, signal);
        if (signal.aborted) return;
        displayImage(id, image);
        image.dataset.fallbackDownload = url;
        if (!overview) { figure.classList.remove('show-original'); summary.hidden = true; }
        caption.textContent = overview ? '已生成备用图鉴，可放大或保存。' : '已显示备用人物卡，可保存高清原图。';
      } catch {
        if (signal.aborted) return;
        fullPreviewFailed = true;
        showPocket();
        caption.textContent = !$(id).hidden ? '已显示人物原画，完整卡面可重试。'
          : (overview ? '图鉴暂未载入。下方可查看十阶完整档案。'
            : summary.querySelector('canvas') ? pocketCaption : '图片暂未载入，结果已保存，可以继续答题。');
        retryButton.hidden = false;
      } finally {
        clearTimeout(pocketTimer);
        clearTimeout(showSlowHint);
        if (!signal.aborted && !$(id).hidden && (overview || summary.hidden)) retryButton.hidden = true;
      }
    }

    $('retry-card').onclick = () => loadPreview(false, true);
    $('retry-overview').onclick = () => loadPreview(true, true);
    loadPreview(false);

    if (isGod) {
      if ('IntersectionObserver' in window) {
        overviewObserver = new IntersectionObserver(entries => {
          if (!entries.some(entry => entry.isIntersecting)) return;
          overviewObserver.disconnect();
          loadPreview(true);
        }, { rootMargin: '160px' });
        overviewObserver.observe($('pathway-result'));
      } else {
        loadPreview(true);
      }
    }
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
    const help = $('poster-dialog-help');
    const download = $('poster-download');
    const source = isPathway ? imageUrl('./overviews/' + path.key + '.png') : originalUrl(rank);
    const size = isPathway ? '1500 × 2250' : '1080 × 1440';
    posterRequest?.abort();
    posterRequest = new AbortController();
    const { signal } = posterRequest;
    $('poster-dialog-title').textContent = isPathway ? path.name + '途径图鉴' : rank.name + '人物卡';
    help.textContent = '正在打开高清原图，也可以直接点「下载 PNG」。';
    $('poster-zoom').hidden = !isPathway;
    dialog.classList.toggle('poster-dialog--overview', isPathway);
    setPosterZoom(false);
    const poster = $('poster-image');
    poster.hidden = image.hidden;
    if (image.hidden) poster.removeAttribute('src');
    else poster.src = image.currentSrc || image.src;
    poster.alt = image.alt;
    download.href = source;
    download.textContent = '下载 PNG';
    download.download = isPathway
      ? path.name + '途径-完整图鉴.png' : rank.path + '途径-序列' + rank.rank + '-' + rank.name + '.png';
    if (!dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    }
    loadImage(source, 35000, signal).then(original => {
      if (signal.aborted || !dialog.open) return;
      displayImage('poster-image', original);
      help.textContent = '可长按保存，或下载 ' + size + ' 高清原图。';
    }).catch(async () => {
      if (signal.aborted || !dialog.open) return;
      if (image.dataset.fallbackDownload) {
        download.href = image.dataset.fallbackDownload;
        help.textContent = '已准备好本机生成的高清 PNG。';
        return;
      }
      help.textContent = '正在用原画恢复高清图。';
      try {
        const art = await loadImage(imageUrl(rank.portrait), 9000, signal);
        if (signal.aborted) return;
        const canvas = isPathway ? window.drawPathOverview(path, art) : window.drawAscensionPoster(rank, art);
        const generated = await posterBlob(canvas);
        if (signal.aborted) { URL.revokeObjectURL(generated); return; }
        signal.addEventListener('abort', () => URL.revokeObjectURL(generated), { once: true });
        const replacement = await loadImage(generated, 5000, signal);
        if (signal.aborted || !dialog.open) return;
        displayImage('poster-image', replacement);
        download.href = generated;
        help.textContent = '已准备好本机生成的高清 PNG。';
      } catch {
        if (signal.aborted || !dialog.open) return;
        if (!image.hidden && image.src && image.src.includes('.webp')) {
          download.href = image.currentSrc || image.src;
          download.download = download.download.replace(/\.png$/, '.webp');
          download.textContent = '下载当前预览图';
          help.textContent = '高清原图暂未载入，可先保存当前预览图。';
          return;
        }
        help.textContent = '高清原图暂未载入，可点击「下载 PNG」重新获取。';
      }
    });
  }
  $('save').addEventListener('click', () => openPoster(false));
  $('save-pathway').addEventListener('click', () => openPoster(true));
  $('poster-zoom').addEventListener('click', () => setPosterZoom(!posterZoomed));
  $('close-poster').addEventListener('click', () => {
    posterRequest?.abort();
    const dialog = $('poster-dialog');
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
  });
  $('poster-dialog').addEventListener('close', () => posterRequest?.abort());

  renderHome();
})();

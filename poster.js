(function () {
  'use strict';

  const ink = '#0e1111';
  const gold = '#d5a764';
  const brass = '#785a34';
  const bright = '#ffe6ae';
  const paper = '#f3e4cb';
  const muted = '#bfa78a';
  const sans = '"Microsoft YaHei UI", "PingFang SC", "Noto Sans CJK SC", sans-serif';
  const serif = '"Songti SC", SimSun, "Noto Serif CJK SC", "Microsoft YaHei UI", serif';
  const numerals = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];
  const loadedArt = new Map();

  function createCanvas(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return [canvas, canvas.getContext('2d')];
  }

  function text(ctx, value, x, y, size, color, { align = 'left', weight = 400, font = sans, width } = {}) {
    ctx.font = weight + ' ' + size + 'px ' + font;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    if (width) ctx.fillText(value, x, y, width);
    else ctx.fillText(value, x, y);
  }

  function lines(ctx, value, width, size, maxLines) {
    ctx.font = '400 ' + size + 'px ' + sans;
    const wrapped = [];
    let line = '';
    for (const char of String(value ?? '')) {
      if (char === '\n') {
        wrapped.push(line);
        line = '';
      } else if (line && ctx.measureText(line + char).width > width) {
        if (/^[。，！？、；：）】」》]$/u.test(char)) {
          // Chinese closing marks can hang into the panel's inner margin.
          line += char;
          continue;
        }
        wrapped.push(line);
        line = char;
      } else {
        line += char;
      }
    }
    if (line) wrapped.push(line);
    if (wrapped.length > maxLines) {
      wrapped.length = maxLines;
      const last = wrapped.length - 1;
      while (wrapped[last].length > 1 && ctx.measureText(wrapped[last] + '…').width > width) {
        wrapped[last] = wrapped[last].slice(0, -1);
      }
      wrapped[last] += '…';
    }
    return wrapped;
  }

  function paragraph(ctx, value, x, y, width, size, leading, maxLines, color = paper) {
    const wrapped = lines(ctx, value, width, size, maxLines);
    wrapped.forEach((line, index) => text(ctx, line, x, y + leading * index, size, color));
    return y + wrapped.length * leading;
  }

  function rule(ctx, x1, y1, x2, y2, color = brass, weight = 1.5) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineWidth = weight;
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  function diamond(ctx, x, y, radius, color = gold, fill = false) {
    ctx.beginPath();
    ctx.moveTo(x, y - radius);
    ctx.lineTo(x + radius, y);
    ctx.lineTo(x, y + radius);
    ctx.lineTo(x - radius, y);
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = color;
      ctx.fill();
    } else {
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = color;
      ctx.stroke();
    }
  }

  function circle(ctx, x, y, radius, color, thickness = 1.5) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    ctx.strokeStyle = color;
    ctx.lineWidth = thickness;
    ctx.stroke();
  }

  function divider(ctx, x, y, width) {
    const center = x + width / 2;
    rule(ctx, x, y, center - 10, y);
    rule(ctx, center + 10, y, x + width, y);
    diamond(ctx, center, y, 5, gold, true);
  }

  function ornament(ctx, x, y, radius, spin) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(spin);
    circle(ctx, 0, 0, radius, gold, 1.5);
    circle(ctx, 0, 0, radius + 6, brass);
    diamond(ctx, 0, 0, radius - 5);
    diamond(ctx, 0, 0, radius / 3, bright, true);
    rule(ctx, 0, -radius - 9, 0, radius + 9);
    rule(ctx, -radius - 9, 0, radius + 9, 0);
    ctx.restore();
  }

  function panel(ctx, x, y, width, height, { accent = false, fill = '#151919' } = {}) {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, width, height);
    ctx.strokeStyle = accent ? gold : brass;
    ctx.lineWidth = accent ? 3 : 1.7;
    ctx.strokeRect(x, y, width, height);
    ctx.strokeStyle = '#3d3120';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 5, y + 5, width - 10, height - 10);
    for (const px of [x + 11, x + width - 11]) {
      for (const py of [y + 11, y + height - 11]) diamond(ctx, px, py, 2.9, gold, true);
    }
  }

  function background(ctx, width, height, tint, seed) {
    const base = ctx.createLinearGradient(0, 0, width, height);
    base.addColorStop(0, '#24190f');
    base.addColorStop(0.52, ink);
    base.addColorStop(1, '#080b0b');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, width, height);
    const diffuse = ctx.createRadialGradient(width * 0.46, height * 0.26, 40, width * 0.46, height * 0.26, width);
    diffuse.addColorStop(0, tint + '28');
    diffuse.addColorStop(1, tint + '00');
    ctx.fillStyle = diffuse;
    ctx.fillRect(0, 0, width, height);
    for (let n = 0; n < 920; n++) {
      const px = 32 + ((n * 6097 + seed * 191) % (width - 64));
      const py = 32 + ((n * 8393 + seed * 163) % (height - 64));
      ctx.fillStyle = n % 29 === 0 ? '#cfaa6345' : '#cfaa631c';
      ctx.fillRect(px, py, n % 29 === 0 ? 3 : 1.4, 1);
    }
  }

  function frame(ctx, width, height) {
    ctx.strokeStyle = brass;
    ctx.lineWidth = 3;
    ctx.strokeRect(34, 34, width - 68, height - 68);
    ctx.strokeStyle = gold;
    ctx.lineWidth = 1.7;
    ctx.strokeRect(46, 46, width - 92, height - 92);
    ctx.strokeStyle = '#3d3120';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(60, 60, width - 120, height - 120);
    for (const [x, y, spin] of [[53, 53, 0], [width - 53, 53, 1], [53, height - 53, -1], [width - 53, height - 53, 2]]) {
      ornament(ctx, x, y, 18, spin * Math.PI / 4);
    }
  }

  function filigree(ctx, width, height) {
    for (const [x, y, dx, dy] of [[49, 49, 1, 1], [width - 49, 49, -1, 1],
      [49, height - 49, 1, -1], [width - 49, height - 49, -1, -1]]) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(dx, dy);
      ctx.strokeStyle = gold;
      ctx.lineWidth = 1.65;
      ctx.beginPath();
      ctx.moveTo(1, 93);
      ctx.bezierCurveTo(6, 43, 31, 14, 94, 1);
      ctx.moveTo(0, 121);
      ctx.bezierCurveTo(11, 51, 63, 13, 123, 0);
      ctx.moveTo(15, 35);
      ctx.bezierCurveTo(33, 74, 93, 46, 52, 27);
      ctx.bezierCurveTo(35, 15, 27, 41, 50, 50);
      ctx.moveTo(33, 67);
      ctx.bezierCurveTo(15, 65, 25, 100, 43, 82);
      ctx.moveTo(66, 33);
      ctx.bezierCurveTo(70, 15, 104, 19, 89, 42);
      ctx.stroke();
      ctx.restore();
    }
  }

  function cartouche(ctx, x, y, width, height, highlighted) {
    const cut = 30;
    ctx.beginPath();
    ctx.moveTo(x + cut, y);
    ctx.lineTo(x + width - cut, y);
    ctx.lineTo(x + width, y + cut);
    ctx.lineTo(x + width, y + height - cut);
    ctx.lineTo(x + width - cut, y + height);
    ctx.lineTo(x + cut, y + height);
    ctx.lineTo(x, y + height - cut);
    ctx.lineTo(x, y + cut);
    ctx.closePath();
    const shade = ctx.createLinearGradient(0, y, 0, y + height);
    shade.addColorStop(0, highlighted ? '#312117' : '#241b13');
    shade.addColorStop(1, '#120e0b');
    ctx.fillStyle = shade;
    ctx.fill();
    ctx.strokeStyle = highlighted ? bright : gold;
    ctx.lineWidth = highlighted ? 2.6 : 1.9;
    ctx.stroke();
    rule(ctx, x + 36, y + 9, x + width - 36, y + 9, brass);
    rule(ctx, x + 36, y + height - 9, x + width - 36, y + height - 9, brass);
  }

  function crop(ctx, artwork, x, y, width, height, { focus = 0.40, zoom = 1 } = {}) {
    const imageWidth = artwork.naturalWidth || artwork.width;
    const imageHeight = artwork.naturalHeight || artwork.height;
    const scale = Math.max(width / imageWidth, height / imageHeight) * zoom;
    const sourceW = width / scale;
    const sourceH = height / scale;
    const srcX = (imageWidth - sourceW) / 2;
    const srcY = (imageHeight - sourceH) * focus;
    ctx.drawImage(artwork, srcX, srcY, sourceW, sourceH, x, y, width, height);
  }

  function divinePortrait(ctx, artwork, x, y, width, height) {
    const imageWidth = artwork.naturalWidth || artwork.width;
    const imageHeight = artwork.naturalHeight || artwork.height;
    // The god's crown or hood must stay clear of the title plaque.
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, width, height);
    ctx.clip();
    ctx.filter = 'blur(22px) brightness(.38)';
    crop(ctx, artwork, x, y, width, height, { focus: 0, zoom: 1.18 });
    ctx.filter = 'none';
    const scale = Math.min(width / imageWidth, height * 1.1 / imageHeight);
    const widthDrawn = imageWidth * scale;
    const left = x + (width - widthDrawn) / 2;
    ctx.drawImage(artwork, left, y, widthDrawn, imageHeight * scale);
    ctx.restore();
  }

  function sigil(ctx, rank, x, y, radius, options = {}) {
    const rotation = (rank.pathIndex + (9 - rank.rank)) * Math.PI / 17;
    ctx.save();
    ctx.translate(x, y);
    circle(ctx, 0, 0, radius, brass);
    circle(ctx, 0, 0, radius - 5, gold);
    ctx.rotate(rotation);
    const sides = 4 + (rank.pathIndex + rank.rank) % 5;
    const polyRadius = radius - 11;
    ctx.beginPath();
    for (let i = 0; i <= sides; i++) {
      const angle = (i * Math.PI * 2) / sides;
      const px = Math.cos(angle) * polyRadius;
      const py = Math.sin(angle) * polyRadius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = rank.color;
    ctx.stroke();
    if (options.sparse === false) {
      for (let i = 0; i <= 9 - rank.rank; i++) {
        const angle = -Math.PI / 2 + i * Math.PI / 5;
        diamond(ctx, Math.cos(angle) * radius, Math.sin(angle) * radius, 2.6, bright, true);
      }
    }
    ctx.restore();
    text(ctx, rank.symbol, x, y + radius * 0.37, radius + 5, bright,
      { align: 'center', font: '"Segoe UI Symbol", ' + serif });
  }

  function artFallback(ctx, rank, x, y, width, height) {
    const halo = ctx.createRadialGradient(x + width / 2, y + height * 0.45, 10,
      x + width / 2, y + height * 0.45, width * 0.54);
    halo.addColorStop(0, rank.color + '60');
    halo.addColorStop(0.55, '#171c1a');
    halo.addColorStop(1, '#101311');
    ctx.fillStyle = halo;
    ctx.fillRect(x, y, width, height);
    sigil(ctx, rank, x + width / 2, y + height * 0.45, Math.min(width, height) * 0.24);
  }

  function num(rank) { return String(rank).padStart(2, '0'); }

  function mainEffect(rank) {
    const ability = rank.skills[0].ability;
    return ability.split(/[。！？]/u).map(sentence => sentence.trim())
      .find(sentence => sentence && !/^质变/u.test(sentence)) || ability;
  }

  window.drawAscensionPoster = function (rank, artwork) {
    const [canvas, ctx] = createCanvas(1080, 1440);
    const advanced = rank.rank <= 5;
    const divine = rank.rank === 0;
    background(ctx, 1080, 1440, rank.color, rank.pathIndex * 41 + rank.rank * 19);
    const art = { x: 50, y: 132, width: 980, height: 1190 };
    if (artwork && divine) divinePortrait(ctx, artwork, art.x, 262, art.width, 825);
    else if (artwork) crop(ctx, artwork, art.x, art.y, art.width, art.height,
      { focus: 0.25, zoom: 1 + (9 - rank.rank) * 0.009 });
    else artFallback(ctx, rank, art.x, art.y, art.width, art.height);

    const shade = ctx.createLinearGradient(0, art.y, 0, art.y + art.height);
    shade.addColorStop(0, '#12120fe9');
    shade.addColorStop(0.16, '#12120f00');
    shade.addColorStop(0.80, '#12120f00');
    shade.addColorStop(1, '#12120fe8');
    ctx.fillStyle = shade;
    ctx.fillRect(art.x, art.y, art.width, art.height);
    ctx.strokeStyle = gold;
    ctx.lineWidth = 2;
    ctx.strokeRect(art.x, art.y, art.width, art.height);

    cartouche(ctx, 157, 114, 766, 147, advanced);
    text(ctx, (rank.rank === 0 ? '神座' : numerals[rank.rank]) + '   /   序列 ' + num(rank.rank), 540, 164, 30, gold,
      { align: 'center', weight: 700, font: '"Georgia", ' + sans });
    text(ctx, rank.name, 540, 232, divine ? 58 : 64, bright,
      { align: 'center', weight: 700, font: serif, width: 695 });
    ornament(ctx, 112, 187, 19, rank.rank * Math.PI / 14);
    ornament(ctx, 968, 187, 19, -rank.rank * Math.PI / 14);
    if (advanced) {
      const iconY = 324;
      rule(ctx, 105, 257, 105, iconY - 9);
      rule(ctx, 975, 257, 975, iconY - 9);
      diamond(ctx, 105, iconY, divine ? 10 : 7, bright);
      diamond(ctx, 975, iconY, divine ? 10 : 7, bright);
    }

    cartouche(ctx, 111, 1067, 858, 260, advanced);
    diamond(ctx, 188, 1106, 8);
    diamond(ctx, 892, 1106, 8);
    text(ctx, rank.path + '途径', 540, 1116, 41, bright,
      { align: 'center', weight: 700, font: serif, width: 620 });
    divider(ctx, 202, 1133, 676);
    text(ctx, rank.brief, 540, 1172, 36, bright, { align: 'center', weight: 650, width: 696 });
    lines(ctx, mainEffect(rank), 728, 26, 2).forEach((line, index) => {
      text(ctx, line, 540, 1205 + 30 * index, 26, paper, { align: 'center' });
    });
    text(ctx, '代价 · ' + rank.cardCost, 540, 1269, 29, paper, { align: 'center', width: 710 });
    const cardDetails = [
      rank.weapon && '武器 · ' + rank.weapon.name,
      divine ? '神国 · ' + rank.kingdom.name : '魔药 · ' + rank.nextPotion,
    ].filter(Boolean).join('    /    ');
    text(ctx, cardDetails, 540, 1306, 27, gold, { align: 'center', width: 710 });
    text(ctx, '小岔的平行人生', 150, 95, 23, muted, { weight: 700 });
    text(ctx, (rank.category ? rank.category + '类 · ' : '') + (rank.domain || '暮钟诸陆'), 930, 95, 23, muted, { align: 'right', weight: 700 });
    text(ctx, rank.motto, 540, 1361, 23, gold, { align: 'center', width: 860 });
    frame(ctx, 1080, 1440);
    filigree(ctx, 1080, 1440);
    return canvas;
  };

  function overviewPanel(ctx, x, y, width, height, title, body, { size = 29, maxLines = 5 } = {}) {
    panel(ctx, x, y, width, height);
    text(ctx, title, x + width / 2, y + 58, 34, bright, { align: 'center', weight: 700 });
    divider(ctx, x + 24, y + 78, width - 48);
    paragraph(ctx, body, x + 25, y + 125, width - 50, size, 43, maxLines);
  }

  window.drawPathOverview = function (path, artwork) {
    const [canvas, ctx] = createCanvas(1500, 2250);
    const god = path.ranks[9];
    const breakthrough = path.ranks[4];
    const overview = path.overview;
    background(ctx, 1500, 2250, path.color, god.pathIndex * 53);
    frame(ctx, 1500, 2250);
    text(ctx, '小岔的平行人生', 151, 119, 25, muted, { weight: 700 });
    text(ctx, (path.category ? path.category + '类 · ' : '') + (path.domain || '暮钟诸陆'), 1349, 119, 25, muted, { align: 'right', weight: 700 });
    rule(ctx, 151, 150, 486, 150);
    rule(ctx, 1014, 150, 1349, 150);
    diamond(ctx, 497, 150, 6);
    diamond(ctx, 1003, 150, 6);
    text(ctx, path.name + '途径', 750, 205, 91, bright, { align: 'center', weight: 700, font: serif, width: 506 });
    text(ctx, '完整晋升档案  /  序列 9 → 0', 750, 259, 32, paper, { align: 'center', weight: 700 });
    divider(ctx, 166, 292, 1168);

    const left = 86;
    const leftW = 394;
    const mid = 504;
    const midW = 522;
    const right = 1050;
    const rightW = 364;
    const top = 330;
    panel(ctx, left, top, leftW, 819, { fill: '#131617' });
    if (artwork) crop(ctx, artwork, left + 12, top + 12, leftW - 24, 690, { focus: 0 });
    else artFallback(ctx, god, left + 12, top + 12, leftW - 24, 690);
    ctx.strokeStyle = gold;
    ctx.lineWidth = 2;
    ctx.strokeRect(left + 12, top + 12, leftW - 24, 690);
    divider(ctx, left + 32, top + 726, leftW - 64);
    text(ctx, god.name, left + leftW / 2, top + 782, 35, bright,
      { align: 'center', weight: 700, font: serif, width: leftW - 28 });
    text(ctx, '序列 0 · ' + path.name + '神座', left + leftW / 2, top + 810, 20, muted, { align: 'center' });

    overviewPanel(ctx, left, 1171, leftW, 254, '途径起点', overview.origin, { size: 28, maxLines: 3 });
    overviewPanel(ctx, left, 1447, leftW, 295, '序列 5 · 质变',
      breakthrough.powerName + '\n' + overview.breakthrough, { size: 26, maxLines: 4 });
    overviewPanel(ctx, left, 1764, leftW, 286, '神国 · ' + god.kingdom.name,
      overview.kingdom, { size: 26, maxLines: 4 });

    panel(ctx, mid, top, midW, 94, { fill: '#1c1913' });
    text(ctx, '晋升路线', mid + midW / 2, top + 63, 47, bright, { align: 'center', weight: 700 });
    for (const [index, entry] of path.ranks.entries()) {
      const y = 438 + 161 * index;
      const milestone = [0, 3, 5].includes(entry.rank);
      panel(ctx, mid, y, midW, 151, { accent: milestone, fill: milestone ? '#2a2115' : '#141a1b' });
      ctx.fillStyle = '#19170f';
      ctx.fillRect(mid + 11, y + 12, 88, 127);
      rule(ctx, mid + 101, y + 15, mid + 101, y + 136);
      text(ctx, '序列', mid + 54, y + 48, 22, gold, { align: 'center' });
      text(ctx, num(entry.rank), mid + 54, y + 105, 48, bright, { align: 'center', weight: 700, font: 'Georgia' });
      text(ctx, entry.name, mid + 118, y + 44, 33, bright, { weight: 700, width: milestone ? 314 : 386 });
      text(ctx, entry.brief, mid + 120, y + 76, 26, paper, { width: 381 });
      text(ctx, '代价 · ' + entry.cardCost, mid + 120, y + 106, 23, paper, { width: 381 });
      text(ctx, entry.nextPotion ? '魔药 · ' + entry.nextPotion : '神国 · ' + entry.kingdom.name,
        mid + 120, y + 134, 23, gold, { width: 381 });
      if (milestone) text(ctx, entry.tier, mid + midW - 18, y + 39, 20, gold, { align: 'right', weight: 700 });
    }

    const upgrades = path.ranks.slice(6).map(rank => {
      const skill = rank.skills.find(entry => /武器|神器/.test(entry.type));
      return '序列 ' + rank.rank + ' · ' + skill.name;
    });
    overviewPanel(ctx, right, top, rightW, 338, path.weapon.name,
      upgrades.join('\n'), { size: 25, maxLines: 5 });
    overviewPanel(ctx, right, 691, rightW, 303, '获得专属武器',
      overview.acquisition, { size: 25, maxLines: 4 });
    overviewPanel(ctx, right, 1017, rightW, 324, '权柄 · ' + god.powerName,
      overview.divinity, { size: 26, maxLines: 5 });
    overviewPanel(ctx, right, 1364, rightW, 318, '权柄代价',
      overview.cost, { size: 27, maxLines: 5 });
    overviewPanel(ctx, right, 1705, rightW, 345, god.wide ? '大范围使用' : '神战场景',
      overview.ending, { size: 25, maxLines: 5 });

    divider(ctx, 154, 2080, 1192);
    text(ctx, '「' + god.motto + '」', 750, 2143, 38, bright,
      { align: 'center', weight: 700, font: serif, width: 1080 });
    text(ctx, '支线档案员小岔 · 架空故事设定', 750, 2171, 18, muted, { align: 'center' });
    return canvas;
  };

  function imageFrom(src) {
    if (!loadedArt.has(src)) {
      loadedArt.set(src, new Promise(resolve => {
        if (typeof Image !== 'function') { resolve(null); return; }
        const art = new Image();
        art.onload = () => resolve(art);
        art.onerror = () => resolve(null);
        art.src = src;
      }));
    }
    return loadedArt.get(src);
  }

  window.loadAscensionArt = function (rank) {
    return imageFrom(rank.portrait);
  };
})();

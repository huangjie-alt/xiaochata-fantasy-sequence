(function () {
  'use strict';

  const origin = [
    '#31223c', '#221c42', '#16392e', '#1b2b51', '#19313d', '#421e2a',
    '#163348', '#2d1d43', '#3d233e', '#3c3121', '#183841', '#3a2b31',
  ];
  const sans = '"Microsoft YaHei", "PingFang SC", sans-serif';
  const serif = '"Songti SC", "SimSun", "Noto Serif CJK SC", serif';

  function drawSeal(ctx, rank) {
    const level = 9 - rank.rank;
    const rotation = (rank.pathIndex * 2 + level) * Math.PI / 24;
    ctx.save();
    ctx.translate(540, 548);
    ctx.strokeStyle = rank.color + 'aa';
    ctx.lineWidth = 2;
    for (const radius of [177, 240]) {
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.rotate(rotation);
    const sides = 3 + rank.pathIndex % 6;
    const rings = rank.rank === 0 ? 4 : rank.rank <= 5 ? 3 : 2;
    for (let ring = 0; ring < rings; ring += 1) {
      const radius = 155 + ring * 30;
      const offset = ring * Math.PI / sides;
      ctx.strokeStyle = rank.color + (ring === 0 ? '75' : '45');
      ctx.beginPath();
      for (let point = 0; point <= sides; point += 1) {
        const angle = Math.PI * 2 * point / sides - Math.PI / 2 + offset;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;
        if (point === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    for (let point = 0; point < 10; point += 1) {
      const angle = Math.PI * 2 * point / 10 - Math.PI / 2;
      const x = 240 * Math.cos(angle);
      const y = 240 * Math.sin(angle);
      ctx.fillStyle = point <= level ? rank.color : '#9b90a354';
      ctx.beginPath();
      ctx.arc(x, y, point === level ? 9 : 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.textAlign = 'center';
    ctx.fillStyle = rank.color;
    ctx.shadowColor = rank.color;
    ctx.shadowBlur = rank.rank <= 5 ? 34 : 16;
    ctx.font = '206px "Segoe UI Symbol", ' + serif;
    ctx.fillText(rank.symbol, 540, 620);
    ctx.shadowBlur = 0;
  }

  window.drawAscensionPoster = function (rank) {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1440;
    const ctx = canvas.getContext('2d');
    const level = 9 - rank.rank;

    const base = ctx.createLinearGradient(60, 0, 1000, 1440);
    base.addColorStop(0, origin[rank.pathIndex]);
    base.addColorStop(0.6, '#101426');
    base.addColorStop(1, '#090b16');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 1080, 1440);

    const halo = ctx.createRadialGradient(560, 525, 25, 540, 548, rank.rank === 0 ? 495 : 440);
    halo.addColorStop(0, rank.color + (rank.rank <= 5 ? '64' : '3e'));
    halo.addColorStop(1, rank.color + '00');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 205, 1080, 810);

    ctx.strokeStyle = rank.color + 'bb';
    ctx.lineWidth = 2;
    ctx.strokeRect(40, 40, 1000, 1360);
    ctx.strokeStyle = rank.color + '4f';
    ctx.lineWidth = rank.rank <= 5 ? 3 : 1;
    ctx.strokeRect(53, 53, 974, 1334);

    const seed = (rank.pathIndex + 1) * 101 + (level + 1) * 137;
    for (let index = 0; index < 78; index += 1) {
      const x = 85 + ((index * 8971 + seed * 83) % 910);
      const y = 256 + ((index * 1699 + seed * 127) % 567);
      ctx.fillStyle = rank.color + (index % 7 === 0 ? 'c0' : '42');
      ctx.fillRect(x, y, index % 7 === 0 ? 4 : 2, index % 7 === 0 ? 4 : 2);
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = '#f1eadd';
    ctx.font = 'bold 28px ' + sans;
    ctx.fillText('小岔的平行人生', 96, 121);
    ctx.textAlign = 'right';
    ctx.fillStyle = rank.color;
    ctx.font = '25px ' + sans;
    ctx.fillText('异界序列档案', 984, 121);

    ctx.textAlign = 'center';
    ctx.fillStyle = rank.color;
    ctx.font = 'bold 34px ' + sans;
    ctx.fillText(rank.path + '途径 · 序列 ' + String(rank.rank).padStart(2, '0'), 540, 220);
    drawSeal(ctx, rank);

    ctx.fillStyle = rank.color;
    ctx.font = '29px ' + sans;
    ctx.fillText(rank.tier + ' · ' + rank.scope, 540, 872, 840);
    ctx.fillStyle = '#fff5df';
    ctx.font = 'bold 92px ' + serif;
    ctx.fillText(rank.name, 540, 1023, 872);
    ctx.strokeStyle = rank.color + '8f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(408, 1082);
    ctx.lineTo(672, 1082);
    ctx.stroke();
    ctx.fillStyle = '#ede4dc';
    ctx.font = '41px ' + serif;
    ctx.fillText('「' + rank.motto + '」', 540, 1169, 856);

    ctx.fillStyle = '#c6bfd3';
    ctx.font = '24px ' + sans;
    ctx.fillText('支线档案员小岔 · 架空设定', 540, 1333);
    return canvas;
  };
})();

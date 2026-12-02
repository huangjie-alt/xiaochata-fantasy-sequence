(function (root) {
  'use strict';
  const tiers = ['感应','留痕','引灵','成式','质变','增幅','立律','逆律','近神','神座'];
  const wideAreaGods = ['fate', 'stars', 'flame', 'dream'];
  const paths = root.STAGE_IDENTITY.map(({ key, name, symbol, color, insight, titles, mottos, potions }, pathIndex) => ({
    key, name, symbol, color, insight,
    ranks: titles.map((title, round) => {
      const rank = 9 - round;
      const wide = rank === 0 && wideAreaGods.includes(key);
      const lore = root.DUEL_LORE[key][round];
      return {
        id: key + '-' + rank, name: title, rank, title, path: name, symbol, color, pathIndex,
        subtitle: name + '途径 · 序列 ' + rank,
        potion: potions[round - 1] || null,
        tier: tiers[round],
        motto: mottos[round],
        summary: mottos[round],
        ...lore,
        portrait: 'art/' + key + '-' + rank + '.webp',
        scope: wide ? '可大范围使用' : rank <= 5 ? '一对一决斗' : '单体或个人范围',
      };
    }),
  }));
  root.PATHS = paths;
})(typeof window === 'undefined' ? globalThis : window);

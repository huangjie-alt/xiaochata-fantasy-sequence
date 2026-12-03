(function (root) {
  'use strict';
  const tiers = ['感应','留痕','引灵','成式','质变','增幅','立律','逆律','近神','神座'];
  const paths = root.STAGE_IDENTITY.map(({ key, name, symbol, color, insight, titles, mottos, potions }, pathIndex) => {
    const { symbolism, branches, stages } = root.PATH_LORE[key];
    const ranks = titles.map((title, round) => {
      const rank = 9 - round;
      const { power, ability, scene, cost, counter, summary, divinity, kingdom, wide } = stages[round];
      return {
        id: key + '-' + rank, name: title, rank, title, path: name, symbol, color, pathIndex,
        subtitle: name + '途径 · 序列 ' + rank,
        potion: potions[round - 1] || null,
        tier: tiers[round],
        motto: mottos[round],
        summary: mottos[round],
        powerName: power, power: ability, scene, cost, release: counter, brief: summary,
        ...(divinity ? { divinity, kingdom } : {}),
        ...(wide ? { wide } : {}),
        portrait: 'art/' + key + '-' + rank + '.webp',
        scope: wide ? '可大范围使用' : rank <= 5 ? '一对一决斗' : '单体或个人范围',
      };
    });
    return { key, name, symbol, color, insight, symbolism, branches, ranks };
  });
  root.PATHS = paths;
})(typeof window === 'undefined' ? globalThis : window);

(function (root) {
  'use strict';
  const tiers = ['感应', '留痕', '引灵', '成式', '质变', '增幅', '专属武器', '武器进阶', '近神', '神座'];
  const paths = root.STAGE_IDENTITY.map(({ key, name, domain, category, motive, symbol, color, insight, mottos }, pathIndex) => {
    const { symbolism, stages, overview } = root.PATH_LORE[key];
    const weapon = stages[6].weapon;
    const ranks = stages.map(({ rank, title, skills, cost, cardCost, counter, kingdom, wide }, round) => {
      const first = skills[0];
      return {
        id: key + '-' + rank, name: title, rank, title, path: name, profession: name, domain, category, motive, symbol, color, pathIndex,
        subtitle: name + '途径 · 序列 ' + rank,
        potion: stages[round - 1]?.nextPotion || null,
        nextPotion: stages[round].nextPotion,
        tier: tiers[round],
        motto: mottos[round],
        summary: mottos[round],
        skills, cost, cardCost,
        powerName: first.name, power: first.ability, scene: first.scene, release: counter || '',
        brief: skills.map(skill => skill.name).join(' · '),
        ...(rank <= 3 ? { weapon: rank === 3 ? weapon : { name: weapon.name } } : {}),
        ...(kingdom ? { divinity: first.ability, kingdom } : {}),
        ...(wide ? { wide } : {}),
        portrait: 'art/' + key + '-' + rank + '.webp',
        scope: wide ? '可大范围使用' : rank <= 6 ? '一对一决斗' : '单体或个人范围',
      };
    });
    return { key, name, profession: name, domain, category, motive, symbol, color, insight, symbolism, weapon, overview, ranks };
  });
  root.PATHS = paths;
})(typeof window === 'undefined' ? globalThis : window);

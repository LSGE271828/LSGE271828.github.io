const roster = [];
const names = (source) => source.trim().split(/\s+/);
function add(group, entries) {
  for (const [name, rarity, field] of entries) {
    const existing = roster.find(card => card.name === name);
    if (existing) {
      existing.groups.push(group);
      continue;
    }
    roster.push({name, rarity, groups: [group], field});
  }
}
function addCohort(group, source) {
  add(group, names(source).map(entry => entry.split(':')));
}
add('实验室负责人', [
  ['朱守平', 'SB', '教授 · 多模态医学影像系统与成像方法']
]);
add('师资队伍', [
  ['曹旭', 'UR', '教授 · 生物医学光子学'],
  ['王艺涵', 'SB', '副教授 · 光声成像、磁粒子成像'],
  ['任胜寒', 'SB', '副教授 · 深度学习图像处理'],
  ['张家铭', 'SB', '准聘副教授 · 超声换能器设计与制备'],
  ['刘相宇', 'SB', '博士后 · 医学图像处理、肿瘤预后预测与联邦学习']
]);
add('博士研究生', [
  ['刘艳云', null, '医学图像处理'], ['李蕾', null, 'MPI 成像'],
  ['王其滨', null, 'MPI 成像'], ['何宁', null, 'MPI 成像'], ['郭棚跃', null, 'MPI 成像'],
  ['贺礼', 'UR', '光声成像'], ['侯凌文', null, 'MPI 成像'], ['刘凯', null, 'MPI 成像'],
  ['马庆超', 'UR', '活体氧探测、磷光寿命测氧'], ['王腾鲛', null, 'MPI 成像'],
  ['胡家玮', null, 'MPI 成像'], ['郭佳旭', null, 'FLASH 放疗'], ['张玲赫', null, 'MPI 成像'],
  ['江昊', null, 'MPI 成像'], ['王宇州', null, 'MPI 成像'], ['韦杰瀚', null, '生物医学光子学'],
  ['候尚宗', null, '多模态医学影像'], ['马梦航', null, '医学图像处理']
]);
addCohort('2022级硕士', '葛大伟 罗曼 史城隆 曾宇 黄祖健 李嘉欣 庞博 王洋 陈泽浩:UR');
addCohort('2023级硕士', '白婷婷:UR 段定泓 崔力文 刘筱奕 陈瑞涛:N 李辰璐:UR 杨森 郭妍贝');
addCohort('2024级硕士', '魏宇豪 蒋海扬 顾嘉伟 马雅莉 卢仪 王文肖:SR 王新昌 童谣 曾悦 钟炎林 林奕璇 闫冬雷 王琦 李泽伟 黄鑫');
addCohort('2021级校友', '张中豪 廖义东 郜云鹏 徐晨霄 张雪雪 文博 熊枭 李志强 麻丽 马庆超 赵展通');
addCohort('2020级校友', '王鑫 马蔚 张从耀 鲜浩楠');
addCohort('2019级校友', '栗军涛 昝克华 胡蕊 沈宇栋 周建伟 闫强');
addCohort('2018级校友', '赵桃 李晨峰 赵婧 吴昊奇 许梦璐');
add('2017级校友', [['时煜', null, '工学博士'], ...names('毛烨 陈睿博 周欣欣 马骋').map(name => [name])]);
addCohort('2016级校友', '马小雅 闫秋娟 白玉龙 王民 程健');
addCohort('2015级校友', '吕高旗 巩玉珠 李亮 鲍翠平');

function seededValue(text) {
  let value = 2166136261;
  for (const char of text) value = Math.imul(value ^ char.codePointAt(0), 16777619);
  return value >>> 0;
}

export const cards = roster.map((card, index) => ({
  ...card,
  number: String(index + 1).padStart(3, '0'),
  rarity: card.rarity ?? (seededValue('rarity:' + card.name) % 2 === 0 ? 'R' : 'SR'),
  lifespan: 70 + seededValue('lifespan:' + card.name) % 81
}));

export const odds = {N: 12, R: 54, SR: 25, SB: 7, UR: 2};
const pools = Object.fromEntries(Object.keys(odds).map(tier => [tier, cards.filter(card => card.rarity === tier)]));

export function drawCard(random = Math.random) {
  let roll = random() * 100;
  for (const [tier, weight] of Object.entries(odds)) {
    roll -= weight;
    if (roll < 0) {
      const pool = pools[tier];
      return pool[Math.floor(random() * pool.length)];
    }
  }
  throw new RangeError('抽卡随机值超出范围');
}

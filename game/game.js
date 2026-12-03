import {cards, drawCard, odds} from './roster.js';
import {paintPortrait} from './pixels.js';

const byId = id => document.getElementById(id);
const pages = [...document.querySelectorAll('[data-page]')];
const cardsByName = new Map(cards.map(card => [card.name, card]));
const cardsByNumber = new Map(cards.map(card => [card.number, card]));
const tierOrder = Object.keys(odds);
const saveKey = 'lab-archives.collection.v2';
const legacyKey = 'lab-archives.collection.v1';
const template = byId('card-template');
let storageAvailable = true;
let collection = loadCollection();
let opening = false;
let detailBack = '#collection';

function loadCollection() {
  try {
    const raw = localStorage.getItem(saveKey) ?? localStorage.getItem(legacyKey) ?? '{}';
    const result = {};
    for (const [name, value] of Object.entries(JSON.parse(raw) ?? {})) {
      const card = cardsByName.get(name);
      const count = typeof value === 'number' ? value : value?.count;
      if (!card || !Number.isSafeInteger(count) || count < 1) continue;
      const ages = Array.isArray(value?.ages)
        ? [...new Set(value.ages.filter(age => Number.isInteger(age) && age >= 0 && age <= card.lifespan))] : [];
      result[name] = {count, ages, favorite: value?.favorite === true};
    }
    return result;
  } catch {
    storageAvailable = false;
    return {};
  }
}

function updateCollection(change) {
  const update = () => {
    if (storageAvailable) collection = loadCollection();
    change(collection);
    if (storageAvailable) {
      try {
        localStorage.setItem(saveKey, JSON.stringify(collection));
      } catch {
        storageAvailable = false;
      }
    }
  };
  return navigator.locks ? navigator.locks.request(saveKey, update) : Promise.resolve(update());
}

function totals() {
  const entries = Object.entries(collection);
  return {
    cards: entries.length,
    packs: entries.reduce((sum, [, entry]) => sum + entry.count, 0),
    ur: entries.filter(([name]) => cardsByName.get(name).rarity === 'UR').length
  };
}

function setProgress() {
  const total = totals();
  const label = '已收录 ' + total.cards + ' / ' + cards.length + ' 张 · 已拆 ' + total.packs + ' 匣';
  byId('progress').textContent = label;
  byId('open-progress').textContent = label + (storageAvailable ? '' : ' · 进度仅保留在本页');
}

function cardRoute(card, age) {
  return '#card/' + card.number + (Number.isInteger(age) ? '/' + age : '');
}

function renderCard(card, entry, age, fromResults = false) {
  const node = template.content.firstElementChild.cloneNode(true);
  const button = node.querySelector('button');
  const count = entry?.count ?? 0;
  button.dataset.tier = card.rarity;
  button.toggleAttribute('data-locked', !count);
  node.querySelector('.id').textContent = 'NO.' + card.number;
  node.querySelector('.tier').textContent = card.rarity;
  paintPortrait(node.querySelector('canvas'), card.number, !count, age);
  node.querySelector('.name').textContent = card.name;
  node.querySelector('.group').textContent = card.groups.join(' / ');
  node.querySelector('.age').textContent = Number.isInteger(age)
    ? '抽到时 ' + age + ' 岁 · 总寿命 ' + card.lifespan + ' 岁'
    : count ? '总寿命 ' + card.lifespan + ' 岁' : '';
  node.querySelector('.count').textContent = count ? (entry.favorite ? '★ ' : '') + '持有 ×' + count : '未收录';
  button.addEventListener('click', () => {
    detailBack = fromResults ? '#open' : '#collection';
    location.hash = cardRoute(card, age);
  });
  return node;
}

function renderCollection() {
  const query = byId('search').value.trim();
  const rarity = byId('rarity').value;
  const scope = byId('scope').value;
  const matches = cards.filter(card => {
    const entry = collection[card.name];
    return card.name.includes(query) && (!rarity || card.rarity === rarity) &&
      (scope === 'all' || (scope === 'owned' && entry) || (scope === 'favorites' && entry?.favorite));
  });
  byId('cards').replaceChildren(...matches.map(card => {
    const entry = collection[card.name];
    return renderCard(card, entry, entry?.ages.at(-1));
  }));
  byId('empty').hidden = matches.length !== 0;
  setProgress();
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function renderDetail(card, requestedAge) {
  const entry = collection[card.name];
  const age = entry?.ages.includes(requestedAge) ? requestedAge : entry?.ages.at(-1);
  const root = byId('detail-card');
  const portrait = element('div', '', 'detail-portrait');
  const canvas = element('canvas');
  canvas.width = 40;
  canvas.height = 36;
  canvas.setAttribute('aria-hidden', 'true');
  paintPortrait(canvas, card.number, !entry, age);
  portrait.append(canvas);
  const content = element('div', '', 'detail-info');
  const title = element('h1', card.name);
  title.id = 'detail-title';
  content.append(element('p', 'NO.' + card.number + ' · ' + card.rarity, 'eyebrow'), title,
    element('p', card.groups.join(' / '), 'muted'));
  if (card.field) content.append(element('p', card.field));
  if (entry) {
    const values = element('dl', '', 'stats');
    for (const [label, value] of [
      ['抽到时年龄', Number.isInteger(age) ? age + ' 岁' : '早期开包未记录'],
      ['总寿命', card.lifespan + ' 岁'],
      ['持有数量', entry.count + ' 张']
    ]) {
      const stat = element('div');
      stat.append(element('dt', label), element('dd', value));
      values.append(stat);
    }
    content.append(values);
    if (entry.ages.length > 1) {
      const label = element('label', '查看其他年龄 ', 'age-picker');
      const select = element('select');
      for (const value of [...entry.ages].sort((a, b) => a - b)) {
        const option = element('option', value + ' 岁');
        option.value = String(value);
        option.selected = value === age;
        select.append(option);
      }
      select.addEventListener('change', () => { location.hash = cardRoute(card, Number(select.value)); });
      label.append(select);
      content.append(label);
    }
    const favorite = element('button', entry.favorite ? '★ 已收藏' : '☆ 收藏', 'favorite');
    favorite.setAttribute('aria-pressed', String(entry.favorite));
    favorite.addEventListener('click', async () => {
      favorite.disabled = true;
      try {
        await updateCollection(data => {
          if (data[card.name]) data[card.name].favorite = !data[card.name].favorite;
        });
        if (location.hash.startsWith('#card/' + card.number)) renderDetail(card, requestedAge);
      } finally {
        favorite.disabled = false;
      }
    });
    content.append(favorite);
  } else {
    content.append(element('p', '尚未收录', 'muted'));
  }
  root.dataset.tier = card.rarity;
  root.replaceChildren(portrait, content);
  byId('detail-back').href = detailBack;
  byId('detail-back').textContent = detailBack === '#open' ? '← 返回拆封' : '← 返回图鉴';
}

function renderMilestones() {
  const total = totals();
  const goals = [
    ['初次拆封', '累计拆开 1 匣', total.packs, 1],
    ['十份档案', '收录 10 位成员', total.cards, 10],
    ['金色档案', '收录 1 张 UR 卡', total.ur, 1],
    ['百次拆封', '累计拆开 100 匣', total.packs, 100],
    ['全员归档', '收录全部成员', total.cards, cards.length]
  ];
  byId('badges').replaceChildren(...goals.map(([name, description, value, goal]) => {
    const row = element('li', '', 'badge');
    const bar = element('progress');
    bar.max = goal;
    bar.value = Math.min(value, goal);
    bar.setAttribute('aria-label', name);
    row.append(element('strong', name), element('p', description, 'muted'), bar,
      element('span', value >= goal ? '已达成' : value + ' / ' + goal));
    return row;
  }));
}

function renderPage() {
  const [route, number, age] = (location.hash.slice(1) || 'open').split('/');
  const card = route === 'card' ? cardsByNumber.get(number) : null;
  const page = card ? 'detail' : ['open','collection','milestones','packs'].includes(route) ? route : 'collection';
  for (const section of pages) section.hidden = section.id !== page;
  for (const link of document.querySelectorAll('[data-nav]')) {
    if (link.dataset.nav === (card ? 'collection' : page)) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  setProgress();
  if (page === 'collection') renderCollection();
  if (page === 'milestones') renderMilestones();
  if (card) renderDetail(card, age === undefined ? undefined : Number(age));
  window.scrollTo(0, 0);
}

async function openPacks(count) {
  if (opening) return;
  opening = true;
  const buttons = [byId('open-one'), byId('open-five')];
  buttons.forEach(button => { button.disabled = true; });
  const machine = byId('machine');
  byId('results').hidden = true;
  byId('announcement').textContent = '档案匣正在解封…';
  const pulled = Array.from({length: count}, () => {
    const card = drawCard();
    return {card, age: Math.floor(Math.random() * (card.lifespan + 1))};
  });
  machine.dataset.tier = tierOrder[Math.max(...pulled.map(({card}) => tierOrder.indexOf(card.rarity)))];
  machine.classList.add('opening');
  try {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    await Promise.all([
      updateCollection(data => {
        for (const {card, age} of pulled) {
          const entry = data[card.name] ??= {count: 0, ages: [], favorite: false};
          entry.count++;
          entry.ages = entry.ages.filter(value => value !== age);
          entry.ages.push(age);
        }
      }),
      new Promise(resolve => setTimeout(resolve, reduced ? 20 : 1040))
    ]);
    byId('draws').replaceChildren(...pulled.map(({card, age}, i) => {
      const node = renderCard(card, collection[card.name], age, true);
      node.style.setProperty('--delay', i * 82 + 'ms');
      return node;
    }));
    byId('results').hidden = false;
    byId('announcement').textContent = pulled.map(({card}) => card.name + ' ' + card.rarity).join('、')
      + (storageAvailable ? '' : '。浏览器暂时无法保存进度。');
    setProgress();
    if (!byId('collection').hidden) renderCollection();
    if (!byId('milestones').hidden) renderMilestones();
    if (!byId('open').hidden) byId('results').scrollIntoView({block: 'nearest'});
  } catch {
    byId('announcement').textContent = '开包未完成，请重试。';
  } finally {
    machine.classList.remove('opening');
    buttons.forEach(button => { button.disabled = false; });
    opening = false;
  }
}

byId('open-one').addEventListener('click', () => openPacks(1));
byId('open-five').addEventListener('click', () => openPacks(5));
byId('search').addEventListener('input', renderCollection);
byId('rarity').addEventListener('change', renderCollection);
byId('scope').addEventListener('change', renderCollection);
window.addEventListener('hashchange', renderPage);
window.addEventListener('storage', event => {
  if (event.key !== saveKey || !storageAvailable) return;
  collection = loadCollection();
  renderPage();
});
byId('odds').append(...Object.entries(odds).map(([tier, chance]) => {
  const row = element('div');
  row.append(element('dt', tier === 'SB' ? 'SB · 师资纪念' : tier), element('dd', chance + '%'));
  return row;
}));
renderPage();

import {cards, drawCard, odds} from './roster.js';

const byId = id => document.getElementById(id);
const saveKey = 'lab-archives.collection.v1';
const cardsByName = new Map(cards.map(card => [card.name, card]));
const template = byId('card-template');
let collection = loadCollection();
let storageAvailable = true;

function loadCollection() {
  try {
    const stored = JSON.parse(localStorage.getItem(saveKey) ?? '{}');
    return Object.fromEntries(Object.entries(stored ?? {}).filter(([name, count]) =>
      cardsByName.has(name) && Number.isSafeInteger(count) && count > 0));
  } catch {
    return {};
  }
}

function saveDraws(pulled) {
  const update = () => {
    if (storageAvailable) collection = loadCollection();
    for (const card of pulled) collection[card.name] = (collection[card.name] ?? 0) + 1;
    try {
      localStorage.setItem(saveKey, JSON.stringify(collection));
    } catch {
      storageAvailable = false;
    }
  };
  if (navigator.locks) return navigator.locks.request(saveKey, update);
  return update();
}

function renderCard(card, count, result = false) {
  const node = template.content.firstElementChild.cloneNode(true);
  node.dataset.tier = card.rarity;
  node.toggleAttribute('data-locked', count === 0);
  node.querySelector('.id').textContent = 'NO. ' + card.number;
  node.querySelector('.tier').textContent = card.rarity;
  node.querySelector('.monogram').textContent = count ? card.name[0] : '·';
  node.querySelector('.name').textContent = card.name;
  node.querySelector('.group').textContent = card.groups.join(' / ');
  const field = node.querySelector('.field');
  field.textContent = card.field ?? '';
  field.hidden = !card.field;
  node.querySelector('.lifespan').textContent = count ? '虚构寿命 ' + card.lifespan + ' 岁' : '';
  node.querySelector('.count').textContent = count ? (result ? '累计 ×' : '持有 ×') + count : '未收录';
  return node;
}

function renderCollection() {
  const query = byId('search').value.trim();
  const rarity = byId('rarity').value;
  const onlyOwned = byId('owned').checked;
  const matches = cards.filter(card => card.name.includes(query)
    && (!rarity || card.rarity === rarity) && (!onlyOwned || collection[card.name]));
  byId('cards').replaceChildren(...matches.map(card => renderCard(card, collection[card.name] ?? 0)));
  byId('empty').hidden = matches.length !== 0;
  byId('progress').textContent = '已收录 ' + Object.keys(collection).length + ' / ' + cards.length + ' 张'
    + ' · 已开 ' + Object.values(collection).reduce((sum, count) => sum + count, 0) + ' 包';
}

async function openPacks(count) {
  const buttons = [byId('open-one'), byId('open-five')];
  buttons.forEach(button => button.disabled = true);
  const pulled = Array.from({length: count}, () => drawCard());
  try {
    await saveDraws(pulled);
    byId('draws').replaceChildren(...pulled.map(card => renderCard(card, collection[card.name], true)));
    byId('results').hidden = false;
    byId('announcement').textContent = pulled.map(card => card.name + ' ' + card.rarity).join('、')
      + (storageAvailable ? '' : '。浏览器暂时无法保存进度。');
    renderCollection();
    byId('results').scrollIntoView({block: 'nearest'});
  } finally {
    buttons.forEach(button => button.disabled = false);
  }
}

byId('open-one').addEventListener('click', () => openPacks(1));
byId('open-five').addEventListener('click', () => openPacks(5));
byId('search').addEventListener('input', renderCollection);
byId('rarity').addEventListener('change', renderCollection);
byId('owned').addEventListener('change', renderCollection);
window.addEventListener('storage', event => {
  if (event.key !== saveKey || !storageAvailable) return;
  collection = loadCollection();
  renderCollection();
});
byId('odds').textContent = Object.entries(odds).map(([tier, chance]) =>
  (tier === 'SB' ? 'SB（师资纪念）' : tier) + ' ' + chance + '%').join(' · ');
renderCollection();

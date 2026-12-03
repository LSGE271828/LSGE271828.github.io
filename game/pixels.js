const tones = ['#f2be97', '#d89e78', '#f2ceaa', '#bf8767', '#dfad94'];
const hairs = ['#30213d', '#362539', '#2b2943', '#4b3034', '#34304c'];
const coats = ['#649caf', '#bd849c', '#7b89bb', '#7ba992', '#bc9869', '#a584b6'];

export function paintPortrait(canvas, number, locked = false, age) {
  const ctx = canvas.getContext('2d');
  const seed = Number(number) * 137;
  const skin = tones[seed % tones.length];
  const hair = age >= 65 ? '#aaa5bc' : hairs[Math.floor(seed / 3) % hairs.length];
  const coat = coats[Math.floor(seed / 2) % coats.length];
  const ox = seed % 3 - 1;
  function box(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x + ox, y, w, h);
  }
  ctx.clearRect(0, 0, 40, 36);
  for (let x = 0; x < 40; x += 4) {
    for (let y = 0; y < 34; y += 4) {
      if ((x + y + seed) % 3 === 0) box(x, y, 1, 1, '#44465b');
    }
  }
  box(8, 33, 24, 2, '#25263b');
  if (locked) {
    box(16, 8, 8, 2, '#51506a');
    box(14, 10, 12, 12, '#51506a');
    box(12, 24, 16, 7, '#51506a');
    box(15, 22, 10, 2, '#51506a');
    return;
  }
  ctx.save();
  if (age < 13) {
    ctx.translate(5, 8);
    ctx.scale(.75, .75);
  }
  const outline = '#241d31';
  box(16, 6, 8, 2, outline);
  box(14, 8, 12, 2, outline);
  box(13, 10, 14, 10, outline);
  box(15, 20, 10, 4, outline);
  box(15, 10, 10, 10, skin);
  box(17, 20, 6, 3, skin);
  box(15, 8, 10, 3, hair);
  box(14, 10, 12, 3, hair);
  if (seed % 4 === 0) {
    box(14, 12, 2, 7, hair);
    box(24, 11, 2, 8, hair);
  } else if (seed % 4 === 1) {
    box(15, 12, 8, 2, hair);
    box(15, 14, 2, 2, hair);
  } else if (seed % 4 === 2) {
    box(17, 6, 6, 3, hair);
    box(23, 11, 3, 4, hair);
  } else {
    box(14, 12, 3, 4, hair);
    box(22, 11, 4, 2, hair);
  }
  box(17, 15, 1, 2, outline);
  box(22, 15, 1, 2, outline);
  box(19, 19, 2, 1, '#a05866');
  if (seed % 5 === 0) {
    box(16, 15, 3, 1, '#514661');
    box(21, 15, 3, 1, '#514661');
    box(19, 16, 2, 1, '#514661');
  }
  box(13, 23, 14, 2, outline);
  box(11, 25, 18, 8, outline);
  box(13, 25, 14, 7, coat);
  box(17, 24, 6, 2, '#f0e6d9');
  box(19, 26, 2, 6, '#45405d');
  box(24, 27, 2, 2, '#e5db9c');
  ctx.restore();
}

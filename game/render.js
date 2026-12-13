// Emberdeep — DOM rendering. game.js owns the rules; this file only draws S.
// Every render rebuilds the visible screen from state, so any state change
// is one render() call away.

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined && text !== null) n.textContent = text;
  return n;
}

function render() {
  renderHud();
  renderScreen();
  renderHand();
  renderLog();
  showPops();
}

function renderHud() {
  const hud = document.getElementById('hud');
  hud.innerHTML = '';
  hud.appendChild(el('div', 'hud-title', '🔥 EMBERDEEP'));
  const mid = el('div', 'hud-mid');
  const hpWrap = el('div', 'hp-wrap');
  hpWrap.appendChild(el('span', 'hp-label', 'HP ' + S.hp + ' / ' + S.maxHp));
  const bar = el('div', 'hp-bar');
  const fill = el('div', 'hp-fill');
  fill.style.width = Math.max(0, (S.hp / S.maxHp) * 100) + '%';
  bar.appendChild(fill);
  hpWrap.appendChild(bar);
  if (S.screen === 'combat') {
    hpWrap.appendChild(el('span', 'block-badge', '🛡️ ' + S.block));
  }
  mid.appendChild(hpWrap);
  hud.appendChild(mid);
  const right = el('div', 'hud-right');
  right.appendChild(el('span', 'hud-floor', S.screen === 'title' ? 'A lantern-lit deckbuilder' : 'Floor ' + (S.floor + 2) + ' / 8'));
  if (S.screen === 'combat') {
    right.appendChild(el('span', 'hud-energy', '⚡ ' + S.energy + ' / ' + S.maxEnergy));
  }
  right.appendChild(el('span', 'hud-deck', '🂠 Deck ' + S.drawPile.length + ' · Discard ' + S.discardPile.length));
  hud.appendChild(right);
}

function renderScreen() {
  const scr = document.getElementById('screen');
  scr.innerHTML = '';
  if (S.screen === 'title') renderTitle(scr);
  else if (S.screen === 'map') renderMap(scr);
  else if (S.screen === 'combat') renderCombat(scr);
  else if (S.screen === 'reward') renderReward(scr);
  else if (S.screen === 'rest') renderRest(scr);
  else if (S.screen === 'event') renderEvent(scr);
  else if (S.screen === 'victory' || S.screen === 'defeat') renderEnd(scr);
}

function renderTitle(scr) {
  const box = el('div', 'panel title-panel');
  box.appendChild(el('h1', 'game-title', '🔥 EMBERDEEP'));
  box.appendChild(el('p', 'subtitle', 'A lantern-lit roguelike deckbuilder'));
  const how = el('div', 'howto');
  how.innerHTML =
    '<p>Draft a deck of ember cards. Outwit enemies that telegraph their intents.</p>' +
    '<p>Climb eight floors of the deep and face the <b>Hollow Warden</b>.</p>' +
    '<p class="keys">Click a card, then click an enemy — or press 1–9. <b>Space</b> ends your turn.</p>';
  box.appendChild(how);
  const btn = el('button', 'big-btn', '🕯️ Begin the Descent');
  btn.addEventListener('click', newRun);
  box.appendChild(btn);
  scr.appendChild(box);
}

function renderMap(scr) {
  const box = el('div', 'panel');
  box.appendChild(el('h2', '', 'The Descent — choose your next room'));
  const mapEl = el('div', 'map');
  for (let f = S.map.length - 1; f >= 0; f--) {
    const row = el('div', 'map-row');
    row.appendChild(el('span', 'map-floor-label', 'Floor ' + (f + 1)));
    S.map[f].forEach((node) => {
      const label = roomLabel(node.type);
      const b = el('button', 'map-node ' + node.type);
      if (node.done) b.classList.add('done');
      if (node.floor === S.floor + 1) b.classList.add('available');
      else if (node.floor > S.floor + 1) b.classList.add('locked');
      b.innerHTML = '<span class="node-icon">' + label.icon + '</span><span class="node-name">' + label.name + '</span>';
      if (node.floor === S.floor + 1) {
        b.addEventListener('click', () => enterNode(node));
      }
      row.appendChild(b);
    });
    mapEl.appendChild(row);
  }
  box.appendChild(mapEl);
  const hint = el('p', 'hint', S.floor < 0
    ? 'Pick a room on Floor 1 to begin.'
    : 'Rooms cleared: ' + S.roomsCleared + '. Your deck holds ' + S.deck.length + ' cards.');
  box.appendChild(hint);
  scr.appendChild(box);
}

function renderCombat(scr) {
  const box = el('div', 'panel combat-panel');
  const top = el('div', 'combat-top');
  top.appendChild(el('div', 'turn-label', 'Turn ' + S.turn));
  const endBtn = el('button', 'end-btn', 'End Turn ⏎');
  endBtn.addEventListener('click', endTurn);
  top.appendChild(endBtn);
  box.appendChild(top);

  const foes = el('div', 'enemies');
  S.enemies.forEach((e, i) => {
    const card = el('div', 'enemy' + (e.hp <= 0 ? ' dead' : ''));
    if (S.selected) card.classList.add('targetable');
    card.setAttribute('data-enemy-idx', String(i));
    const art = el('div', 'enemy-art', e.emoji);
    art.style.background = e.color + '33';
    art.style.borderColor = e.color;
    card.appendChild(art);
    card.appendChild(el('div', 'enemy-name', e.name));
    const hpBar = el('div', 'hp-bar small');
    const fill = el('div', 'hp-fill');
    fill.style.width = Math.max(0, (e.hp / e.maxHp) * 100) + '%';
    hpBar.appendChild(fill);
    card.appendChild(hpBar);
    card.appendChild(el('div', 'enemy-hp', e.hp + ' / ' + e.maxHp + ' HP'));
    const badges = el('div', 'enemy-badges');
    if (e.block > 0) badges.appendChild(el('span', 'badge', '🛡️ ' + e.block));
    if (e.burn > 0) badges.appendChild(el('span', 'badge burn', '🔥 ' + e.burn));
    if (e.strength > 0) badges.appendChild(el('span', 'badge', '✦ ' + e.strength));
    card.appendChild(badges);
    card.appendChild(el('div', 'enemy-intent', e.hp > 0 ? 'Intent: ' + intentText(e) : 'Defeated'));
    if (S.selected && e.hp > 0) {
      card.addEventListener('click', () => playCard(S.selected, i));
    }
    foes.appendChild(card);
  });
  box.appendChild(foes);
  if (S.selected) {
    box.appendChild(el('p', 'hint target-hint', 'Choose a target — click an enemy, or press Esc to cancel.'));
  }
  scr.appendChild(box);
}

function renderReward(scr) {
  const box = el('div', 'panel');
  box.appendChild(el('h2', '', '🏆 Victory! Choose one card'));
  box.appendChild(el('p', 'hint', 'The card joins your deck for the rest of the run.'));
  const row = el('div', 'reward-row');
  S.rewardChoices.forEach((id) => {
    row.appendChild(cardElement({ uid: 'reward-' + id, id }, () => chooseReward(id)));
  });
  box.appendChild(row);
  scr.appendChild(box);
}

function renderRest(scr) {
  const box = el('div', 'panel');
  box.appendChild(el('h2', '', '🔥 A Quiet Lantern'));
  box.appendChild(el('p', '', 'A sheltered nook, warm and still. You catch your breath before the climb continues.'));
  const btn = el('button', 'big-btn', 'Rest — recover 14 HP');
  btn.addEventListener('click', restHeal);
  box.appendChild(btn);
  scr.appendChild(box);
}

function renderEvent(scr) {
  const box = el('div', 'panel');
  box.appendChild(el('h2', '', '❓ A Flicker in the Dark'));
  box.appendChild(el('p', '', 'Ahead, a small shrine glows — and beside it, a dusty cache left by some earlier delver.'));
  const row = el('div', 'event-row');
  const b1 = el('button', 'big-btn', '🕯️ Pray at the shrine — heal 10 HP');
  b1.addEventListener('click', () => eventChoice('heal'));
  const b2 = el('button', 'big-btn', '📦 Open the cache — gain a random card');
  b2.addEventListener('click', () => eventChoice('card'));
  row.appendChild(b1);
  row.appendChild(b2);
  box.appendChild(row);
  scr.appendChild(box);
}

function renderEnd(scr) {
  const box = el('div', 'panel end-panel');
  if (S.screen === 'victory') {
    box.appendChild(el('h1', 'game-title', '👑 THE WARDEN FALLS'));
    box.appendChild(el('p', '', 'The Emberdeep is quiet at last. Your lantern burns a little brighter.'));
  } else {
    box.appendChild(el('h1', 'game-title', '🕯️ THE LIGHT GUTTERS OUT'));
    box.appendChild(el('p', '', 'Wren’s lantern dies on floor ' + (S.floor + 2) + '. The deep keeps its secrets — this time.'));
  }
  const stats = el('div', 'stats');
  stats.innerHTML =
    '<span>Rooms cleared: <b>' + S.roomsCleared + '</b></span>' +
    '<span>Cards played: <b>' + S.cardsPlayed + '</b></span>' +
    '<span>Enemies defeated: <b>' + S.kills + '</b></span>' +
    '<span>Deck size: <b>' + S.deck.length + '</b></span>';
  box.appendChild(stats);
  const btn = el('button', 'big-btn', '↻ Descend Again');
  btn.addEventListener('click', newRun);
  box.appendChild(btn);
  scr.appendChild(box);
}

// ---------- hand ----------

function cardElement(card, onClick) {
  const def = cardDef(card);
  const n = el('div', 'card ' + def.type);
  if (S.selected === card.uid) n.classList.add('selected');
  if (S.screen === 'combat' && def.cost > S.energy) n.classList.add('unaffordable');
  const cost = el('div', 'card-cost', '' + def.cost);
  n.appendChild(cost);
  n.appendChild(el('div', 'card-emoji', def.emoji));
  n.appendChild(el('div', 'card-name', def.name));
  n.appendChild(el('div', 'card-text', def.text));
  if (onClick) n.addEventListener('click', onClick);
  return n;
}

function renderHand() {
  const handEl = document.getElementById('hand');
  handEl.innerHTML = '';
  if (S.screen !== 'combat') return;
  S.hand.forEach((card) => {
    handEl.appendChild(cardElement(card, () => selectCard(card.uid)));
  });
  if (S.hand.length === 0) {
    handEl.appendChild(el('div', 'hint', 'No cards in hand.'));
  }
}

// ---------- log ----------

function renderLog() {
  const logEl = document.getElementById('log');
  logEl.innerHTML = '';
  S.log.slice(-6).forEach((line) => {
    logEl.appendChild(el('div', 'log-line', line));
  });
}

// ---------- floating damage numbers ----------

function showPops() {
  const layer = document.getElementById('float-layer');
  S.pops.forEach((p) => {
    let anchor = null;
    if (p.where === 'player') {
      anchor = document.querySelector('.hp-wrap');
    } else if (p.where.indexOf('enemy:') === 0) {
      anchor = document.querySelector('[data-enemy-idx="' + p.where.slice(6) + '"] .enemy-art');
    }
    if (!anchor) return;
    const r = anchor.getBoundingClientRect();
    const span = el('span', 'float-num ' + p.kind, p.text);
    span.style.left = (r.left + r.width / 2) + 'px';
    span.style.top = (r.top + 8) + 'px';
    layer.appendChild(span);
    setTimeout(() => span.remove(), 1150);
  });
  S.pops = [];
}

// Boot: the scripts load at the end of <body>, so the DOM is ready.
init();

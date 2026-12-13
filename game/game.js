// Emberdeep — run state and combat rules.
// The whole run lives in S. Rendering lives in render.js; game.js never
// touches the DOM except through render() and the pop-up numbers it queues
// in S.pops for render() to show.

const S = {
  screen: 'title', // title | map | combat | reward | rest | event | victory | defeat
  hp: 70, maxHp: 70, energy: 3, maxEnergy: 3,
  deck: [], drawPile: [], discardPile: [], hand: [],
  enemies: [], turn: 1, block: 0, whet: 0,
  map: [], floor: -1, currentNode: null,
  rewardChoices: [], selected: null, pops: [],
  log: [], cardsPlayed: 0, kills: 0, roomsCleared: 0,
};

function log(msg) {
  S.log.push(msg);
  if (S.log.length > 40) S.log.shift();
}

// A floating number for render() to show once, e.g. { where: 'enemy:0', text: '-8', kind: 'dmg' }.
function pop(where, text, kind) {
  S.pops.push({ where, text, kind });
}

// ---------- run flow ----------

function newRun() {
  S.hp = 70; S.maxHp = 70; S.energy = 3; S.maxEnergy = 3;
  S.deck = STARTER_DECK.map(makeCard);
  S.drawPile = []; S.discardPile = []; S.hand = [];
  S.enemies = []; S.turn = 1; S.block = 0; S.whet = 0;
  S.map = buildMap(); S.floor = -1; S.currentNode = null;
  S.rewardChoices = []; S.selected = null; S.pops = [];
  S.log = []; S.cardsPlayed = 0; S.kills = 0; S.roomsCleared = 0;
  S.screen = 'map';
  log('Wren the Lantern-Keeper descends into the Emberdeep.');
  render();
}

function enterNode(node) {
  if (node.floor !== S.floor + 1) return;
  S.currentNode = node;
  const label = roomLabel(node.type);
  log('Entered a ' + label.name + ' room on floor ' + (node.floor + 1) + '.');
  if (node.type === 'fight') startCombat(fightComp(node.floor));
  else if (node.type === 'elite') startCombat(eliteComp(node.floor));
  else if (node.type === 'boss') startCombat(bossComp());
  else if (node.type === 'rest') { S.screen = 'rest'; render(); }
  else if (node.type === 'event') { S.screen = 'event'; render(); }
}

function finishRoom() {
  S.roomsCleared++;
  S.floor = S.currentNode.floor;
  S.currentNode.done = true;
  S.currentNode = null;
  S.screen = 'map';
  render();
}

// ---------- combat ----------

function startCombat(ids) {
  S.enemies = ids.map(makeEnemy);
  S.drawPile = shuffle(S.deck);
  S.discardPile = []; S.hand = [];
  S.energy = S.maxEnergy; S.block = 0; S.whet = 0; S.turn = 1; S.selected = null;
  S.enemies.forEach(rollIntent);
  S.screen = 'combat';
  log('Combat begins — ' + S.enemies.map((e) => e.name).join(', ') + '.');
  startPlayerTurn();
}

function startPlayerTurn() {
  S.block = 0;
  S.whet = 0;
  S.energy = S.maxEnergy;
  drawCards(5);
  render();
}

function drawCards(n) {
  for (let i = 0; i < n; i++) {
    if (S.drawPile.length === 0) {
      if (S.discardPile.length === 0) break;
      S.drawPile = shuffle(S.discardPile);
      S.discardPile = [];
      log('The discard pile is shuffled back into the deck.');
    }
    S.hand.push(S.drawPile.pop());
  }
}

// Clicking a card: skills play at once, attacks need a target.
function selectCard(uid) {
  const card = S.hand.find((c) => c.uid === uid);
  if (!card) return;
  const def = cardDef(card);
  if (S.selected === uid) { S.selected = null; render(); return; }
  if (def.cost > S.energy) { log('Not enough energy for ' + def.name + '.'); render(); return; }
  if (def.target === 'self') { playCard(uid, -1); return; }
  if (def.target === 'all') { playCard(uid, -1); return; }
  const alive = S.enemies.filter((e) => e.hp > 0);
  if (alive.length === 1) { playCard(uid, S.enemies.indexOf(alive[0])); return; }
  S.selected = uid;
  log(def.name + ' — choose a target.');
  render();
}

function playCard(uid, targetIdx) {
  const idx = S.hand.findIndex((c) => c.uid === uid);
  if (idx < 0) return;
  const card = S.hand[idx];
  const def = cardDef(card);
  if (def.cost > S.energy) { log('Not enough energy for ' + def.name + '.'); return; }
  S.energy -= def.cost;
  S.hand.splice(idx, 1);
  S.selected = null;
  S.cardsPlayed++;
  log('Played ' + def.name + '.');
  applyCard(card, targetIdx);
  S.discardPile.push(card);
  checkCombatEnd();
  render();
}

function applyCard(card, targetIdx) {
  const def = cardDef(card);
  const target = targetIdx >= 0 ? S.enemies[targetIdx] : null;
  const atk = (base) => base + S.whet;
  switch (card.id) {
    case 'strike': damageEnemy(target, atk(6)); break;
    case 'cinder':
      damageEnemy(target, atk(8));
      if (target && target.hp > 0) { target.burn += 2; log(target.name + ' is Burning (2).'); }
      break;
    case 'heavy': damageEnemy(target, atk(12)); break;
    case 'spark': S.enemies.forEach((e) => damageEnemy(e, atk(4))); break;
    case 'leech': damageEnemy(target, atk(5)); heal(5); break;
    case 'riposte': damageEnemy(target, atk(4)); S.block += 4; break;
    case 'backstab': damageEnemy(target, atk(7) + (target && target.burn > 0 ? 4 : 0)); break;
    case 'sneak': damageEnemy(target, atk(3)); drawCards(1); break;
    case 'nova':
      S.enemies.forEach((e) => {
        damageEnemy(e, atk(10));
        if (e.hp > 0) e.burn += 3;
      });
      log('The room burns.');
      break;
    case 'guard': S.block += 5; break;
    case 'ironwall': S.block += 11; break;
    case 'stoneskin': S.block += 7; drawCards(1); break;
    case 'secondwind': drawCards(1); S.block += 3; break;
    case 'kindle': S.energy += 2; drawCards(1); break;
    case 'focus': S.energy += 2; break;
    case 'quickstep': drawCards(2); break;
    case 'whetstone': S.whet += 4; log('Attacks deal +4 damage this turn.'); break;
    case 'rally': heal(6); drawCards(1); break;
  }
}

function damageEnemy(e, amount) {
  if (!e || e.hp <= 0 || amount <= 0) return;
  let dmg = amount;
  if (e.block > 0) {
    const absorbed = Math.min(e.block, dmg);
    e.block -= absorbed;
    dmg -= absorbed;
  }
  e.hp = Math.max(0, e.hp - dmg);
  pop('enemy:' + S.enemies.indexOf(e), '-' + dmg, 'dmg');
  if (e.hp <= 0) {
    S.kills++;
    log(e.name + ' is defeated.');
  }
}

function damagePlayer(amount, times) {
  for (let t = 0; t < (times || 1); t++) {
    if (S.hp <= 0) return;
    let dmg = amount;
    if (S.block > 0) {
      const absorbed = Math.min(S.block, dmg);
      S.block -= absorbed;
      dmg -= absorbed;
    }
    S.hp = Math.max(0, S.hp - dmg);
    pop('player', '-' + dmg, 'dmg');
  }
}

function heal(n) {
  const before = S.hp;
  S.hp = Math.min(S.maxHp, S.hp + n);
  if (S.hp > before) pop('player', '+' + (S.hp - before), 'heal');
}

function endTurn() {
  if (S.screen !== 'combat') return;
  S.discardPile.push.apply(S.discardPile, S.hand);
  S.hand = [];
  S.selected = null;
  log('— End of turn ' + S.turn + ' —');
  enemyPhase();
  if (S.hp <= 0) { defeat(); return; }
  checkCombatEnd();
  if (S.screen !== 'combat') return;
  S.turn++;
  startPlayerTurn();
}

function enemyPhase() {
  S.enemies.forEach((e) => {
    if (e.hp <= 0) return;
    e.block = 0; // an enemy's Block lasts until its own turn begins
    if (e.burn > 0) {
      const burn = e.burn;
      e.hp = Math.max(0, e.hp - burn);
      e.burn--;
      pop('enemy:' + S.enemies.indexOf(e), '-' + burn + ' 🔥', 'burn');
      log(e.name + ' takes ' + burn + ' Burn damage.');
      if (e.hp <= 0) { S.kills++; log(e.name + ' is defeated.'); return; }
    }
    const it = e.intent;
    if (!it) return;
    log(intentLine(e));
    if (it.type === 'attack') damagePlayer(it.value + e.strength, it.times || 1);
    else if (it.type === 'block') { e.block += it.value; pop('enemy:' + S.enemies.indexOf(e), '+' + it.value + ' 🛡️', 'block'); }
    else if (it.type === 'buff') { e.strength += it.value; pop('enemy:' + S.enemies.indexOf(e), '+' + it.value + ' STR', 'buff'); }
    rollIntent(e);
  });
}

function checkCombatEnd() {
  if (S.hp <= 0) { defeat(); return; }
  if (S.enemies.length > 0 && S.enemies.every((e) => e.hp <= 0)) {
    if (S.currentNode && S.currentNode.type === 'boss') { victory(); return; }
    S.rewardChoices = rollRewardChoices();
    S.screen = 'reward';
    log('Victory! Choose a card to add to your deck.');
  }
}

// ---------- rooms after a fight ----------

function chooseReward(cardId) {
  S.deck.push(makeCard(cardId));
  log('Added ' + CARD_DEFS[cardId].name + ' to the deck.');
  finishRoom();
}

function restHeal() {
  heal(14);
  log('You rest by the lantern and recover.');
  finishRoom();
}

function eventChoice(kind) {
  if (kind === 'heal') {
    heal(10);
    log('The shrine’s light mends your wounds (+10 HP).');
  } else {
    const id = REWARD_POOL[Math.floor(Math.random() * REWARD_POOL.length)];
    S.deck.push(makeCard(id));
    log('The dusty cache holds a ' + CARD_DEFS[id].name + ' — added to your deck.');
  }
  finishRoom();
}

function victory() {
  S.screen = 'victory';
  log('The Hollow Warden falls. The Emberdeep is quiet at last.');
  render();
}

function defeat() {
  S.screen = 'defeat';
  log('Wren’s lantern gutters out on floor ' + (S.floor + 2) + '.');
  render();
}

// ---------- setup ----------

function init() {
  const params = new URLSearchParams(location.search);
  const demo = params.get('demo');
  document.addEventListener('keydown', onKey);
  if (params.get('selftest')) { setTimeout(runSelfTest, 50); return; }
  if (!demo) { S.screen = 'title'; render(); return; }
  // Demo states for screenshots: real renders of the game's own code.
  newRun();
  if (demo === 'map') return;
  if (demo === 'combat') {
    S.currentNode = S.map[0][0];
    startCombat(['maw', 'soot']);
    S.hand = ['strike', 'guard', 'cinder', 'kindle', 'heavy'].map(makeCard);
    render();
    return;
  }
  if (demo === 'boss') {
    S.currentNode = S.map[7][0];
    startCombat(['warden']);
    S.hand = ['heavy', 'ironwall', 'cinder', 'guard', 'strike'].map(makeCard);
    render();
    return;
  }
  if (demo === 'reward') {
    S.floor = 0;
    S.rewardChoices = ['nova', 'ironwall', 'leech'];
    S.screen = 'reward';
    render();
    return;
  }
}

// ?selftest=1 plays through fights, an event and a rest stop with a greedy
// bot and reports the result in the page title and a #selftest div. Only
// for headless checks; normal play never passes the parameter.
function playGreedyFight() {
  let guard = 0;
  while (S.screen === 'combat' && guard++ < 30) {
    let inner = 0;
    while (S.screen === 'combat' && inner++ < 20) {
      const c = S.hand.find((h) => cardDef(h).cost <= S.energy);
      if (!c) break;
      const def = cardDef(c);
      if (def.target === 'enemy') {
        const t = S.enemies.findIndex((e) => e.hp > 0);
        if (t < 0) break;
        playCard(c.uid, t);
      } else {
        playCard(c.uid, -1);
      }
    }
    if (S.screen === 'combat') endTurn();
  }
  if (S.screen === 'reward') chooseReward(S.rewardChoices[0]);
}

function runSelfTest() {
  try {
    newRun();
    enterNode(S.map[0][0]);
    playGreedyFight();
    if (S.screen !== 'map' && S.screen !== 'defeat') {
      throw new Error('unexpected screen after fight 1: ' + S.screen);
    }
    if (S.screen === 'map') {
      enterNode(S.map[1][1]); // event room
      if (S.screen !== 'event') throw new Error('event room did not open, screen=' + S.screen);
      eventChoice('heal');
      if (S.screen !== 'map') throw new Error('event did not return to map, screen=' + S.screen);
      enterNode(S.map[2][1]); // rest room
      if (S.screen !== 'rest') throw new Error('rest room did not open, screen=' + S.screen);
      restHeal();
      if (S.screen !== 'map') throw new Error('rest did not return to map, screen=' + S.screen);
      enterNode(S.map[3][1]); // second fight, with a burn card injected
      if (S.screen === 'combat') S.hand.push(makeCard('cinder'));
      playGreedyFight();
      if (S.screen !== 'map' && S.screen !== 'defeat') {
        throw new Error('unexpected screen after fight 2: ' + S.screen);
      }
    }
    const msg = 'SELFTEST OK screen=' + S.screen + ' hp=' + S.hp + ' deck=' + S.deck.length + ' kills=' + S.kills + ' rooms=' + S.roomsCleared;
    document.title = msg;
    const d = document.createElement('div');
    d.id = 'selftest';
    d.textContent = msg;
    document.body.appendChild(d);
  } catch (err) {
    const msg = 'SELFTEST FAIL ' + err.message;
    document.title = msg;
    const d = document.createElement('div');
    d.id = 'selftest';
    d.textContent = msg;
    document.body.appendChild(d);
  }
}

function onKey(ev) {
  if (S.screen === 'combat') {
    if (ev.key >= '1' && ev.key <= '9') {
      const card = S.hand[Number(ev.key) - 1];
      if (card) selectCard(card.uid);
    } else if (ev.key === ' ' || ev.key === 'Enter') {
      ev.preventDefault();
      endTurn();
    } else if (ev.key === 'Escape') {
      S.selected = null;
      render();
    }
  } else if (S.screen === 'title' && (ev.key === 'Enter' || ev.key === ' ')) {
    ev.preventDefault();
    newRun();
  }
}

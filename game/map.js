// Emberdeep — the map of rooms.
// Eight floors. The player climbs from floor 0 to the boss on floor 7, picking
// any room on the next floor each time. A room's type decides what happens
// when it is entered: fight, elite fight, rest, event, or the boss.

// Each row lists the rooms on that floor, left to right.
const FLOOR_DEFS = [
  [{ type: 'fight' }, { type: 'fight' }],
  [{ type: 'fight' }, { type: 'event' }, { type: 'fight' }],
  [{ type: 'fight' }, { type: 'rest' }, { type: 'fight' }],
  [{ type: 'elite' }, { type: 'fight' }],
  [{ type: 'fight' }, { type: 'event' }, { type: 'fight' }],
  [{ type: 'fight' }, { type: 'rest' }, { type: 'fight' }],
  [{ type: 'elite' }, { type: 'fight' }],
  [{ type: 'boss' }],
];

function buildMap() {
  return FLOOR_DEFS.map((row, f) =>
    row.map((n, i) => ({ id: 'f' + f + 'n' + i, floor: f, type: n.type, x: i, done: false }))
  );
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

// Which enemies a normal fight on this floor holds. Deeper floors hit harder.
function fightComp(floor) {
  if (floor <= 1) return [pick(['soot', 'bat'])];
  if (floor <= 4) {
    return Math.random() < 0.5
      ? [pick(['maw', 'husk'])]
      : [pick(['soot', 'bat']), pick(['soot', 'bat'])];
  }
  return [pick(['maw', 'husk']), pick(['soot', 'bat'])];
}

// Elite rooms: the Gloom Stalker, joined by an Ember Bat on the later floor.
function eliteComp(floor) {
  return floor >= 6 ? ['stalker', 'bat'] : ['stalker'];
}

// The final room: the Hollow Warden, alone.
function bossComp() {
  return ['warden'];
}

// Label and icon for a room type, used on the map and in the log.
function roomLabel(type) {
  if (type === 'fight') return { icon: '⚔️', name: 'Fight' };
  if (type === 'elite') return { icon: '💀', name: 'Elite' };
  if (type === 'rest') return { icon: '🔥', name: 'Rest' };
  if (type === 'event') return { icon: '❓', name: 'Event' };
  if (type === 'boss') return { icon: '👑', name: 'Boss' };
  return { icon: '•', name: type };
}

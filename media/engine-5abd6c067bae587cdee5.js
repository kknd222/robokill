'use strict';
const difficulties = [
  { name: '休闲', damage: 50 },
  { name: '轻松', damage: 75 },
  { name: '标准', damage: 100 },
  { name: '挑战', damage: 125 },
]
const difficultyIndex = (p) =>
  Number.isInteger(p.difficulty) && difficulties[p.difficulty] ? p.difficulty : 1
const shieldMax = (level) => 100 + (level - 1) * 10
const xpTarget = (level) => 500 * level * (level + 1)
const weapons = [
  ['爆能枪', 'blaster', [1, 2, 3], [20, 17, 14], 'shoot', 'blasterbullet', 1],
  ['霰弹枪', 'shotgun', [2, 3, 5], [50, 60, 70], 'shotgunShoot', 'shotgunbullet', 4],
  ['脉冲枪', 'pulsegun', [10, 15, 20], [20, 20, 20], 'pulseShoot', 'pulsebullet', 1],
  ['激光炮', 'lazer', [35, 45, 55], [80, 80, 80], 'laserShoot', 'laser', 1],
  ['榴弹炮', 'grenade', [10, 20, 30], [60, 70, 80], 'grenadeShoot', 'grenadebullet', 1],
  ['脉冲霰弹枪', 'knockback', [13, 18, 24], [50, 50, 50], 'plasmaShotgunFire', 'pulseshotgunbullet', 4],
  ['撕裂者', 'p_lazer', [40, 55, 70], [30, 30, 30], 'shredderFire', 'rapidlazer_bullet', 1],
]
const enemyImages = {
  Grunt: 'grunt_head',
  ShootingGrunt: 'grunt_head_2',
  Hulk: 'hulk_head001',
  Spawn: 'spawn',
  HoverSpawn: 'hoverspawn',
  Turret: 'turrettop',
  BigTurret: 'turrettop_2',
  Spider: 'spider001',
  SpiderSpit: 'spider_spit',
  SpiderGunner: 'spidergunner',
  Swarm: 'swarm001',
  Hover: 'fly_bot',
  HoverSwarm: 'hoverswarm',
  HoverSwarm2: 'hoverswarm2',
  HoverSwarmGun: 'hoverswarm_gun',
  BigFlyBot: 'flybot_2',
  Walker: 'walker',
  Jumper: 'jumper001',
  MineLayer: 'minelayer',
  Sleeper: 'sleeper',
  Inertia: 'inertia',
  Beserker: 'beserker',
  GunFighter: 'hunter_head',
  Boss: 'boss_head',
  ComsTower: 'coms_tower',
}

// Tiers use the level displayed on the HUD. The original generator uses a zero-based player level.
const requirements = [
  [1, 3, 8],
  [2, 6, 12],
  [20, 25, 30],
  [16, 21, 26],
  [5, 10, 15],
  [27, 32, 37],
  [30, 35, 40],
]

const upgrades = [
  {
    name: '防暴盾',
    icon: 'itemshield',
    low: 4,
    high: 24,
    cost: 100,
    start: 1,
    label: '% 正面减伤',
  },
  {
    name: '护盾充能器',
    icon: 'itemrecharge',
    low: 5,
    high: 48,
    cost: 60,
    start: 0,
    label: ' 护盾（每次清场）',
  },
  { name: '金币探测器', icon: 'itemmoregold', low: 4, high: 32, cost: 50, start: 3, label: '% 金币收益' },
  {
    name: '稀有武器探测器',
    icon: 'itemmagicfind',
    low: 4,
    high: 16,
    cost: 200,
    start: 4,
    label: '% 掉落率',
  },
  {
    name: '复仇引爆器',
    icon: 'itemrevenge',
    low: 15,
    high: 160,
    cost: 4,
    start: 2,
    label: ' 范围伤害（护盾低于 10% 时触发一次）',
  },
  {
    name: '紧急维修包',
    icon: 'itemmedkit',
    low: 20,
    high: 480,
    cost: 2,
    start: 0,
    label: ' 护盾（低于 25% 时触发一次）',
  },
]
const isGun = (g) => g.type < weapons.length
const item = (type, tier = 0) =>
  type < 7 ? { type, tier, mods: {} } : { type, tier: 0, attribute: upgrades[type - 7].low }
const itemName = (g) =>
  isGun(g) ? ['轻型', '中型', '重型'][g.tier] + weapons[g.type][0] : upgrades[g.type - 7].name

const icon = (g) => (isGun(g) ? weapons[g.type][1] + ['', '_2', '_3'][g.tier] : upgrades[g.type - 7].icon)
const minLevel = (g) => (isGun(g) ? requirements[g.type][g.tier] : 1)

function modifierOptions(type, natural = false) {
  const options = []
  if (![3, 4].includes(type)) options.push(['pierce', '穿透'])
  options.push(['rate', '射速', 10, natural ? 20 : 35])
  if (![3, 4, 6].includes(type)) options.push(['knock', '击退'])
  if (type !== 4) options.push(['freeze', '冻结'])
  if (type !== 3) options.push(['speed', '弹速', 20, 75])
  if (!natural) {
    options.push(['damage', '伤害', 5, 25], ['crit', '暴击率', 5, 20])
    if ([3, 4].includes(type)) options.push(['radius', '爆炸范围', 10, 30])
  }
  return options
}

const weaponSlots = 8
const bagStart = weaponSlots + 16
const pageSize = 28
const bagPages = 5
const inventorySize = bagStart + pageSize * bagPages
const pageStart = (page) => bagStart + page * pageSize
const masteryVersion = 3
const masteryLimit = (g) => 100 + (minLevel(g) - 1) * 5
function scaledMastery(xp, previousLimit, newLimit) {
  if (!Number.isInteger(xp) || xp < 0 || xp > previousLimit) throw new Error('武器经验超出范围')
  if (xp === previousLimit) return newLimit
  return Math.min(newLimit - 1, Math.round((xp * newLimit) / previousLimit))
}
const masteryDamage = (g) => (g.xp === masteryLimit(g) ? 2 : 1)
const fusionLimit = (g) => g.tier + 3
const modCount = (g) => Object.values(g.mods || {}).filter(Boolean).length
const stat = (g) => g.attribute ?? upgrades[g.type - 7].low
const grade = (g) => Math.min(7, Math.floor((7 * stat(g)) / upgrades[g.type - 7].high))
function sortBag(items) {
  const bag = items.slice(bagStart, inventorySize).filter(Boolean)
  bag.sort((a, b) => {
    if (a.type !== b.type) return a.type - b.type
    if (!isGun(a)) return stat(b) - stat(a)
    return b.tier - a.tier || modCount(b) - modCount(a) || (b.xp || 0) - (a.xp || 0)
  })
  for (let i = bagStart; i < inventorySize; i++) items[i] = bag[i - bagStart] ?? null
}
function fits(g, i) {
  return !g || i >= bagStart || i < weaponSlots === isGun(g)
}
function migrateInventory(profiles) {
  for (const profile of profiles) {
    const old = profile?.hero?.items
    if (!Array.isArray(old)) continue
    if (old.length === 36) {
      const items = Array(inventorySize).fill(null)
      old.forEach((gear, i) => {
        const target = i < 4 ? i : i < 8 ? weaponSlots + i - 4 : bagStart + i - 8
        items[target] = gear
      })
      profile.hero.items = items
    }
    if (profile.masteryVersion === masteryVersion) continue
    if (profile.masteryVersion != null && profile.masteryVersion !== 2)
      throw new Error('无法识别的武器经验版本')
    for (const g of profile.hero.items) {
      if (!g || !isGun(g) || g.xp == null) continue
      const previousLimit = profile.masteryVersion === 2 ? [100, 160, 240][g.tier] : 100
      g.xp = scaledMastery(g.xp, previousLimit, masteryLimit(g))
    }
    profile.masteryVersion = masteryVersion
  }
}
function accessoryBonus(items, index) {
  const values = items
    .slice(weaponSlots, bagStart)
    .filter((g) => g?.type === 7 + index)
    .map(stat)
  const total = values.reduce((sum, v) => sum + v, 0)
  if (index === 0) return Math.min(96, total)
  if (index !== 3) return total
  // Retain the original stacking curve for up to four equal detectors.
  values.sort((a, b) => b - a)
  return Math.round(values.reduce((sum, value, i) => sum + value * Math.max(0.2, 1 - 0.2 * i), 0) * 10) / 10
}
function accessoryStats(items) {
  const [armor, regen, cash, drop, revenge, repair] = upgrades.map((_, i) => accessoryBonus(items, i))
  return [
    ['正面护甲', armor + '%'],
    ['清场回复', '+' + regen],
    ['装备掉率', '+' + drop + '%'],
    ['金币收益', '+' + cash + '%'],
    ['复仇伤害', revenge],
    ['维修储备', repair],
  ]
}
function fusionOptions(main) {
  const full = modCount(main) >= fusionLimit(main)
  const choices = modifierOptions(main.type).filter(([key, , , max]) => {
    const current = main.mods?.[key]
    return full ? current > 0 && current < max : !current
  })
  return { choices, full }
}
function fusionPlan(main, material) {
  if (!main || !material || main === material || main.type !== material.type) return null
  if (!isGun(main)) {
    if (grade(main) !== grade(material)) return null
    const info = upgrades[main.type - 7]
    const best = Math.max(stat(main), stat(material))
    if (best >= info.high) return null
    const value = Math.min(info.high, best + Math.ceil((info.high - info.low) / 8))
    return { value, label: info.name + ' ' + stat(main) + ' → ' + value }
  }
  if (main.tier !== material.tier) return null
  const { choices, full } = fusionOptions(main)
  if (!choices.length) return null
  const xp = Math.min(masteryLimit(main), (main.xp || 0) + Math.floor((material.xp || 0) / 4))
  return { choices, full, xp, label: full ? '随机强化 1 条数值' : '随机新增 1 条词条' }
}
function fuse(items, target, source) {
  if (source < bagStart || source >= inventorySize) return false
  const main = items[target]
  const plan = fusionPlan(main, items[source])
  if (!plan) return false
  if (isGun(main)) {
    const [key, title, min, max] = plan.choices[Math.floor(Math.random() * plan.choices.length)]
    const previous = main.mods?.[key] || 0
    let value = true
    if (max) {
      const low = plan.full ? previous + 1 : min
      const high = plan.full ? Math.min(max, previous + 5) : max
      value = Math.min(max, low + Math.floor(Math.random() * (high - low + 1)))
    }
    main.mods = { ...main.mods, [key]: value }
    plan.label = title + (plan.full ? ' +' + previous + '% →' : '') + (max ? ' +' + value + '%' : '')
    main.xp = plan.xp
  } else main.attribute = plan.value
  items[source] = null
  return plan.label
}

function validGear(g) {
  if (!g || !Number.isInteger(g.type) || g.type < 0 || g.type >= 7 + upgrades.length) return false
  if (!isGun(g)) return g.attribute == null || Number.isFinite(g.attribute)
  if (![0, 1, 2].includes(g.tier)) return false
  if (g.xp !== undefined && (!Number.isInteger(g.xp) || g.xp < 0 || g.xp > masteryLimit(g))) return false
  if (g.mods == null) return true
  return (
    typeof g.mods === 'object' &&
    !Array.isArray(g.mods) &&
    Object.entries(g.mods).every(([key, value]) => {
      if (key === 'rate' || key === 'speed') return Number.isFinite(value) && value >= 0 && value < 100
      if (['damage', 'crit', 'radius'].includes(key)) {
        const option = modifierOptions(g.type).find(([name]) => name === key)
        return !!option && Number.isInteger(value) && value >= option[2] && value <= option[3]
      }
      return ['pierce', 'freeze', 'knock'].includes(key) && typeof value === 'boolean'
    })
  )
}
const validPoint = (p) => Number.isFinite(p?.x) && Number.isFinite(p?.y)
function validRoom(state) {
  if (
    !state ||
    (state.lesson != null &&
      (!['inventory', 'map', 'shop'].includes(state.lesson.key) || !Number.isFinite(state.lesson.left))) ||
    (state.xpToShow != null && (!Number.isFinite(state.xpToShow) || state.xpToShow < 0)) ||
    ![state.foes, state.props, state.loot, state.stations, state.scars ?? []].every(
      (list) => Array.isArray(list) && list.every(validPoint),
    )
  )
    return false
  for (const e of state.foes) {
    if (
      !Object.hasOwn(enemyImages, e.type) ||
      !Number.isFinite(e.hp) ||
      !Number.isFinite(e.walk) ||
      e.walk < 0 ||
      ![0, 1, 2, 3].includes(e.rank ?? 0)
    )
      return false
    if (typeof e.type !== 'string') return false
    if (e.cover != null && (!Number.isFinite(e.cover) || e.cover > 10)) return false
    if (e.production && !Object.hasOwn(enemyImages, e.production)) return false
    if (e.destination && !validPoint(e.destination)) return false
    if (e.patrol != null && (!Array.isArray(e.patrol) || !e.patrol.every(validPoint))) return false
    if (
      e.guns &&
      (!Array.isArray(e.guns) || e.guns.length !== 2 || !e.guns.every((g) => Number.isFinite(g?.hp)))
    )
      return false
    if (e.legs != null && (!Number.isFinite(e.legs) || e.legs < 0 || e.legs > 1)) return false
  }
  if (state.bossWreck && (!validPoint(state.bossWreck) || !Number.isFinite(state.bossWreck.time)))
    return false
  if (
    !state.stations.every((s) =>
      ['ShopTile', 'OpenChest', 'RespawnPoint', 'Shuttle', 'Ship'].includes(s.type),
    )
  )
    return false
  if (
    !state.props.every((p) => Number.isInteger(p.n) && world.lookup.FloorProp[p.n] && Number.isFinite(p.hp))
  )
    return false
  if (
    !state.loot.every((l) =>
      l.type === 'Gear'
        ? validGear(l.gear)
        : ['KeyPlace', 'Cash', 'Shield', 'TreasureChest'].includes(l.type) && !l.gear,
    )
  )
    return false
  return (state.scars ?? []).every(
    (s) =>
      (s.alpha == null || Number.isFinite(s.alpha)) &&
      /^((explosionscar_[1-6])|gastankdestroy)$/.test(s.image),
  )
}
function validProfile(p) {
  if (p === null) return true
  if (p?.masteryVersion != null && p.masteryVersion !== masteryVersion) return false
  if (
    typeof p?.name !== 'string' ||
    !p.name.trim() ||
    !Number.isInteger(p.unlocked) ||
    p.unlocked < 0 ||
    p.unlocked > 13
  )
    return false
  if (p.explored != null && (!Number.isSafeInteger(p.explored) || p.explored < 0)) return false
  if (
    p.lessons != null &&
    (typeof p.lessons !== 'object' ||
      Array.isArray(p.lessons) ||
      !Object.values(p.lessons).every((v) => typeof v === 'boolean'))
  )
    return false
  if (
    p.promotion != null &&
    (!Number.isSafeInteger(p.promotion.from) ||
      p.promotion.from < 1 ||
      p.promotion.from >= p.hero?.level ||
      !Number.isFinite(p.promotion.age) ||
      p.promotion.age < 0)
  )
    return false
  const h = p.hero
  if (
    !validPoint(h) ||
    !Number.isInteger(h.level) ||
    h.level < 1 ||
    h.walk < 0 ||
    ![h.cash, h.shield, h.xp, h.kills, h.walk].every(Number.isFinite)
  )
    return false
  if (
    !Array.isArray(h.items) ||
    h.items.length !== inventorySize ||
    !h.items.every((g, i) => g === null || (validGear(g) && fits(g, i)))
  )
    return false
  if (!h.items.slice(0, weaponSlots).some(Boolean)) return false
  const game = p.run
  if (game == null) return true
  const map = world.maps[game.mission]
  if (!Number.isInteger(game.mission) || !map || !game.rooms || !Number.isInteger(game.keys)) return false
  if (typeof game.at !== 'string' || typeof game.checkpoint !== 'string' || Array.isArray(game.rooms))
    return false
  if (!Object.hasOwn(game.rooms, game.at) || !Object.hasOwn(game.rooms, game.checkpoint)) return false
  if (
    game.stock &&
    (!Array.isArray(game.stock) ||
      game.stock.length !== 21 ||
      !game.stock.every((g) => g === null || validGear(g)))
  )
    return false
  return Object.entries(game.rooms).every(([key, state]) => Object.hasOwn(map, key) && validRoom(state))
}

function validBackup(data) {
  return (
    Array.isArray(data?.profiles) &&
    data.profiles.length === 5 &&
    data.profiles.every(validProfile) &&
    typeof data.muted === 'boolean' &&
    [data.musicMuted, data.lowDetail].every((v) => v === undefined || typeof v === 'boolean')
  )
}
;
const point = (x, y) => ({ x, y })
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
const angle = (a, b) => Math.atan2(b.y - a.y, b.x - a.x)
const clamp = (v, low, high) => Math.max(low, Math.min(v, high))
const random = (list) => list[Math.floor(Math.random() * list.length)]
const pad = (n) => String(n).padStart(2, '0')
const frame = (name, i) => name + String(i + 1).padStart(3, '0')
const doors = [
  { x: 400, y: 27, dx: 0, dy: -1 },
  { x: 773, y: 300, dx: 1, dy: 0 },
  { x: 400, y: 573, dx: 0, dy: 1 },
  { x: 27, y: 300, dx: -1, dy: 0 },
]
const saveId = 'titan.canvas.1'
const keys = new Set(),
  cursor = point(400, 150)
let profiles = Array(5).fill(null),
  slot = 0,
  profile,
  run,
  hero,
  room,
  layout,
  board
let mode = 'loading',
  held = false,
  clock = 0,
  entered = 0,
  notice = '',
  noticeEnd = 0,
  shots = [],
  fx = [],
  selected = -1,
  drag = null
let muted = false,
  musicMuted = false,
  lowDetail = false,
  shop = false,
  buttons = [],
  deleteSlot = -1,
  storageOK = true
function saveData() {
  return { profiles, muted, musicMuted, lowDetail }
}
function restoreSettings(data) {
  muted = data.muted
  musicMuted = data.musicMuted ?? data.muted
  lowDetail = data.lowDetail ?? false
}
try {
  const data = JSON.parse(localStorage.getItem(saveId))
  if (data?.profiles?.length === 5) {
    migrateInventory(data.profiles)
    profiles = data.profiles
    restoreSettings(data)
  }
} catch {
  storageOK = false
}
let debugState = null
function save() {
  if (debugState) return
  try {
    localStorage.setItem(saveId, JSON.stringify(saveData()))
    storageOK = true
  } catch {
    storageOK = false
  }
}
function change(next) {
  if (debugState && ['menu', 'missions', 'profiles'].includes(next)) endTest()
  if (mode === 'restore') pendingSave = null
  if (next === 'menu') noticeEnd = 0
  if (mode === 'bag' && shop) merchantSpeak(0)
  mode = next
  if (next === 'missions' || next === 'name') warmMission(next === 'name' ? null : profile)
  entered = clock
  keys.clear()
  resetControls()
  held = false
  firing = false
  shots = shots.filter((b) => b.kind !== 6)
  drag = null
  selected = -1
  fusionTarget = -1
  fusionSource = -1
  buttons = []
  const field = document.querySelector('input')
  field.hidden = mode !== 'name'
  if (!field.hidden) {
    field.value = ''
    field.focus()
  }
  music()
  syncVoice()
}
function notify(text) {
  notice = text
  noticeEnd = clock + 1.9
}
function createProfile(name) {
  profile = profiles[slot] = {
    name,
    unlocked: 0,
    masteryVersion,
    difficulty: 1,
    run: null,
    hero: {
      x: 400,
      y: 300,
      face: -Math.PI / 2,
      walk: 0,
      shield: 100,
      cash: 0,
      level: 1,
      xp: 0,
      kills: 0,
      items: [item(0), item(0), ...Array(inventorySize - 2).fill(null)],
    },
  }
  save()
  change('missions')
}
const capacity = () => shieldMax(hero.level)
const power = () => 1 + 0.05 * (hero.level - 1)
const threshold = () => xpTarget(hero.level)
const mapData = () => world.maps[run.mission]
const flags = (k) => mapData()[k][1]
function neighbor(i, k = run.at) {
  const [x, y] = k.split(',').map(Number),
    d = doors[i]
  return x + d.dx + ',' + (y + d.dy)
}
const locked = (k) => flags(k).includes(1) && !run.rooms[k]
const goal = (k) => flags(k).includes(3) || flags(k).includes(4)
function mission(i) {
  hero = profile.hero
  hero.dropChecks ??= Math.min(7, hero.kills)
  hero.shield = Math.min(hero.shield, capacity())
  const start = Object.keys(world.maps[i]).find((k) => world.maps[i][k][1].includes(0))
  if (profile.run?.mission === i) {
    run = profile.run
    enter(run.at, -1, true)
    if (hero.shield <= 0) change('dead')
    return
  }
  run = profile.run = { mission: i, at: start, checkpoint: start, rooms: {}, keys: 0, objectives: 0 }
  hero.shield = capacity()
  enter(start)
  change('brief')
  save()
}
function enemy(type, x, y) {
  const heavy = ['BigTurret', 'Hulk', 'Walker', 'BigFlyBot', 'Spawn', 'HoverSpawn', 'ComsTower'].includes(
    type,
  )
  const fixed = ['Turret', 'BigTurret', 'Spawn', 'ComsTower'].includes(type)
  const melee = [
    'Grunt',
    'Spider',
    'Swarm',
    'HoverSwarm',
    'HoverSwarm2',
    'Beserker',
    'Jumper',
    'Inertia',
  ].includes(type)
  const boss = type === 'Boss'
  const hp = healthByType[type]?.[0] ?? 5
  return {
    type,
    x,
    y,
    hp,
    max: hp,
    r: boss ? 44 : heavy ? 21 : 14,
    fixed,
    melee,
    boss,
    walk: 0,
    fire:
      type === 'SpiderSpit'
        ? spitterDelay()
        : type === 'Hulk'
          ? 0.5 + Math.random()
          : type === 'HoverSwarmGun'
            ? Math.random() * 0.5
            : 1 + Math.random(),
    phase: Math.random() * 5,
    spawn: 0,
  }
}
function newRoom(k) {
  const [scene, tags, objects] = mapData()[k]
  const state = { foes: [], loot: [], props: [], stations: [], clear: false, ambush: tags.includes(6) }
  if (tags.includes(7)) state.rareRecovered = false
  const props = new Map()
  for (const [type, x, y, n] of [...world.scenes[scene].filter((a) => a[0] === 'FloorProp'), ...objects]) {
    const cell = Math.round(x / 52) + ',' + Math.round(y / 52)
    props.delete(cell)
    if (type === 'FloorProp') props.set(cell, { x, y, n, hp: 7 })
    else if (enemyImages[type]) state.foes.push(enemy(type, x, y))
    else if (['Cash', 'KeyPlace', 'TreasureChest'].includes(type)) state.loot.push({ type, x, y })
    else state.stations.push({ type, x, y })
  }
  state.props = [...props.values()].filter((p) => !state.foes.some((e) => distance(e, p) < 30))
  if (tags.includes(2) && !state.loot.some((l) => l.type === 'KeyPlace'))
    state.loot.push({ type: 'KeyPlace', x: 400, y: 300 })
  assignRanks(state.foes)
  for (const factory of state.foes.filter((e) => e.type === 'Spawn')) {
    const template = state.foes.find((e) => e.type !== 'Spawn' && distance(factory, e) < 26)
    if (template) {
      factory.production = template.type
      factory.productionRank = template.rank || 0
      state.foes.splice(state.foes.indexOf(template), 1)
    } else {
      factory.production = state.foes.find((e) => ['Jumper', 'Swarm'].includes(e.type))?.type || 'Grunt'
    }
  }
  return state
}
function cell(x, y) {
  return Math.round((x - 36) / 52) + 15 * Math.round((y - 40) / 52)
}
function floorAt(x, y) {
  return x > 21 && x < 779 && y > 21 && y < 579 && board.has(cell(x, y))
}
function nearestFloor(p) {
  if (floorAt(p.x, p.y)) return p
  let best = null
  for (const q of board.values()) if (!best || distance(p, q) < distance(p, best)) best = q
  return best || point(400, 300)
}
function enter(k, from = -1, resume = false) {
  if (room && room === run.rooms[run.at] && room !== run.rooms[k]) {
    delete room.xpToShow
    delete room.lesson
  }
  if (!run.rooms[k] && !resume) {
    profile.explored = (profile.explored ?? Object.keys(run.rooms).length) + 1
  }
  run.at = k
  room = run.rooms[k] ??= newRoom(k)
  if (resume) delete room.lesson
  if (flags(k).includes(7)) {
    for (const loot of room.loot) {
      if (
        loot.type === 'Gear' &&
        modCount(loot.gear) >= 2 &&
        loot.gear.tier === 2 &&
        !room.loot.some((o) => o.type === 'TreasureChest')
      )
        loot.quest ??= true
    }
  }
  for (const l of room.loot) {
    if (l.type === 'Cash') l.amount ??= cashRoll()
    if (l.gear && !l.quest && !l.bossLoot) room[isGun(l.gear) ? 'hadWeapon' : 'hadItem'] = true
  }
  room.hadTrap ||= !!room.ambush || flags(k).includes(6)
  room.fought ||= room.foes.length > 0 || room.ambush
  layout = world.scenes[mapData()[k][0]]
  // A rescue shuttle in mission 12 lives in the scene, not the room object list.
  const shuttle = layout.find((o) => o[0] === 'Shuttle')
  if (shuttle && !room.stations.some((o) => o.type === 'Shuttle')) {
    room.stations.push({ type: 'Shuttle', x: shuttle[1], y: shuttle[2] })
    if (room.clear && run.lootTime != null) room.launch = 7
  }
  setupEffects(layout)
  hazards = buildHazards(layout)
  board = new Map()
  for (const [kind, x, y] of layout) if (kind === 'FloorTile') board.set(cell(x, y), point(x, y))
  for (let i = 0; i < 4; i++)
    if (mapData()[neighbor(i)]) {
      const d = doors[i]
      // Join a doorway to the nearest floor on its axis.
      for (let offset = 0; offset < 365; offset += 52) {
        const x = 400 + d.dx * (364 - offset),
          y = 300 + d.dy * (260 - offset)
        if (board.has(cell(x, y))) break
        board.set(cell(x, y), { x, y, bridge: true })
      }
    }
  for (const o of [...room.loot, ...room.stations]) {
    if (o.type === 'Ship' || o.type === 'Shuttle') {
      const original = mapData()[k][2].find(([type]) => type === o.type)
      if (original) Object.assign(o, point(original[1], original[2]))
    } else {
      Object.assign(o, pointOf(nearestFloor(o)))
      if (o.type === 'TreasureChest' && !walkable(o.x, o.y)) {
        const tile = board.get(cell(o.x, o.y))
        if (tile && walkable(tile.x, tile.y)) Object.assign(o, pointOf(tile))
      }
    }
  }
  const station = room.stations.find((o) => o.type === 'RespawnPoint')
  let spawn = station || point(400, 300)
  if (from >= 0) {
    const d = doors[(from + 2) % 4]
    spawn = point(d.x - 34 * d.dx, d.y - 34 * d.dy)
  }
  if (!resume) Object.assign(hero, pointOf(nearestFloor(spawn)))
  routeOrigin = -1
  if (!walkable(hero.x, hero.y)) {
    const free = [...board.values()]
      .filter((p) => walkable(p.x, p.y))
      .sort((a, b) => distance(a, hero) - distance(b, hero))
    if (free.length) Object.assign(hero, pointOf(free[0]))
  }
  routeField()
  // A teleport or legacy save can land inside an enclosed island (scene 129).
  if (from < 0) {
    const exits = doors.filter((d, i) => mapData()[neighbor(i)]).map((d) => cell(d.x, d.y))
    if (exits.length && !exits.some((key) => routes.has(key))) {
      const connected = pathsTo(exits[0], true)
      if (!connected.has(routeOrigin)) {
        const landing = [...connected.keys()]
          .map((key) => board.get(key))
          .filter((p) => p && walkable(p.x, p.y))
          .sort((a, b) => distance(hero, a) - distance(hero, b))[0]
        if (landing) {
          Object.assign(hero, pointOf(landing))
          routeField()
        }
      }
    }
  }
  for (const e of room.foes) {
    if (e.boss && shuttle && !e.cycle) Object.assign(e, point(shuttle[1] + 220, shuttle[2] + 150))
    if (!e.drilling && !(e.boss && (e.destination || e.retreat || e.extension))) placeEnemy(e)
  }
  const walkingThroughDoor = from >= 0 && mode === 'play'
  if (!walkingThroughDoor) resetFiring()
  Object.assign(hero, {
    safe: 1.1,
    flash: 0,
    repairWait: 0,
  })
  // Only a held beam follows its slot. Projectiles belong to the previous room.
  shots = walkingThroughDoor && held && !room.ambush ? shots.filter((b) => b.kind === 6 && b.life > 0) : []
  for (const beam of shots) {
    beam.hits.clear()
    beam.triggered = false
  }
  fx = []
  noticeEnd = 0
  shop = false
  bake()
  if (walkingThroughDoor) {
    // Re-entering play would discard the active pointer IDs and held buttons.
    if (stickAiming) aimFromStick()
    updateTouchLayout()
    music()
  } else change('play')
  if (hero.shield > 0 && !room.foes.length && !room.ambush && !room.clear && !finalWave(0)) clearRoom()
  if (room.clear && station) run.checkpoint = k
  save()
}
function pointOf(o) {
  return point(o.x, o.y)
}
function clearRoom() {
  if (room.clear) return
  room.clear = true
  if (run.mission === 11 && goal(run.at)) bossReward(hero, false)
  if (room.fought && bonus(1) > 0) {
    restoreShield(bonus(1))
    sound('shieldPickup')
    notify('清场回复护盾 +' + bonus(1))
  }
  shots = shots.filter((s) => !s.bad || s.heavyMissile)
  if (room.stations.some((o) => o.type === 'RespawnPoint')) run.checkpoint = run.at
  if (canLeaveRoom()) sound('doorOpen')
  save()
}
function move(o, dx, dy, animate = true) {
  const oldX = o.x,
    oldY = o.y
  const free = () => o.x >= 33 && o.y >= 33 && o.x <= 767 && o.y <= 567 && walkable(o.x, o.y)
  // Test the entire path, including knockback and fast inertial units.
  const steps = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 5)
  for (let i = 0; i < steps; i++) {
    const x = o.x,
      y = o.y
    o.x += dx / steps
    if (!free()) o.x = x
    o.y += dy / steps
    if (!free()) o.y = y
  }
  const moved = Math.hypot(o.x - oldX, o.y - oldY)
  if (moved && animate) {
    o.walk += moved * 0.27
    o.face = Math.atan2(o.y - oldY, o.x - oldX)
  }
  return moved
}
function randomFragment() {
  if (Math.random() < 0.3) return 'shrapnel_2'
  return Math.random() < 0.3 ? 'shrapnel_3' : 'shrapnel'
}
const fragmentCounts = {
  BigFlyBot: 3,
  BigTurret: 4,
  Beserker: 6,
  ComsTower: 20,
  GunFighter: 4,
  Sleeper: 4,
  Hulk: 3,
  Walker: 8,
  Spawn: 4,
}
// Original particle animations advance every four 100 Hz ticks.
function impactAnimation(p, sprite, frames, scale = 1) {
  const duration = frames * 0.04
  fx.push({ ...pointOf(p), vx: 0, vy: 0, life: duration, duration, sprite, frames, scale })
}
function muzzleFlash(p, heading, sprite) {
  if (lowDetail) return
  fx.push({ ...pointOf(p), vx: 0, vy: 0, life: 0.05, flash: sprite, rotation: heading - Math.PI / 2 })
}
function impactSparks(p, count = 1) {
  if (lowDetail) return
  for (let i = 0; i < count; i++) {
    fx.push({
      ...pointOf(p),
      vx: Math.random() * 1000 - 500,
      vy: Math.random() * 1000 - 500,
      sprite: 'p_purple',
      fragmentAge: 0,
      frameTime: count > 1 ? 0.05 : roll(4, 6) / 100,
      life: roll(149, 224) / 100,
    })
  }
}
function debris(o, scale = 1, direction) {
  if (o.type) {
    room.scars ??= []
    room.scars.push({ ...pointOf(o), image: 'explosionscar_' + roll(1, 6), alpha: Math.random() })
  }
  const amount = lowDetail ? 1 : o.type ? (fragmentCounts[o.type] ?? 2) : Math.ceil(5 * scale)
  for (let i = 0; i < amount; i++) {
    const heading = Number.isFinite(direction)
      ? direction + (Math.random() - 0.5) * Math.PI
      : Math.random() * Math.PI * 2
    const speed = o.type ? 100 + Math.random() * 400 : 40 + Math.random() * 100
    const sprite = o.type ? randomFragment() : 'shrapnel'
    fx.push({
      ...pointOf(o),
      vx: Math.cos(heading) * speed,
      vy: Math.sin(heading) * speed,
      life: o.type ? roll(186, 188) / 100 : 0.6,
      sprite,
      rotation: heading,
      fragmentAge: o.type ? 0 : undefined,
    })
  }
  if (o.type || scale > 1) {
    const small = o.type === 'Swarm' || o.type === 'Jumper' || o.type?.startsWith('HoverSwarm')
    const smoke = small ? 'smoke_b' : random(['smoke_c', 'smoke_d'])
    impactAnimation(o, smoke, 16, o.n != null ? 1 : scale)
  }
  if (o.n != null && o.n > 3) {
    const duration = roll(36, 45) / 100
    fx.push({ ...pointOf(o), vx: 0, vy: 0, life: duration, duration, sprite: 'gastankdestroy' })
    impactSparks(o, 25)
  } else if (scale > 1) {
    fx.push({ ...pointOf(o), vx: 0, vy: 0, life: 0.8, sprite: 'rancorblast_', scale })
  }
}
function burst(o, color, size = 12) {
  if (lowDetail) size = Math.ceil(size / 3)
  for (let i = 0; i < size; i++)
    fx.push({
      ...pointOf(o),
      vx: Math.random() * 240 - 120,
      vy: Math.random() * 240 - 120,
      color,
      life: 0.18 + Math.random() * 0.32,
    })
}
function collect() {
  for (const l of room.loot) {
    if (distance(hero, l) > (l.type === 'TreasureChest' ? 52 : 32)) continue
    if (l.type === 'TreasureChest') {
      if (!room.clear) continue
      room.stations.push({ ...pointOf(l), type: 'OpenChest' })
      l.done = true
      sound('treasureOpen')
      if (flags(run.at).includes(7))
        room.loot.push({ ...pointOf(l), type: 'Gear', quest: true, gear: randomGun(false, true) })
      else {
        let reward = 0
        for (let i = 0; i < 10; i++) reward += cashRoll()
        hero.cash += reward
        notify('宝箱奖励 +$' + reward)
      }
      continue
    }
    if (l.type === 'Gear') {
      const index = hero.items.indexOf(null, bagStart)
      if (index < 0) {
        notify(l.bossLoot ? '背包已满，结算时将按售价兑换首领奖励' : '背包已满')
        continue
      }
      hero.items[index] = l.gear
      if (l.quest) room.rareRecovered = true
      sound(isGun(l.gear) ? 'pickupWeapon' : 'pickupItem')
      notify(itemName(l.gear) + '   [Q]')
    } else if (l.type === 'KeyPlace') {
      run.keys++
      sound('pickupKey')
      notify('获得钥匙')
    } else if (l.type === 'Shield') {
      if (hero.shield >= capacity()) continue
      restoreShield(capacity() * 0.05)
      sound('shieldPickup')
    } else {
      const amount = l.amount ?? cashRoll()
      hero.cash += amount
      sound('pickup')
      notify('+$' + amount)
    }
    l.done = true
  }
  if (room.loot.some((o) => o.done)) {
    const tookKey = room.loot.some((l) => l.done && l.type === 'KeyPlace')
    room.loot = room.loot.filter((o) => !o.done)
    if (tookKey && canLeaveRoom()) sound('doorOpen')
    save()
  }
}
function mount(i) {
  const t = angle(hero, cursor),
    side = (i % 2 ? 1 : -1) * [6, 16, 24, 31][Math.floor(i / 2)],
    ahead = [27, 24, 17, 11][Math.floor(i / 2)]
  return point(
    hero.x + Math.cos(t) * ahead - Math.sin(t) * side,
    hero.y + Math.sin(t) * ahead + Math.cos(t) * side,
  )
}
function keyWaiting() {
  return room.loot.some((l) => l.type === 'KeyPlace')
}
function canLeaveRoom() {
  return room.clear && !sequenceActive() && !keyWaiting()
}
const lessons = {
  inventory: '按 Q 打开背包，把武器拖到机甲空槽上。',
  map: '按 E 打开地图。星标是目标，钥匙能打开锁门。',
  shop: '清场后按 E，点击已解锁的商店图标传送回去。',
}
function nextLesson() {
  const seen = profile.lessons ?? {}
  if (!seen.inventory && profile.explored > 10 && hero.items.slice(bagStart).some((g) => g && isGun(g)))
    return 'inventory'
  if (!seen.map && profile.explored > 5) return 'map'
  if (
    !seen.shop &&
    hero.cash > 500 &&
    Object.values(run.rooms).some(
      (state) => state.clear && state.stations.some((s) => s.type === 'ShopTile'),
    )
  )
    return 'shop'
}
function updateGuidance(dt) {
  if (debugState || !room.clear || room.bossWreck || room.ambush) return
  if (profile.promotion) {
    profile.promotion.age += dt
    if (profile.promotion.age >= 4.5) {
      delete profile.promotion
      save()
    }
    return
  }
  if (room.lesson) {
    room.lesson.left -= dt
    if (room.lesson.left <= 0) delete room.lesson
    return
  }
  if (room.taught || !canLeaveRoom() || run.lootTime != null || clock < noticeEnd) return
  const key = nextLesson()
  if (!key) return
  profile.lessons ??= {}
  profile.lessons[key] = true
  room.taught = true
  room.lesson = { key, left: 6 }
  save()
}
function playerStep(dt) {
  updateGuidance(dt)
  const down = (a, b) => Number(keys.has(a) || keys.has(b))
  const x = down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft') + movement.x
  const y = down('KeyS', 'ArrowDown') - down('KeyW', 'ArrowUp') + movement.y
  const step = (216 * dt) / Math.max(1, Math.hypot(x, y))
  move(hero, x * step, y * step)
  if (stickAiming) aimFromStick()
  hero.safe -= dt
  hero.flash -= dt
  if (hero.warningWait > 0) hero.warningWait -= dt
  hero.repairWait -= dt
  if (hero.shield > 0 && hero.shield < capacity() * 0.25) autoRepair()
  if (run.shopTime > 0) run.shopTime -= dt
  collect()
  if (room.clear) {
    updateObjective(dt)
    if (mode !== 'play') return
    if (!canLeaveRoom()) {
      shootStep(dt)
      return
    }
    for (let i = 0; i < 4; i++) {
      const d = doors[i],
        k = neighbor(i)
      if (!mapData()[k] || distance(hero, d) > 37 || x * d.dx + y * d.dy <= 0) continue
      if (locked(k)) {
        if (!run.keys) {
          notify('需要钥匙')
          continue
        }
        run.keys--
      }
      sound('doorClose')
      enter(k, i)
      if (mode === 'play' && !room.ambush) shootStep(dt)
      return
    }
    const tile = room.stations.find((s) => s.type === 'ShopTile')
    if (tile && distance(tile, hero) < 24 && !room.shopping) {
      room.shopping = true
      openBag(true)
      return
    }
    if (tile && distance(tile, hero) > 32) room.shopping = false
  }
  if (!room.ambush) shootStep(dt)
}
let hazards = []
function buildHazards(scene) {
  const tiles = []
  for (const [kind, x, y, , , rotation = 0, , scaleY = 1] of scene) {
    if (kind !== 'LaserTile' && kind !== 'FlameThrowerTile') continue
    const t = (rotation * Math.PI) / 180
    const dx = Math.round(-Math.sin(t)) * Math.sign(scaleY)
    const dy = Math.round(Math.cos(t)) * Math.sign(scaleY)
    tiles.push({ x, y, dx, dy, laser: kind === 'LaserTile', wait: kind === 'LaserTile' ? 2 : 1, active: 0 })
  }
  // A laser pair shares a single beam and hit flag.
  for (const tile of tiles) {
    if (!tile.laser || tile.paired) continue
    const mate = tiles.find(
      (p) =>
        p.laser &&
        p !== tile &&
        !p.paired &&
        p.dx === -tile.dx &&
        p.dy === -tile.dy &&
        (tile.dx ? p.y === tile.y : p.x === tile.x),
    )
    if (!mate) continue
    mate.paired = true
    tile.start = point(tile.x + tile.dx * 22, tile.y + tile.dy * 22)
    tile.end = point(mate.x + mate.dx * 22, mate.y + mate.dy * 22)
  }
  return tiles
}
function hazardStep(dt) {
  if (run.lootTime != null) return
  let laserSound = false,
    flameSound = false
  for (const tile of hazards) {
    if (tile.laser && !tile.start) continue
    tile.wait -= dt
    tile.active = Math.max(0, tile.active - dt)
    if (tile.wait <= 1e-8) {
      if (tile.laser) {
        tile.wait += 2
        tile.active = 1
        tile.hit = false
        laserSound = true
      } else {
        tile.wait += 1
        const start = point(tile.x + 30 * tile.dx, tile.y + 50 * tile.dy)
        fire(start, Math.atan2(tile.dy, tile.dx), 350, true, capacity() / 10, 'big_turret_bullet')
        flameSound = true
      }
    }
    if (tile.active > 0 && !tile.hit && hero.safe <= 0) {
      const x = clamp(hero.x, Math.min(tile.start.x, tile.end.x), Math.max(tile.start.x, tile.end.x))
      const y = clamp(hero.y, Math.min(tile.start.y, tile.end.y), Math.max(tile.start.y, tile.end.y))
      if (Math.hypot(hero.x - x, hero.y - y) < 16) {
        tile.hit = true
        impactAnimation(hero, 'ringanim', 11)
        hurt(capacity() / 5, tile)
      }
    }
  }
  if (laserSound) sound('laserBeam', 0.16)
  if (flameSound) sound('flameTurretFire', 0.16)
}
function simulate(dt) {
  if (room.clear && room.xpToShow > 0) {
    room.xpToShow = Math.max(0, room.xpToShow - (threshold() * dt) / 4)
  }
  updateEffects(dt)
  if (room.clear && room.stations.some((s) => s.type === 'Shuttle') && !(room.launch >= 7)) {
    if (!room.launch) sound('teleport')
    room.launch = Math.min(7, (room.launch || 0) + dt)
  }
  playerStep(dt)
  if (mode !== 'play') return
  hazardStep(dt)
  if (mode === 'dead') return
  routeField()
  if (room.ambush) {
    room.ambushTime = (room.ambushTime || 0) + dt
    if (room.ambushTime < 1) return
    room.ambush = false
    sound('trap')
    notify('有埋伏！')
    for (const e of room.foes) e.arrival = 0.5
  }
  for (const e of room.foes) {
    if (!debugState?.freeze) enemyStep(e, dt)
    if (mode === 'dead') return
  }
  if (!debugState?.freeze) separateEnemies(dt)
  for (const b of shots) {
    if (!debugState?.freeze || !b.bad) projectile(b, dt)
    if (mode === 'dead') return
  }
  bossExplosionStep(dt)
  room.foes = room.foes.filter((e) => e.hp > 0)
  room.props = room.props.filter((b) => b.hp > 0)
  shots = shots.filter((b) => b.life > 0)
  for (const f of fx) {
    f.life -= dt
    if (f.fragmentAge != null) {
      f.fragmentAge += dt
      const drag = (f.sprite === 'p_purple' ? 0.976 : 0.979) ** (dt * 100)
      f.vx *= drag
      f.vy *= drag
    }
    f.x += f.vx * dt
    f.y += f.vy * dt
  }
  fx = fx.filter((f) => f.life > 0)
  if (!finalWave(dt) && !room.foes.length && !room.clear && !room.ambush) clearRoom()
}
;
const priceFactors = { 2: [1.25, 1.4, 1.6], 5: [1.3, 1.5, 1.7], 6: [1.4, 1.7, 2] }
const roll = (a, b) => a + Math.floor(Math.random() * (b - a + 1))
const delay = (g) => Math.floor((weapons[g.type][3][g.tier] * (100 - (g.mods?.rate || 0))) / 100) / 100
function price(g, buying = false) {
  const mult = buying ? 7 : 1
  if (!isGun(g)) return mult * stat(g) * upgrades[g.type - 7].cost
  const base = 100 * minLevel(g) * (1 + 0.5 * modCount(g))
  return Math.floor(base * mult * (priceFactors[g.type]?.[g.tier] ?? 1))
}
function bonus(index) {
  return accessoryBonus(hero.items, index)
}
function attributes(g) {
  if (!isGun(g)) return ['+' + stat(g) + upgrades[g.type - 7].label]
  const m = g.mods || {},
    lines = []
  if (g.type === 2) lines.push('反弹一次')
  if (g.type === 5) lines.push('四发散射')
  if (g.type === 3) lines.push('穿越掩体的范围光束')
  if (g.type === 4) lines.push('范围爆炸')
  if (g.type === 6) lines.push('持续光束 / 末端爆发')
  if (m.pierce) lines.push('穿透')
  if (m.freeze) lines.push('冻结')
  if (m.knock) lines.push('击退')
  if (m.rate) lines.push('+' + m.rate + '% 射速')
  if (m.speed) lines.push('+' + m.speed + '% 弹速')
  if (m.damage) lines.push('+' + m.damage + '% 伤害')
  if (m.crit) lines.push('暴击率 ' + m.crit + '%（双倍）')
  if (m.radius) lines.push('+' + m.radius + '% 爆炸范围')
  return lines.length ? lines : ['无附加属性']
}
// Tools.Random.randInt subtracts 0.001 before truncating. Economy ranges are < 1000.
function economyRoll(low, high) {
  return low + Math.trunc((Math.random() - 0.001) * (high - low + 1))
}
const weaponOrder = [3, 0, 4, 1, 2, 5, 6]
const upgradeOrder = [3, 5, 2, 1, 4, 0]
const weaponOptions = weapons.map((_, type) => modifierOptions(type, true))
function rollMods(type) {
  const mods = {}
  for (const [key, , low, high] of weaponOptions[type]) {
    if (Math.random() < 0.1) mods[key] = high ? economyRoll(low, high) : true
  }
  return mods
}
// A quest chest chooses among 30 lasers, 30 grenades and 6 pulse guns.
// Only the selected candidate needs to roll its two or more bonuses.
function questGun() {
  const index = economyRoll(0, 65)
  const group = Math.floor((index % 33) / 3)
  const type = [3, 4, 2, 3, 4, 3, 4, 3, 4, 3, 4][group]
  const g = item(type, 2)
  do {
    g.mods = rollMods(type)
  } while (modCount(g) < 2)
  return g
}
function randomGun(forShop = false, rare = false) {
  if (rare) return questGun()
  const level = hero.level - 1
  const ahead = level > 8 ? 4 : level > 5 ? 3 : level > 3 ? 2 : 1
  const ceiling = forShop ? level + ahead : level - (level > 3 ? 1 : 0)
  const candidates = []
  for (let pass = 0; pass < 10; pass++) {
    for (const type of weaponOrder) {
      if (!forShop && type === 2 && pass % 5 !== 0) continue
      // Each of three new WeaponBase instances rolls its own tier.
      for (let draw = 0; draw < 3; draw++) {
        const tier = economyRoll(0, 2)
        const required = requirements[type][tier] - 1
        if (required > ceiling) continue
        const mods = rollMods(type)
        const count = Object.keys(mods).length
        if (run.mission < 2 && count > run.mission) continue
        const score = required + count
        if (score > ceiling || (forShop && type !== 2 && score < level - 5)) continue
        candidates.push({ type, tier, mods })
      }
    }
  }
  return candidates.length ? candidates[economyRoll(0, candidates.length - 1)] : item(0)
}
function randomUpgrade(forShop = false) {
  // Filtering after the attribute roll also affects the relative frequency of each item.
  for (let attempt = 0; attempt < 1000; attempt++) {
    const index = upgradeOrder[economyRoll(0, upgradeOrder.length - 1)]
    const info = upgrades[index]
    if (info.start > run.mission) continue
    const progress = clamp((run.mission - info.start) / (9 - info.start), 0, 1)
    const high = info.low * 1.2 + (info.high - info.low * 1.2) * progress
    const g = { type: 7 + index, tier: 0, attribute: economyRoll(info.low, Math.floor(high)) }
    if (!forShop || grade(g) >= Math.floor((high / info.high) * 7) - 1) return g
  }
  return null
}
function stockShop() {
  if (run.stock && run.shopTime > 0) return
  run.stock = Array.from({ length: 21 }, () =>
    Math.random() < 0.6 ? randomGun(true) : randomUpgrade(true),
  )
  run.shopTime = 60
  save()
}
const cashRoll = () =>
  Math.floor(economyRoll(20 + 10 * run.mission, 60 + 40 * run.mission) * (1 + bonus(2) / 100))
const noLoot = new Set([
  'Hover',
  'HoverSwarm',
  'HoverSwarm2',
  'HoverSwarmGun',
  'HoverSpawn',
  'BigFlyBot',
  'Inertia',
])
// Select from the highest usable tiers, with compatible bonuses even at low levels.
function bossWeapon(final) {
  const pool = []
  for (const [type, levels] of requirements.entries()) {
    for (const [tier, level] of levels.entries()) {
      if (level <= hero.level && !(final && [3, 4].includes(type))) pool.push(item(type, tier))
    }
  }
  pool.sort((a, b) => minLevel(b) - minLevel(a))
  const g = random(pool.slice(0, final ? 2 : 3))
  g.mods.rate = roll(15, 20)
  if (g.type === 3) g.mods.freeze = true
  else g.mods.speed = roll(45, 75)
  if (final) g.mods[random(['pierce', 'freeze'])] = true
  return g
}
function bossReward(origin, final) {
  if (room.bossRewarded) return
  room.bossRewarded = true
  const rewards = [{ type: 'Gear', gear: bossWeapon(final) }]
  if (final) {
    const upgrade = randomUpgrade(true) ?? item(8)
    upgrade.attribute = upgrades[upgrade.type - 7].high
    rewards.push({ type: 'Gear', gear: upgrade })
  }
  rewards.push({ type: 'Cash', amount: Math.floor((final ? 5000 : 2000) * (1 + bonus(2) / 100)) })
  // The boss may die above the pit. Only use reachable tiles on the player's side.
  routeField()
  const tiles = [...routes.keys()]
    .map((k) => board.get(k))
    .filter((p) => p && !p.bridge && walkable(p.x, p.y))
    .sort((a, b) => distance(a, origin) - distance(b, origin))
  for (const reward of rewards) {
    const index = tiles.findIndex(
      (p) => room.loot.every((l) => distance(l, p) > 45) && distance(p, hero) > 40,
    )
    const pos = tiles.splice(Math.max(0, index), 1)[0] || hero
    room.loot.push({ ...pointOf(pos), ...reward, bossLoot: true })
  }
  notify(final ? '首领掉落了稀有武器、满属性配件和金币' : '护卫清除，获得首领战奖励')
}
function settleBossLoot() {
  let sold = 0
  for (const l of room.loot) {
    if (!l.bossLoot) continue
    if (l.gear) {
      const free = hero.items.indexOf(null, bagStart)
      if (free >= 0) hero.items[free] = l.gear
      else sold += price(l.gear)
    } else hero.cash += l.amount
  }
  room.loot = room.loot.filter((l) => !l.bossLoot)
  hero.cash += sold
  room.bossSale = sold
}

function drop(o) {
  if (o.type === 'Boss') {
    if (run.mission === 12) bossReward(o, true)
    return
  }
  if (noLoot.has(o.type)) return
  if (!floorAt(o.x, o.y) || room.loot.some((l) => !l.done && distance(o, l) < 44)) return
  const pos = pointOf(o)
  hero.dropChecks = (hero.dropChecks ?? (hero.kills > 7 ? 7 : 0)) + 1
  if (hero.dropChecks < 7) return
  // Ordinary drops have separate per-room budgets. Quest chests bypass both.
  function gear(g) {
    if (!g) return
    const flag = isGun(g) ? 'hadWeapon' : 'hadItem'
    if (room[flag]) return
    room[flag] = true
    room.loot.push({ ...pos, type: 'Gear', quest: false, gear: g })
  }
  if (hero.dropChecks === 7) return gear(item(0))
  if (['Walker', 'GunFighter', 'Sleeper'].includes(o.type)) {
    if (room.hadWeapon) return
    const choices = Array.from({ length: 3 }, () => randomGun())
    const score = (g) => minLevel(g) + modCount(g) * 2
    return gear(choices.sort((a, b) => score(b) - score(a))[0])
  }
  const chance = (1 + bonus(3) / 100) * (run.mission >= 10 ? 2 : 1) * (o.type ? 1 : 0.5)
  if (Math.random() < chance * Math.min(0.1, 0.2 * (1 - hero.shield / capacity())))
    room.loot.push({ ...pos, type: 'Shield' })
  else if (Math.random() < chance * 0.2) room.loot.push({ ...pos, type: 'Cash', amount: cashRoll() })
  else if (o.type !== 'Swarm' && o.type !== 'Jumper') {
    const gearChance = chance * 0.085
    if (!room.hadWeapon && Math.random() < gearChance) gear(randomGun())
    else if (!room.hadItem && Math.random() < gearChance) gear(randomUpgrade())
  }
}
const xpValues = {
  Beserker: 400,
  BigFlyBot: 120,
  BigTurret: 100,
  ComsTower: 0,
  Grunt: 10,
  GunFighter: 200,
  Hover: 60,
  HoverSwarm: 20,
  Hulk: 40,
  Inertia: 100,
  MineLayer: 100,
  ShootingGrunt: 40,
  Sleeper: 200,
  Spawn: 50,
  Spider: 40,
  SpiderGunner: 60,
  SpiderSpit: 100,
  Swarm: 5,
  Turret: 40,
  Walker: 200,
  HoverSpawn: 50,
  HoverSwarmGun: 20,
  HoverSwarm2: 20,
  Jumper: 40,
  Boss: 500,
}
const xpScale = [1.28, 4.7, 3.98, 6.15, 5.02, 6.05, 10.39, 7.42, 5.69, 9.09, 8, 8, 8]
function gainExperience(e) {
  if (hero.level > 3 * (run.mission + 1) + 3) return
  const earned = Math.floor(
    (xpValues[e.type] ?? 10) * xpScale[run.mission] * [1, 4, 10, 20][e.rank || 0] * 1.2,
  )
  // Credit immediately so a save or a quick exit cannot lose collected XP.
  hero.xp += earned
  room.xpToShow = (room.xpToShow || 0) + earned
  while (hero.xp >= threshold()) {
    room.xpToShow = 0
    hero.xp -= threshold()
    profile.promotion = { from: profile.promotion?.from ?? hero.level, age: 0 }
    hero.level++
    hero.shield = capacity()
    notify('升级！当前等级 ' + hero.level)
    sound('levelUp')
  }
}
;
const destructible = (p) => p.n <= 3 || [6, 7, 18].includes(p.n)
// The last two sprites have 24 pixels of vertical overhang (FloorProp.collisionHeight).
const propBounds = propSizes.map(([width, height], n) => [
  width / 2,
  height / 2 - (n === 33 || n === 34 ? 12 : 0),
])
function solidAt(x, y, padding = 12, permanentOnly = false) {
  return room.props.find((p) => {
    if (p.hp <= 0 || (permanentOnly && destructible(p))) return false
    const [w, h] = propBounds[p.n]
    // A route may touch an edge exactly. Ignore subpixel rounding from repeated steps.
    return Math.abs(p.x - x) < w + padding - 1e-7 && Math.abs(p.y - y) < h + padding - 1e-7
  })
}
function walkable(x, y, permanentOnly = false) {
  return (
    floorAt(x, y) &&
    floorAt(x - 12, y - 12) &&
    floorAt(x + 12, y - 12) &&
    floorAt(x - 12, y + 12) &&
    floorAt(x + 12, y + 12) &&
    !solidAt(x, y, 12, permanentOnly)
  )
}
let routes = new Map(),
  routeOrigin = -1
// Build one shared field from the player, refreshing when the player changes tile or cover breaks.
function routeField() {
  const origin = cell(hero.x, hero.y)
  if (origin === routeOrigin) return
  routeOrigin = origin
  routes = pathsTo(origin)
}
function pathsTo(origin, permanentOnly = false) {
  const field = new Map([[origin, origin]])
  for (const key of field.keys()) {
    const here = board.get(key)
    if (!here) continue
    for (const step of [1, -1, 15, -15]) {
      const next = key + step,
        p = board.get(next)
      if (p && !field.has(next) && distance(p, here) < 54 && walkable(p.x, p.y, permanentOnly))
        field.set(next, key)
    }
  }
  return field
}
function placeEnemy(e) {
  if (walkable(e.x, e.y) && routes.has(cell(e.x, e.y))) return
  let best = null
  for (const key of routes.keys()) {
    const p = board.get(key)
    if (p && walkable(p.x, p.y) && (!best || distance(e, p) < distance(e, best))) best = p
  }
  if (best) Object.assign(e, pointOf(best))
}
function clearPath(a, b, ground) {
  const steps = Math.ceil(distance(a, b) / 10)
  for (let i = 1; i < steps; i++) {
    const x = a.x + ((b.x - a.x) * i) / steps,
      y = a.y + ((b.y - a.y) * i) / steps
    if (ground ? !walkable(x, y) : solidAt(x, y, 0)) return false
  }
  return true
}
function approachTarget(e) {
  const key = cell(e.x, e.y),
    next = board.get(routes.get(key))
  let dest = hero
  if (next && key !== routeOrigin && !clearPath(e, hero, true)) {
    dest = clearPath(e, next, true) ? next : board.get(key)
  }
  return dest
}
function approach(e, dt) {
  const dest = approachTarget(e)
  const t = angle(e, dest),
    s = Math.min(distance(e, dest), dt * (e.melee ? 83 : e.boss ? 37 : 51))
  move(e, s * Math.cos(t), s * Math.sin(t))
}
function setLaserTiming(b) {
  // Both Flash lasers truncate to whole ticks before and after scaling the range.
  const ticks = Math.floor(clamp(Math.floor(b.range / 20), 10, 30) * 1.2)
  b.life = b.duration = ticks / 100
  b.hitAt = (Math.floor(ticks / 3) + 1) / 100
}
function fire(o, t, speed, bad, damage, image, g = null, end = cursor) {
  const b = {
    ...pointOf(o),
    t,
    vx: speed * Math.cos(t),
    vy: speed * Math.sin(t),
    bad,
    damage,
    image,
    weapon: g,
    kind: g?.type ?? -1,
    tier: g?.tier ?? 0,
    mods: g?.mods || {},
    life: 2,
    hits: new Set(),
    bounces: 0,
  }
  if (g && [3, 6].includes(g.type)) {
    b.end = pointOf(end)
    b.range = distance(b, b.end)
  }
  if (g?.type === 3) setLaserTiming(b)
  shots.push(b)
}
function weaponDamage(g) {
  const resistance = 1 + 0.15 * run.mission
  const modifier = run.mission === 8 ? 1.1 : run.mission > 9 ? 1.25 : 1
  return (
    masteryDamage(g) *
    (1 + (g.mods?.damage || 0) / 100) *
    Math.floor(weapons[g.type][2][g.tier] * Math.max(1.01, (power() * modifier) / resistance))
  )
}
function firingPoint(slot) {
  const muzzle = mount(slot)
  return solidAt(muzzle.x, muzzle.y, 0) || !clearPath(hero, muzzle, false) ? hero : muzzle
}
// Cooldowns follow the weapon when it moves between slots. Only combat time advances them.
let weaponTimers = new WeakMap()
let firingTime = 0
let firing = false

function resetFiring() {
  weaponTimers = new WeakMap()
  firingTime = 0
  firing = false
}

function shootStep(dt) {
  const now = firingTime
  firingTime += dt
  if (!held || distance(hero, cursor) < 32 || (!stickAiming && cursor.y >= 584 && cursor.x >= 657)) {
    firing = false
    return
  }
  if (!firing) {
    // Spread only the opening shots. A brief tap cannot bypass an existing cooldown.
    const guns = hero.items.slice(0, weaponSlots).filter(Boolean)
    if (!guns.length) return
    const spacing = Math.min(0.035, Math.min(...guns.map(delay)) / guns.length)
    let offset = 0
    for (const gun of guns) {
      const last = weaponTimers.get(gun)?.last ?? -Infinity
      const ready = last + delay(gun)
      if (ready <= now + 1e-8) {
        weaponTimers.set(gun, { last, next: now + offset })
        offset += spacing
      } else {
        weaponTimers.set(gun, { last, next: ready })
      }
    }
    firing = true
  }

  // Dispatch one shot per simulation step, earliest deadline first.
  let slot = -1
  let earliest = Infinity
  for (let i = 0; i < weaponSlots; i++) {
    const gun = hero.items[i]
    if (!gun) continue
    const due = weaponTimers.get(gun)?.next ?? now
    if (due <= now + 1e-8 && due < earliest) {
      earliest = due
      slot = i
    }
  }
  if (slot < 0) return
  const gun = hero.items[slot]
  // Carry a collision's small delay forward instead of losing rate on every cycle.
  const period = delay(gun)
  weaponTimers.set(gun, { last: now, next: Math.max(earliest + period, now + period / 2) })
  fireWeapon(slot, gun)
}

function fireWeapon(i, g) {
  const [, , , , audio, bullet, count] = weapons[g.type],
    p = firingPoint(i)
  for (let j = 0; j < count; j++) {
    const spread = (g.type === 5 ? 5 : 6) * (j - (count - 1) / 2)
    const jitter = [0, 1, 2, 5].includes(g.type) ? Math.random() * 2 - 1 : 0
    const t = angle(hero, cursor) + ((spread + jitter) * Math.PI) / 180
    const image = g.type === 4 ? bullet : bullet + '_' + ['S', 'M', 'H'][g.tier]
    let speed = 700 + Math.random() * 100
    if (g.type === 1) speed = 600 + Math.random() * 200
    if (g.type === 4) speed = 500
    // PlayerBase offsets both ends of a laser by the same mount displacement.
    const aim = g.type === 3 ? point(cursor.x + p.x - hero.x, cursor.y + p.y - hero.y) : cursor
    fire(p, t, speed * (1 + (g.mods?.speed || 0) / 100), false, weaponDamage(g), image, g, aim)
  }
  if (g.type === 6) {
    const beam = shots.at(-1)
    beam.slot = i
    // Refresh damage on this slot's turn without retracting a held beam.
    const previous = shots.find((b) => b !== beam && b.kind === 6 && b.slot === i)
    beam.reach = previous?.reach ?? 0
    if (previous) shots.splice(shots.indexOf(previous), 1)
    beam.life = Infinity
    beam.speed = Math.hypot(beam.vx, beam.vy)
  }
  g.shotCount = (g.shotCount || 0) + 1
  if (g.type !== 0 || g.shotCount % 4 === 0) {
    const side = i % 2 ? 1 : -1
    const t = angle(hero, cursor) + (side * Math.PI) / 2
    const velocity = 160 + Math.random() * 40
    fx.push({
      ...pointOf(p),
      vx: Math.cos(t) * velocity,
      vy: Math.sin(t) * velocity,
      life: 0.6,
      sprite: 'shellcase',
      rotation: t,
    })
  }
  const flash = g.type === 3 ? 'laser_flash' : g.type === 2 ? 'pulse_flash' : 'gun_flash'
  muzzleFlash(p, angle(hero, cursor), flash)
  sound(audio, 0.15)
}
function damageTarget(b, o) {
  if (b.hits.has(o) || o.hp <= 0 || o.cover > 0 || o.arrival > 0) return
  b.hits.add(o)
  if (!o.type) {
    const enemyBoxDamage = ['hunter_bullet', 'big_turret_bullet'].includes(b.image) ? 5 : 1
    hit(
      o,
      b.bad ? enemyBoxDamage : [1, 1, 4, 5, 10, 4, 5][b.kind] * (b.weapon ? masteryDamage(b.weapon) : 1),
      b.t,
      b.weapon,
    )
    return
  }
  if (debugState?.lethal && !b.bad) return hit(o, o.hp, b.t, b.weapon)
  const critical = !b.bad && b.mods.crit && Math.random() * 100 < b.mods.crit
  const damage = critical ? b.damage * 2 : b.damage
  if (o.type === 'Walker') {
    const mountHit = walkerGuns(o).find((p) => p.gun.hp > 0 && distance(p, b) < 13)
    if (mountHit) {
      mountHit.gun.hp -= damage
      if (mountHit.gun.hp <= 0) burst(mountHit, '#ff9745', 16)
      return
    }
  }
  hit(o, damage, b.t, b.weapon)
  if (o.hp <= 0 || o.boss) return
  if (b.mods.freeze && !o.frozenOnce && !['Sleeper', 'GunFighter', 'BigTurret'].includes(o.type)) {
    o.frozenOnce = true
    o.frozen = 1
  }
  if (b.mods.knock && pushable(o)) move(o, Math.cos(b.t) * 10, Math.sin(b.t) * 10)
}
function area(b, p) {
  const scale = 1 + (b.mods.radius || 0) / 100
  if (b.kind === 4) {
    impactSound('rocketHit', 0.18)
    impactAnimation(p, 'smoke_d', 16, scale)
  } else {
    impactAnimation(p, b.kind === 6 ? 'ringanimb' : 'ringanim', 11, scale)
  }
  for (const o of [...room.foes, ...room.props]) {
    let radius = b.kind === 4 ? 86 : 50
    if (b.kind === 6) radius = o.type ? 20 + art[enemyImages[o.type]].width : 30
    if (distance(p, o) < radius * scale) damageTarget(b, o)
  }
}
// A held shredder follows the muzzle. Each firing interval has its own hit set.
function trackBeam(b, dt) {
  if (!held || hero.items[b.slot]?.type !== 6 || distance(hero, cursor) < 32) {
    b.life = 0
    return
  }
  const start = firingPoint(b.slot)
  b.x = start.x
  b.y = start.y
  b.t = angle(start, cursor)
  b.reach += b.speed * dt * 8
  const range = distance(start, cursor)
  const length = Math.min(range, b.reach)
  const dx = Math.cos(b.t),
    dy = Math.sin(b.t)
  for (let s = 0; s < length; s += 5) {
    const x = start.x + dx * s,
      y = start.y + dy * s
    const p = solidAt(x, y, 0)
    if (p) {
      if (!b.hits.has(p)) impactAnimation({ x, y }, 'ringanimb', 11)
      damageTarget(b, p)
      b.end = point(x, y)
      return
    }
    for (const e of room.foes) {
      if (e.hp <= 0 || e.arrival > 0 || Math.hypot(e.x - x, e.y - y) > e.r + 2) continue
      if (!b.hits.has(e) && !(e.cover > 0)) impactAnimation({ x, y }, 'ringanimb', 11)
      damageTarget(b, e)
      if (!b.mods.pierce) {
        b.end = point(x, y)
        return
      }
    }
  }
  b.end = point(start.x + dx * length, start.y + dy * length)
  if (length >= range && !b.triggered) {
    area(b, b.end)
    b.triggered = true
  }
}
function projectile(b, dt) {
  b.life -= dt
  if (b.hatch) {
    b.x += b.vx * dt
    b.y += b.vy * dt
    const contact = distance(hero, b) < 17
    if (contact || b.x < 18 || b.x > 782 || b.y < 18 || b.y > 582 || solidAt(b.x, b.y, 0) || b.life <= 0) {
      b.life = 0
      burst(b, '#98ff30', 12)
      if (contact) hurt(b.damage, b)
      if (room.foes.some((e) => e.hp > 0)) reinforce('Swarm', b.rank, b)
    }
    return
  }
  if (b.missile) {
    const age = 2 - b.life
    const speed = (b.heavyMissile ? 175 : 350) + 700 * age
    b.vx = Math.cos(b.t) * speed
    b.vy = Math.sin(b.t) * speed
    b.image = frame('spider_shot', age < 0.3 ? Math.floor(age * 10) : age % 0.15 > 0.07 ? 2 : 3)
  }
  if (b.kind === 4) {
    const age = (2 - b.life) * 100
    const index = age < 30 ? Math.floor(age / 10) : age % 15 > 7 ? 2 : 3
    b.image = frame(['s', 'm', 'h'][b.tier] + 'grenadeshot', index)
  }
  if (b.kind === 6) return trackBeam(b, dt)
  if (b.kind === 3 || b.enemyLaser) {
    if (!b.triggered && b.duration - b.life + 1e-8 >= b.hitAt) {
      b.triggered = true
      if (b.enemyLaser) {
        impactAnimation(b.end, 'ringanim', 11)
        // EnemyLaserBase checks the moving beam center on the first tick after extension.
        const mid = 0.25 + 0.75 * (b.hitAt / b.duration)
        const center = point(b.x + (b.end.x - b.x) * mid, b.y + (b.end.y - b.y) * mid)
        if (distance(hero, center) < 52) hurt(b.damage, center)
      } else area(b, b.end)
    }
    return
  }
  const oldX = b.x,
    oldY = b.y
  b.x += b.vx * dt
  b.y += b.vy * dt
  const prop = solidAt(b.x, b.y, 0)
  const outsideX = b.x <= 18 || b.x >= 782,
    outsideY = b.y <= 18 || b.y >= 582
  if (prop || outsideX || outsideY) {
    if (b.missile) {
      impactSound('rocketHit', 0.18)
      impactAnimation(b, 'smoke_d', 16)
    } else if (!b.bad && b.kind !== 4) impactSound(prop ? 'objectHit' : 'wallHit', 0.05)
    if (prop) damageTarget(b, prop)
    burst(b, '#ffc466', 4)
    if (b.kind === 2 && b.bounces === 0) {
      const horizontal = prop ? Math.abs(oldX - prop.x) >= propBounds[prop.n][0] : outsideX
      if (horizontal) b.vx *= -1
      if (!horizontal || outsideY) b.vy *= -1
      b.x = oldX
      b.y = oldY
      b.t = Math.atan2(b.vy, b.vx)
      b.bounces++
      return
    }
    if (b.kind === 4) area(b, b)
    b.life = 0
    return
  }
  if (b.bad) {
    if (distance(hero, b) < 17) {
      if (b.missile) {
        impactSound('rocketHit', 0.18)
        impactAnimation(b, 'smoke_d', 16)
      }
      hurt(b.damage, b)
      b.life = 0
    }
    return
  }
  for (const e of room.foes) {
    if (
      e.hp <= 0 ||
      e.arrival > 0 ||
      b.hits.has(e) ||
      Math.abs(b.x - e.x) >= 30 ||
      Math.abs(b.y - e.y) >= 30
    )
      continue
    if (e.cover > 0) {
      move(e, 3 * Math.cos(b.t), 3 * Math.sin(b.t))
      b.t += Math.PI + ((Math.random() < 0.5 ? -1 : 1) * (20 + Math.random() * 20) * Math.PI) / 180
      const speed = Math.hypot(b.vx, b.vy)
      b.vx = speed * Math.cos(b.t)
      b.vy = speed * Math.sin(b.t)
      b.hits.add(e)
      burst(b, '#67eaff', 6)
      return
    }
    damageTarget(b, e)
    if (b.kind === 4) area(b, b)
    else if (!b.mods.pierce) impactSound('objectHit', 0.07)
    if (!b.mods.pierce) {
      b.life = 0
      break
    }
  }
}
function restoreShield(amount) {
  hero.shield = Math.min(capacity(), hero.shield + amount)
}
function autoRepair() {
  if (hero.repairWait > 0) return
  const i = hero.items.findIndex((g, j) => j >= weaponSlots && j < bagStart && g?.type === 12)
  if (i < 0) return
  restoreShield(stat(hero.items[i]))
  hero.items[i] = null
  hero.repairWait = 1
  sound('medkit')
}
function hurt(n, source) {
  if (debugState?.invincible || hero.safe > 0) return
  n *= difficulties[difficultyIndex(profile)].damage / 100
  if (run.mission === 8) n *= 0.9
  if (run.mission === 9) n *= 0.8
  if (source && Math.cos(angle(hero, source) - angle(hero, cursor)) > Math.SQRT1_2) n *= 1 - bonus(0) / 100
  const before = hero.shield / capacity()
  hero.shield = Math.max(0, hero.shield - n)
  const remaining = hero.shield / capacity()
  if (!(hero.warningWait > 0)) {
    const warning =
      before > 0.2 && remaining < 0.2
        ? 'shieldsCritical'
        : before > 0.5 && remaining < 0.5
          ? 'shieldsLow'
          : null
    if (warning) {
      sound(warning, 0.65)
      hero.warningWait = 10
    }
  }
  // A hit flashes the shield. Only the arrival timer grants temporary immunity.
  hero.flash = 0.06
  sound('playerLaserHit')
  burst(hero, '#61ddff')
  if (hero.shield < capacity() * 0.1) {
    for (let i = weaponSlots; i < bagStart; i++) {
      const g = hero.items[i]
      if (g?.type !== 11) continue
      hero.items[i] = null
      debris(hero, 2)
      burst(hero, '#ff9345', 42)
      for (const e of room.foes) if (distance(e, hero) < 200) hit(e, stat(g))
    }
  }
  if (hero.shield < capacity() * 0.25) autoRepair()
  if (hero.shield <= 0) {
    change('dead')
    save()
  }
}
const crateEnemies = [
  ['Swarm'],
  ['Swarm', 4],
  ['Turret'],
  ['Hulk'],
  ['SpiderGunner'],
  ['BigFlyBot'],
  ['HoverSwarm', 4],
  ['Inertia'],
  ['Walker'],
  ['Inertia', 1, 2],
  ['HoverSwarm2', 2, 0],
  ['Jumper', 4, 0],
  ['HoverSwarmGun', 4, 0],
]
function breakCrate(o) {
  if (
    room.hadTrap ||
    flags(run.at).includes(0) ||
    room.stations.some((s) => s.type === 'RespawnPoint') ||
    (room.clear && goal(run.at)) ||
    sequenceActive() ||
    Math.random() >= 0.1
  )
    return drop(o)
  if (distance(o, hero) <= 120) return
  routeField()
  const [type, count = 1, rank = 1] = crateEnemies[run.mission]
  let spawned = false
  for (let i = 0; i < count; i++) if (reinforce(type, rank, o)) spawned = true
  if (!spawned) return drop(o)
  room.hadTrap = true
  room.enraged = true
  room.clear = false
  room.fought = true
  sound('trap')
  notify('触发陷阱！')
}
function hit(o, n, direction, weapon) {
  if (o.hp <= 0 || o.arrival > 0 || (!o.type && !destructible(o))) return
  if (o.cover > 0 || o.retreat) return
  if (o.type === 'Swarm' || o.type === 'Jumper') room.enraged = true
  if (o.type && !(o.hitTime > 1e-8)) o.hitTime = 0.1
  if (o.type) impactSparks(o)
  o.hp -= n
  if (o.boss && run.mission === 11 && o.hp <= 2000) {
    o.hp = 2000
    return
  }
  if (o.hp > 0) return
  if (o.boss)
    room.bossWreck = {
      ...pointOf(o),
      time: 0,
      next: 0.1,
      nextSound: 0.3,
      heading: angle(o, hero) + Math.PI / 2,
    }
  else debris(o, !o.type && o.n > 3 ? 1.4 : o.type ? 1 : 0.65, direction)
  if (o.type || o.n <= 3) impactSound('explosion', 0.18)
  if (!o.type) {
    routeOrigin = -1
    room.scars ??= []
    room.scars.push({ ...pointOf(o), image: 'explosionscar_' + roll(1, 6), alpha: Math.random() })
    if (o.n <= 3) breakCrate(o)
    else {
      sound('gasTankDestroy')
      for (const p of [...room.props, ...room.foes])
        if (distance(p, o) < 100) hit(p, p.rank ? 30 : 10, undefined, weapon)
    }
    return
  }
  if (o.type === 'Spider') releaseSpiderMissile(o)
  if (o.type === 'SpiderSpit') {
    for (let i = 0; i < 3; i++) reinforce('Swarm', Math.min(3, (o.rank || 0) + 1), o)
  }
  hero.kills++
  gainExperience(o)
  if (weapon && weapon.xp !== masteryLimit(weapon)) {
    const earned = o.boss ? 10 : o.rank > 0 ? 3 : 1
    weapon.xp = Math.min(masteryLimit(weapon), (weapon.xp || 0) + earned)
    if (weapon.xp === masteryLimit(weapon)) notify(itemName(weapon) + ' 已精通 · 伤害翻倍')
  }
  drop(o)
}

// The level tables specify either an entire group or a small number of elites.
function assignRanks(foes) {
  for (const [type, rank, count] of world.ranks[run.mission]) {
    const group = foes.filter((e) => e.type === type)
    if (count && rank > 1) for (const e of group) e.rank = rank - 1
    if (!count) {
      for (const e of group) e.rank = rank
      continue
    }
    for (let i = 0; i < count && group.length; i++)
      group.splice(roll(0, group.length - 1), 1)[0].rank = rank
  }
  for (const e of foes) setHealth(e)
}
function setHealth(e) {
  const [base, extra] = healthByType[e.type] || [5, 40]
  const rank = e.rank || 0
  const hp = e.boss && run.mission === 12 ? base * 1.5 : base
  e.max = e.hp = (hp + rank * extra) * (rank === 3 ? 2 : 1)
}
const healthByType = {
  ShootingGrunt: [25, 120],
  Hulk: [30, 160],
  Spider: [10, 80],
  SpiderGunner: [50, 40],
  SpiderSpit: [40, 360],
  Swarm: [5, 20],
  Jumper: [400, 20],
  HoverSwarm: [25, 100],
  HoverSwarm2: [500, 2000],
  HoverSwarmGun: [1000, 100],
  Spawn: [25, 140],
  Hover: [20, 40],
  Turret: [20, 40],
  BigTurret: [200, 400],
  BigFlyBot: [40, 320],
  GunFighter: [150, 560],
  MineLayer: [100, 400],
  Walker: [200, 800],
  Sleeper: [300, 672],
  Beserker: [750, 1600],
  Inertia: [50, 400],
  ComsTower: [100, 40],
  HoverSpawn: [2000, 40],
  Boss: [10000, 40],
}
;
const objectives = [
  '寻找维修电梯',
  '恢复通信',
  '摧毁机器人生产线',
  '切断电源',
  '营救穿梭机',
  '前往上层甲板',
  '保卫停机坪',
  '消灭刺客机器人',
  '收集稀有武器',
  '重设空间站航向',
  '启动反推引擎',
  '营救幸存者',
  '掩护撤离船',
]
const lootSeconds = 20
const objectiveRooms = () => Object.keys(mapData()).filter(goal)
function shuttleWaiting(state) {
  return (state.launch ?? 0) < 2 - 1e-8 && state.stations.some((s) => s.type === 'Shuttle')
}
function objectiveDone(k) {
  const state = run.rooms[k]
  if (!state?.clear || state.loot.some((l) => l.type === 'KeyPlace')) return false
  if (run.mission === 8) {
    // Older saves recorded opened chests and uncollected drops, without a collection flag.
    if (state.rareRecovered != null) return state.rareRecovered
    return !state.loot.some(
      (l) =>
        l.type === 'TreasureChest' ||
        l.quest ||
        (l.quest == null && l.gear?.tier === 2 && modCount(l.gear) >= 2),
    )
  }
  if (shuttleWaiting(state)) return false
  return true
}
function objectiveLabel() {
  const targets = objectiveRooms()
  return objectives[run.mission] + '   ' + targets.filter(objectiveDone).length + '/' + targets.length
}
function sequenceActive() {
  if (run.lootTime != null) return true
  if (!goal(run.at) || !room.clear) return false
  return shuttleWaiting(room) || run.mission === 10
}
function restartMission() {
  if (mode !== 'restart') return
  const current = run.mission
  profile.run = null
  mission(current)
}
function finishMission() {
  if (mode !== 'play' || run.lootTime == null) return
  settleBossLoot()
  profile.unlocked = Math.max(profile.unlocked, run.mission + 1)
  profile.run = null
  delete run.lootTime
  change('complete')
  save()
}
function updateObjective(dt) {
  if (room.bossWreck) return
  if (run.lootTime != null) {
    run.lootTime -= dt
    if (run.lootTime <= 1e-8) finishMission()
    return
  }
  if (!goal(run.at) || !room.clear || hero.shield <= 0) return
  if (shuttleWaiting(room)) return
  if (run.mission === 10) {
    if (!room.machine) sound('machineOn')
    room.machine = (room.machine || 0) + dt
    if (room.machine < 3) return
  }
  if (!objectiveDone(run.at)) return
  const targets = objectiveRooms()
  const done = targets.filter(objectiveDone).length
  if (done !== run.objectives) {
    run.objectives = done
    notify(objectiveLabel())
    save()
  }
  if (done !== targets.length || room.loot.some((l) => l.type === 'TreasureChest')) return
  shots = shots.filter((b) => !b.bad)
  run.lootTime = lootSeconds
  save()
}
function finalWave(dt) {
  if (run.mission !== 9 || !goal(run.at) || room.clear) return false
  if (!room.wave && room.foes.length) return false
  room.wave ??= { count: 0, wait: 1 }
  const wave = room.wave
  if (wave.count >= 10) return false
  wave.wait -= dt
  if (wave.wait <= 1e-8) {
    if (!wave.count) {
      notify('敌军来袭！')
      sound('trap')
    }
    if (!reinforce('Sleeper', 1)) return true
    wave.count++
    wave.wait = 1
  }
  return true
}
function regenerate(k) {
  const state = run.rooms[k]
  const fresh = newRoom(k)
  state.foes = fresh.foes
  state.ambush = fresh.ambush
  state.ambushTime = 0
  state.clear = false
  state.fought = true
  state.enraged = false
  delete state.launch
  delete state.bossWreck
  delete state.xpToShow
  delete state.wave
}
function respawn() {
  if (mode !== 'dead') return
  if (!room.clear) regenerate(run.at)
  let reclaimed = 0
  for (let n = 0; n < 2; n++) {
    const frontier = []
    for (const [k, state] of Object.entries(run.rooms)) {
      if (!state.clear || goal(k) || flags(k).includes(0) || k === run.checkpoint) continue
      if (!mapData()[k][2].some(([type]) => enemyImages[type])) continue
      for (let i = 0; i < 4; i++) {
        const next = neighbor(i, k)
        if (mapData()[next] && !run.rooms[next]?.clear) frontier.push(k)
      }
    }
    if (!frontier.length) break
    regenerate(random(frontier))
    reclaimed++
  }
  const cost = reclaimed ? Math.min(hero.cash, hero.level * 50) : 0
  hero.cash -= cost
  hero.shield = capacity()
  enter(run.checkpoint)
  if (reclaimed)
    notify('敌军夺回了 ' + reclaimed + (reclaimed === 1 ? ' 个房间' : ' 个房间') + '   -$' + cost)
}
;
function reinforce(type, rank, origin = null) {
  if (room.foes.filter((e) => e.type === type && e.hp > 0).length >= 15) return
  const tiles = [...routes.keys()]
    .map((k) => board.get(k))
    .filter(
      (p) =>
        p && walkable(p.x, p.y) && distance(p, hero) > 45 && !room.foes.some((e) => distance(e, p) < 32),
    )
  const distant = tiles.filter((p) => distance(p, hero) > 400)
  const point = origin
    ? tiles.sort((a, b) => distance(a, origin) - distance(b, origin))[0]
    : random(distant.length ? distant : tiles)
  if (!point) return
  const child = enemy(type, point.x, point.y)
  child.rank = rank
  setHealth(child)
  child.arrival = 0.45
  room.foes.push(child)
  sound('enemySpawn', 0.1)
  return child
}
function bossDrones(e) {
  for (let i = 0; i < 3; i++) {
    if (room.foes.filter((o) => o.type === 'HoverSwarmGun').length >= 6) break
    const drone = reinforce('HoverSwarmGun', 0, e)
    if (drone) Object.assign(drone, { fire: 2, fromBoss: true })
  }
}
function enemyDamage(e) {
  const multiplier = { BigTurret: 4, GunFighter: 4, Beserker: 4, Sleeper: 2.5, HoverSwarmGun: 3 }
  return (8 + 6 * (e.rank || 0)) * (multiplier[e.type] || 1)
}
function enemyShot(e, source, speed, image, multiplier = 1) {
  const heading = (e.aimAngle ?? angle(source, hero)) + ((Math.random() - 0.5) * Math.PI) / 12
  fire(source, heading, speed, true, enemyDamage(e) * multiplier, image)
  const flash = e.type === 'BigTurret' ? 'gun_flash_2' : e.type === 'SpiderGunner' ? 'laser_flash' : 'gun_flash'
  muzzleFlash(source, heading, flash)
}
function shootMissile(e, source) {
  const heading = (e.aimAngle ?? angle(source, hero)) + ((Math.random() - 0.5) * Math.PI) / 9
  fire(source, heading, 350, true, e.type === 'Beserker' ? 64 : 16, 'spider_shot001')
  shots.at(-1).missile = true
  sound('rocketShoot', 0.09)
}
const bossLandingSites = [
  [144, 187],
  [134, 121],
  [148, 223],
  [674, 154],
  [666, 208],
  [661, 259],
  [139, 490],
  [260, 500],
  [393, 501],
  [533, 499],
  [660, 510],
].map(([x, y]) => point(x, y))

function bossExplosionStep(dt) {
  const wreck = room.bossWreck
  if (!wreck) return
  wreck.time += dt
  if (wreck.time >= 1 - 1e-8) {
    debris(wreck, 2.4)
    burst(wreck, '#fff6ae', 55)
    sound('cannon', 0.35)
    delete room.bossWreck
    return
  }
  if (wreck.time < wreck.next) return
  const spot = point(wreck.x + roll(-32, 32), wreck.y + roll(-32, 32))
  debris(spot, wreck.time > 0.9 ? 1.5 : 1.05)
  burst(spot, '#ff9832', 10)
  if (wreck.nextSound <= wreck.time) {
    impactSound('explosion', 0.22)
    wreck.nextSound += 0.3
  }
  wreck.next += wreck.time >= 0.9 ? 0.02 : 0.1
}

function bossStep(e, dt) {
  e.cycle = (e.cycle || 0) + dt
  if (run.mission === 11) {
    if (e.hp <= 2000) {
      if (e.drilling) sound('drillEnd', 0.15)
      e.drilling = false
      delete e.destination
      e.drillTime = Math.max(0, Math.min(0.63, e.drillTime || 0) - dt)
      if (e.drillTime > 0) return
      e.extension = Math.max(0, (e.extension || 0) - dt)
      if (e.extension > 0) return
      e.retreat = (e.retreat || 0) + dt
      e.x = Math.max(200, e.x - 180 * dt)
      if (e.retreat >= 0.5) {
        bossDrones(e)
        burst(e, '#67faff', 50)
        e.hp = 0
        sound('teleport')
        notify('目标已逃脱，消灭剩余护卫')
      }
      return
    }
    if (e.cycle < 0.5) return
    if (!e.deployed) {
      e.deployed = true
      bossDrones(e)
    }
    const shuttle = room.stations.find((s) => s.type === 'Shuttle')
    if (!shuttle) return
    if (!e.drilling) {
      e.drilling = true
      e.destination = point(shuttle.x + 20, shuttle.y)
    }
  } else finalBossReinforcements(e, dt)
  moveBoss(e, dt)
}
function finalBossReinforcements(e, dt) {
  e.support ??= 3 + Math.random() * 4
  e.support -= dt
  if (e.support <= 0) {
    e.support = 3 + Math.random() * 4
    const site = random(bossLandingSites)
    const guards = room.foes.filter((o) => !o.boss && o.type !== 'HoverSwarmGun')
    if (guards.length < 3 && distance(site, e) > 100 && distance(site, hero) > 100)
      reinforce(random(['Sleeper', 'Walker', 'Inertia', 'BigTurret', 'GunFighter']), 2, site)
  }
  if (e.cycle >= 6 && !e.drilling) {
    e.cycle -= 6
    bossDrones(e)
    e.drilling = e.hp < 4000 && room.stations.some((s) => s.type === 'Ship')
    const distant = bossLandingSites.filter((site) => distance(site, e) > 300)
    e.destination = e.drilling ? point(395, 124) : random(distant)
  }
}
function moveBoss(e, dt) {
  e.legs = clamp((e.legs || 0) + (e.destination ? dt : -dt) / 0.49, 0, 1)
  if (e.destination) {
    const heading = angle(e, e.destination)
    const step = Math.min(distance(e, e.destination), 180 * dt)
    e.x += step * Math.cos(heading)
    e.y += step * Math.sin(heading)
    if (distance(e, e.destination) < 2) {
      delete e.destination
      if (e.drilling) sound('drillStart', 0.18)
    }
    return
  }
  if (e.drilling) {
    e.drillAge = (e.drillAge || 0) + dt
    e.extension = Math.min(1, (e.extension || 0) + dt)
    if (e.extension === 1) {
      e.drillTime = (e.drillTime || 0) + dt
      if (e.drillTime >= 0.18 && (e.hold || 0) < 0.1) {
        e.hold = (e.hold || 0) + dt
        e.drillTime = 0.18
      }
      if (e.drillTime > 0.66) {
        e.sparkWait = (e.sparkWait || 0) - dt
        if (e.sparkWait <= 0) {
          burst(point(e.x, e.y + 79), '#ffd263', 3)
          e.sparkWait += 0.05
        }
      }
    }
    e.droneWait = (e.droneWait ?? 4.4) - dt
    if (e.droneWait <= 0) {
      e.droneWait += 4.4
      if (room.foes.filter((o) => o.type.startsWith('HoverSwarm')).length < 6) bossDrones(e)
    }
    return
  }
  bossVolley(e)
}
function bossVolley(e) {
  // Nine shots per volley, alternating the two mounts at 110..190 ticks.
  const tick = Math.floor(e.cycle * 100 + 1e-7)
  if (tick % 200 < 110 || tick % 10 !== 0 || e.lastShotTick === tick) return
  e.lastShotTick = tick
  const side = tick % 20 === 0 ? -25 : 25
  const t = angle(e, hero)
  const muzzle = point(
    e.x + 50 * Math.cos(t) - side * Math.sin(t),
    e.y + 50 * Math.sin(t) + side * Math.cos(t),
  )
  enemyShot(e, muzzle, 700, 'boss_bullet')
  sound('bigTurretFire', 0.12)
}
// Patrol targets are transient. Rebuild them after loading a save.
const patrols = new WeakMap()
function patrolClear(from, to) {
  const left = Math.min(from % 15, to % 15)
  const right = Math.max(from % 15, to % 15)
  const top = Math.floor(Math.min(from, to) / 15)
  const bottom = Math.floor(Math.max(from, to) / 15)
  for (let y = top; y <= bottom; y++) {
    for (let x = left; x <= right; x++) {
      const key = y * 15 + x
      if (key === from) continue
      const p = board.get(key)
      if (!p || !walkable(p.x, p.y)) return false
    }
  }
  return true
}

function wander(e, dt, speed, keepAway = 150, flying = false) {
  if (!speed) return
  const from = cell(e.x, e.y)
  const state = patrols.get(e) || { crowd: 0, cooldown: 0 }
  patrols.set(e, state)
  state.cooldown = Math.max(0, state.cooldown - dt)
  state.crowd = Math.max(0, state.crowd - dt)
  if (state.crowd > 0.4) {
    state.target = null
    state.crowd = 0
  }
  let target = state.target
  if (!target || from === cell(target.x, target.y)) {
    // EnemyBase keeps a heading across cells, occasionally rerolling one axis.
    if (!target) {
      state.dx = roll(-3, 3)
      state.dy = roll(-3, 3)
    } else if (Math.random() < 0.5) {
      if (Math.random() < 0.5) state.dx = roll(-3, 3)
      else state.dy = roll(-3, 3)
    }
    const x = (from % 15) + state.dx
    const y = Math.floor(from / 15) + state.dy
    const key = y * 15 + x
    state.target = null
    if (x < 0 || x >= 15 || y < 0 || y >= 11 || key === from || !patrolClear(from, key)) return
    target = board.get(key)
    state.target = target
    state.stuck = 0
  }
  if (distance(hero, target) < Math.min(keepAway, distance(hero, e))) {
    state.target = null
    return
  }
  const heading = angle(e, target)
  const before = distance(e, target)
  if (flying) glide(e, heading, speed, 0.95, dt)
  else move(e, Math.cos(heading) * speed * dt, Math.sin(heading) * speed * dt)
  state.stuck = distance(e, target) >= before ? state.stuck + dt : 0
  if (state.stuck > 0.4) state.target = null
}

function redirectPatrol(e, dt) {
  const state = patrols.get(e)
  if (!state) return
  state.crowd += 4 * dt
  if (e.type === 'Hulk' && !state.cooldown) {
    state.target = null
    state.cooldown = 0.2
  }
}
function walkerGuns(e) {
  const rank = e.rank || 0
  const mult = rank === 3 ? 2 : 1
  e.guns ??= [
    { hp: (320 + rank * 560) * mult, wait: 0.9, round: 0 },
    { hp: (160 + rank * 480) * mult, wait: 1.5, round: 0 },
  ]
  const heading = e.face ?? 0
  return e.guns.map((gun, i) => {
    const offset = i ? -16 : 16
    return { gun, x: e.x + offset * Math.cos(heading), y: e.y + offset * Math.sin(heading) }
  })
}
function walkerStep(e, dt) {
  wander(e, dt, 35)
  for (const p of walkerGuns(e)) {
    const gun = p.gun
    if (gun.hp <= 0) continue
    gun.wait -= dt
    if (gun.wait > 0 || solidAt(p.x, p.y, 0)) continue
    const front = gun === e.guns[0]
    enemyShot(e, p, 490, front ? 'sleeperbullet' : 'gruntbullet', front ? 2.5 : 1)
    sound('enemyShoot', 0.06)
    gun.round = (gun.round + 1) % 6
    gun.wait = gun.round ? 0.2 : 1
  }
}
function releaseSpiderMissile(e) {
  if (e.launched) return
  e.launched = true
  e.spawn = 0
  fire(e, angle(e, hero), 175, true, 32, 'spider_shot001')
  Object.assign(shots.at(-1), { missile: true, heavyMissile: true })
  sound('rocketShoot', 0.16)
}

function spiderStep(e, dt) {
  const rank = e.rank || 0
  if (!e.launched) {
    const range = [200, 400, 800, 800][rank]
    if (distance(e, hero) >= range || !clearPath(e, hero, false)) {
      e.aim = 0
      approach(e, dt * 0.8)
      return
    }
    e.aim = (e.aim || 0) + dt * [2, 8, 18, 18][rank]
    if (e.aim >= 1) releaseSpiderMissile(e)
    return
  }
  wander(e, dt, e.hp < e.max ? 100 : 65, 100)
  if (!rank || e.spawn >= 12) return
  e.hatchWait = (e.hatchWait ?? 0.8) - dt
  if (e.hatchWait <= 0) {
    e.hatchWait += 0.8
    if (reinforce('Swarm', rank - 1, e)) {
      e.spawn++
      room.enraged = true
    }
  }
}

function carrierStep(e, dt) {
  // Stop for one second on reaching a patrol point and deploy a group of five.
  if (e.deployLeft > 0) {
    if (e.fire <= 0) {
      const type = run.mission === 12 && Math.random() < 0.25 ? 'HoverSwarmGun' : 'HoverSwarm2'
      reinforce(type, 0, e)
      e.deployLeft--
      e.fire += 0.2
    }
    return
  }
  if (!e.patrol?.length) {
    const origin = cell(e.x, e.y)
    const field = pathsTo(origin)
    const tiles = [...field.keys()].filter((k) => {
      const p = board.get(k)
      return p && p.x >= 100 && p.x <= 700 && p.y >= 100 && p.y <= 500 && distance(e, p) > 200
    })
    let target = random(tiles)
    if (target == null) {
      e.deployLeft = 5
      e.fire = 0.2
      return
    }
    e.patrol = []
    while (target !== origin) {
      e.patrol.push(pointOf(board.get(target)))
      target = field.get(target)
    }
  }
  const goal = e.patrol.at(-1)
  const t = angle(e, goal)
  if (distance(e, goal) < 2) {
    e.patrol.pop()
    if (!e.patrol.length) {
      e.deployLeft = 5
      e.fire = 0.2
    }
  } else if (!move(e, Math.cos(t) * 80 * dt, Math.sin(t) * 80 * dt)) e.patrol = []
}

function spitterStep(e, dt) {
  if (e.spawn >= 16) {
    approach(e, dt * 4)
    return
  }
  wander(e, dt, 100)
  if (e.fire > 0 || room.foes.length >= 16) return
  fire(e, angle(e, hero) + ((Math.random() - 0.5) * Math.PI) / 12, 350, true, 8, 'spider_shot')
  const pod = shots.at(-1)
  pod.hatch = true
  pod.rank = Math.min(3, (e.rank || 0) + 1)
  sound('grenadeShoot', 0.12)
  e.spawn++
  e.fire = spitterDelay()
}

// A 0.5% chance per 10 ms tick after the 50-tick cooldown.
function spitterDelay() {
  return 0.51 + Math.floor(Math.log1p(-Math.random()) / Math.log(0.995)) * 0.01
}

function laserEnemyStep(e, dt) {
  e.aimPeriod ??= roll(200, 260) / 100
  e.aimLeft ??= e.aimPeriod
  const range = distance(e, hero)
  const visible = clearPath(e, hero, true)
  if (!visible || range > 220) e.aimLeft = e.aimPeriod
  if (e.aimLeft > e.aimPeriod - 0.4 || range > 200) approach(e, dt * 2)
  if (!visible || (range > 200 && e.aimLeft >= e.aimPeriod - 0.2)) return
  const previous = e.aimLeft
  e.aimLeft -= dt
  for (let i = 0; i < 6; i++) {
    const time = 1.1 - i * 0.2
    if (previous <= time || e.aimLeft > time) continue
    const t = angle(e, hero)
    const side = i % 2 ? 12 : -12
    const muzzle = point(
      e.x + 12 * Math.cos(t) - side * Math.sin(t),
      e.y + 12 * Math.sin(t) + side * Math.cos(t),
    )
    fire(muzzle, angle(muzzle, hero), 0, true, enemyDamage(e), 'laser_S')
    const beam = shots.at(-1)
    beam.enemyLaser = true
    beam.end = pointOf(hero)
    beam.range = distance(muzzle, hero)
    setLaserTiming(beam)
    muzzleFlash(muzzle, beam.t, 'laser_flash')
    sound('laserEnemyFire', 0.09)
  }
  if (e.aimLeft <= 0) e.aimLeft = e.aimPeriod
}

function turretStep(e, dt) {
  const big = e.type === 'BigTurret'
  const target = angle(e, hero)
  e.turretAngle ??= target
  const delta = target - e.turretAngle
  const error = Math.atan2(Math.sin(delta), Math.cos(delta))
  const step = (((big ? 50 : 200) * Math.PI) / 180) * dt
  e.turretAngle += clamp(error, -step, step)
  e.recoil = Math.max(0, (e.recoil || 0) - dt)
  const tick = Math.floor(e.phase * 100 + 1e-7)
  if (tick % 200 < 140 || tick % (big ? 10 : 20) !== 0 || tick === e.lastShotTick) return
  e.lastShotTick = tick
  if (Math.abs(error) > step + (2 * Math.PI) / 180) return
  e.side = -(e.side || -1)
  const side = e.side * (big ? 8 : 4)
  const forward = big ? 24 : 12
  const t = e.turretAngle
  const muzzle = point(
    e.x + forward * Math.cos(t) - side * Math.sin(t),
    e.y + forward * Math.sin(t) + side * Math.cos(t),
  )
  const [speed, image, audio] = big
    ? [525, 'big_turret_bullet', 'bigTurretFire']
    : [350, 'particle', 'turretFire']
  enemyShot(e, muzzle, speed, image)
  e.recoil = 0.1
  sound(audio, 0.07)
}

function shootingGruntStep(e, dt) {
  const tick = Math.floor(e.phase * 100 + 1e-7)
  const phase = tick % 100
  const close = distance(e, hero) < 250
  if (close && phase === 60 && e.lastShotTick !== tick) {
    e.lastShotTick = tick
    enemyShot(e, e, 350, 'gruntbullet')
    sound('shooteyGruntFire', 0.08)
  }
  const speed = close ? clamp(Math.min((phase - 30) / 25, (80 - phase) / 15), 0, 1) : 1
  if (speed > 0) approach(e, dt * speed * 1.6)
}
function rotatedMuzzle(e, side, forward) {
  const t = e.aimAngle ?? angle(e, hero)
  return point(
    e.x + forward * Math.cos(t) - side * Math.sin(t),
    e.y + forward * Math.sin(t) + side * Math.cos(t),
  )
}

function turnToHero(e, dt) {
  const target = angle(e, hero)
  e.aimAngle ??= target
  const delta = target - e.aimAngle
  const error = Math.atan2(Math.sin(delta), Math.cos(delta))
  const step = ((200 * Math.PI) / 180) * dt
  e.aimAngle += clamp(error, -step, step)
  return (Math.max(0, Math.abs(error) - step) * 180) / Math.PI
}

function shieldGunnerStep(e, dt) {
  approach(e, dt * 0.6)
  const error = turnToHero(e, dt)
  if (e.cover > 0) {
    e.coverDuration ??= e.cover
    e.cover = Math.max(0, e.cover - dt)
    e.salvo = 0
    return
  }
  e.coverWait = (e.coverWait ?? 0) - dt
  if (e.coverWait <= 0) {
    // This campaign has no Charge units. The original group bonus subtracts 50 ticks.
    e.coverDuration = e.cover = roll(1, 149) / 100
    e.coverWait = roll(150, 249) / 100
    e.salvo = 0
    return
  }
  const previous = e.salvo || 0
  e.salvo = previous + dt
  const tick = Math.floor(e.salvo * 100 + 1e-7)
  if (tick >= 100 || tick === Math.floor(previous * 100 + 1e-7) || tick % 10 || error > 30) return
  if (distance(e, hero) > 300) {
    if (tick % 20 === 0) shootMissile(e, rotatedMuzzle(e, 10, 20))
  } else {
    enemyShot(e, rotatedMuzzle(e, 10, 10), 700, 'particle')
    sound('shieldGunnerFire', 0.07)
  }
}

function hunterStep(e, dt) {
  const sleeper = e.type === 'Sleeper'
  let speed = 200
  if (sleeper) {
    if (!e.awake && e.hp === e.max) return
    e.awake = (e.awake || 0) + dt
    if (e.awake <= 1) return
    const allies = room.foes.filter((o) => o.type === 'Sleeper' && o.awake && o.hp > 0).length
    speed = 100 * Math.min(1, e.awake - 1) * Math.sqrt(allies)
  }
  wander(e, dt, speed, 0)
  const error = turnToHero(e, dt)
  const tick = Math.floor(e.phase * 100 + 1e-7)
  if (
    (sleeper && e.awake < 2) ||
    error >= 1 ||
    tick % 300 <= (sleeper ? 240 : 200) ||
    tick % 10 ||
    e.lastShotTick === tick
  )
    return
  e.lastShotTick = tick
  e.side = -(e.side || 1)
  enemyShot(e, rotatedMuzzle(e, 10 * e.side, 10), 700, sleeper ? 'sleeperbullet' : 'hunter_bullet')
  sound(sleeper ? 'sleeperFire' : 'hunterFire', 0.07)
}

// The AS3 integrator applies inertia once per centisecond.
function glide(e, heading, speed, inertia, dt) {
  const retain = inertia ** (dt * 100)
  const target = speed * inertia
  e.vx = (e.vx || 0) * retain + Math.cos(heading) * target * (1 - retain)
  e.vy = (e.vy || 0) * retain + Math.sin(heading) * target * (1 - retain)
  const x = e.x,
    y = e.y
  move(e, e.vx * dt, e.vy * dt)
  if (e.x === x) e.vx = 0
  if (e.y === y) e.vy = 0
}

function swarmFlight(e, dt) {
  const inertia = e.type === 'Inertia'
  const armed = e.type === 'HoverSwarmGun'
  e.flightAge = (e.flightAge || 0) + dt
  const dest = approachTarget(e)
  let heading = angle(e, dest)
  if (!inertia && e.type !== 'HoverSwarm') {
    e.formTime ??= 4 + Math.random() * 4
    e.formAngle ??= ((Math.random() * 2 - 1) * Math.PI) / 3
    if (dest === hero) heading += e.formAngle * Math.max(0, 1 - e.flightAge / e.formTime)
  }
  const speed = inertia ? 100 * Math.sqrt(e.flightAge) : armed ? 224 : e.type === 'HoverSwarm2' ? 200 : 160
  glide(e, heading, speed, 0.98, dt)
  e.aimAngle = heading
  if (!armed || e.fire > 0 || Math.cos(heading - angle(e, hero)) < Math.cos(Math.PI / 6)) return
  e.side = -(e.side || 1)
  enemyShot(e, rotatedMuzzle(e, 8 * e.side, 0), 350, 'droidshot')
  sound('hoverFire', 0.07)
  e.fire = 0.5
}

function mobileGunnerStep(e, dt) {
  const spider = e.type === 'SpiderGunner'
  const big = e.type === 'BigFlyBot'
  e.nextBurst = (e.nextBurst ?? Math.random() * 3) - dt
  if (e.nextBurst <= 0) {
    e.nextBurst = 4 + Math.random() * 3
    e.burstTime = 0
    e.missiles = big && Math.random() < 0.5
  }
  const previous = e.burstTime ?? 2
  e.burstTime = Math.min(2, previous + dt)
  const ramp = clamp((Math.abs(e.burstTime - 1) - 0.5) * 2, 0, 1)
  if (spider) wander(e, dt, ramp * 100, 50)
  else wander(e, dt, 20 + 180 * ramp, 50, true)
  const error = turnToHero(e, dt)
  const tick = Math.floor(e.burstTime * 100 + 1e-7)
  if (tick < 50 || tick >= 150 || tick === Math.floor(previous * 100 + 1e-7) || tick % 10 || error > 30)
    return
  e.side = -(e.side || 1)
  if (e.missiles) {
    if (tick % 30 === 0) shootMissile(e, rotatedMuzzle(e, 10 * e.side, -5))
  } else {
    const muzzle = rotatedMuzzle(e, (spider || big ? 10 : 5) * e.side, spider ? 10 : big ? 13 : 0)
    enemyShot(e, muzzle, 350, spider ? 'spidergunnershot' : 'droidshot')
    sound(spider ? 'spiderGunnerFire' : big ? 'bigHoverFire' : 'hoverFire', 0.07)
  }
}

function hulkStep(e, dt) {
  const error = turnToHero(e, dt)
  e.recoil = Math.max(0, (e.recoil || 0) - dt)
  if (e.windup == null) {
    wander(e, dt, 100)
    if (e.fire <= 0) e.windup = 0
    return
  }
  const previous = e.windup
  e.windup += dt
  if (e.windup >= 1.4 - 1e-8) {
    e.windup = null
    e.fire = 0.8 + Math.random() * 0.5
    return
  }
  const tick = Math.floor(e.windup * 100 + 1e-7)
  if (tick < 80 || tick % 10 || tick === Math.floor(previous * 100 + 1e-7) || error > 30) return
  e.side = -(e.side || 1)
  enemyShot(e, rotatedMuzzle(e, 12 * e.side, 8), 350, 'particle')
  e.recoil = 0.08
  sound('hulkFire', 0.07)
}

function pushable(e) {
  return !e.fixed && !e.boss && e.type !== 'Walker' && e.type !== 'HoverSpawn'
}
function separationRadius(e) {
  return e.type === 'Swarm' || e.type === 'Jumper' || e.type.startsWith('HoverSwarm') ? 8 : 20
}
function separateEnemies(dt) {
  // MainScene visits each pair twice at 100 Hz, moving each body 0.5 px per visit.
  const moving = room.foes.filter((e) => e.hp > 0 && !(e.arrival > 0) && !(e.frozen > 0) && pushable(e))
  for (let i = 0; i < moving.length; i++) {
    const a = moving[i]
    for (let j = i + 1; j < moving.length; j++) {
      const b = moving[j]
      const dx = b.x - a.x,
        dy = b.y - a.y
      if (Math.abs(dx) >= 40 || Math.abs(dy) >= 40) continue
      const gap = Math.hypot(dx, dy)
      const overlap = separationRadius(a) + separationRadius(b) - gap
      if (overlap <= 0) continue
      const step = Math.min(100 * dt, overlap / 2)
      const x = gap ? (dx / gap) * step : step
      const y = gap ? (dy / gap) * step : 0
      redirectPatrol(a, dt)
      redirectPatrol(b, dt)
      move(a, -x, -y, false)
      move(b, x, y, false)
    }
  }
}
function enemyStep(e, dt) {
  if (e.hp <= 0) return
  if (e.hitTime > 0) e.hitTime = Math.max(0, e.hitTime - dt)
  if (e.arrival > 0) {
    e.arrival -= dt
    return
  }
  if (e.frozen > 0) {
    e.frozen -= dt
    return
  }
  e.phase += dt
  e.fire -= dt
  if (e.type === 'Spider') return spiderStep(e, dt)
  if (
    !debugState?.invincible &&
    !e.boss &&
    hero.safe <= 0 &&
    distance(e, hero) < e.r + 10 &&
    clearPath(e, hero, true)
  ) {
    const impact = capacity() / 10 + e.hp
    e.hp = 0
    burst(e, '#ff9d39', 20)
    impactSound('explosion', 0.15)
    debris(e)
    hurt(impact, e)
    return
  }
  if (e.boss) return bossStep(e, dt)
  if (e.type === 'ComsTower') return
  if (e.type === 'Turret' || e.type === 'BigTurret') return turretStep(e, dt)
  if (e.type === 'ShootingGrunt') return shootingGruntStep(e, dt)
  if (e.type === 'Walker') return walkerStep(e, dt)
  if (e.type === 'MineLayer') return laserEnemyStep(e, dt)
  if (e.type === 'SpiderSpit') return spitterStep(e, dt)
  if (e.type === 'HoverSpawn') return carrierStep(e, dt)
  if (e.type === 'Spawn') {
    if (e.fire <= 0 && e.spawn < 15 && room.foes.length < 45) {
      const type = e.production || 'Grunt'
      if (reinforce(type, type === 'Jumper' ? 0 : (e.productionRank ?? e.rank ?? 0), e)) e.spawn++
      e.fire = 2
    }
    return
  }
  switch (e.type) {
    case 'Hulk':
      return hulkStep(e, dt)
    case 'Hover':
    case 'SpiderGunner':
    case 'BigFlyBot':
      return mobileGunnerStep(e, dt)
    case 'Sleeper':
    case 'GunFighter':
      return hunterStep(e, dt)
    case 'Beserker':
      return shieldGunnerStep(e, dt)
    case 'HoverSwarm':
    case 'HoverSwarm2':
    case 'HoverSwarmGun':
    case 'Inertia':
      return swarmFlight(e, dt)
    case 'Swarm':
    case 'Jumper':
      if (room.enraged) approach(e, dt * (e.type === 'Jumper' ? 2.4 : 1.2))
      else wander(e, dt, e.type === 'Swarm' ? 55 : 80, 200)
      return
    case 'Grunt':
      approach(e, dt)
  }
}
;
const canvas = document.querySelector('canvas'),
  floor = document.createElement('canvas')
floor.width = 800
floor.height = 600
let c = canvas.getContext('2d')
const art = {},
  gold = '#ffb400',
  cyan = '#61f9ff',
  white = '#f7fbff'
function box(x, y, w, h, color) {
  c.fillStyle = color
  c.fillRect(x, y, w, h)
}
function text(s, x, y, size = 18, color = cyan, align = 'center', font = 'Title', width = 780) {
  c.save()
  c.font = /[一-鿿]/.test(s)
    ? 'bold ' + size + 'px "Microsoft YaHei", "PingFang SC", sans-serif'
    : size + 'px ' + font + ',sans-serif'
  c.textAlign = align
  c.textBaseline = 'middle'
  c.fillStyle = '#000'
  c.fillText(s, x + 1, y + 2, width)
  c.fillStyle = color
  c.fillText(s, x, y, width)
  c.restore()
}
function blit(ctx, img, x, y) {
  if (img.sheet) ctx.drawImage(img.sheet, img.x, img.y, img.width, img.height, x, y, img.width, img.height)
  else ctx.drawImage(img, x, y)
}
function draw(name, x, y, a = 0, sx = 1, sy = sx, alpha = 1, add = false) {
  const img = art[name === 'shotgunbullet_H' ? 'shotgunbullet' : name]
  if (!img) throw new Error('Missing image: ' + name)
  c.save()
  c.translate(x, y)
  c.rotate(a)
  c.scale(sx, sy)
  c.globalAlpha *= alpha
  if (add) c.globalCompositeOperation = 'lighter'
  blit(c, img, -Math.floor(img.width / 2), -Math.floor(img.height / 2))
  c.restore()
}
function glow(x, y, r, color) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, color + '99')
  g.addColorStop(1, color + '00')
  box(x - r, y - r, r * 2, r * 2, g)
}
function inside(b) {
  return Math.abs(cursor.x - b.x) <= b.w / 2 && Math.abs(cursor.y - b.y) <= b.h / 2
}
function action(x, y, w, h, fn) {
  const rect = { x, y, w, h, fn }
  buttons.push(rect)
  return inside(rect)
}
function menuButton(s, x, y, fn, active = true) {
  const hot = active && action(x, y, 160, 43, fn)
  c.save()
  if (!active) c.globalAlpha = 0.45
  draw(hot ? 'menu_button_over' : 'menu_button', x, y)
  text(s, x - 10, y, 18, hot ? white : gold, 'center', 'Slant', 116)
  c.restore()
}
function blueButton(s, x, y, fn) {
  const hot = action(x, y, 156, 36, fn)
  draw('ok', x, y)
  text(s, x, y, 16, hot ? gold : cyan, 'center', 'Title', 135)
}
const floorLabels = {
  decal_free_01: '维修区 06',
  decal_free_05: '一层维修电梯',
  decal_free_24: '出口',
  decal_free_25: '一层货运港',
  decal_free_46: '穿梭机库',
  decal_free_47: '甲板',
  decal_free_48: '维修区',
  decal_free_58: '甲板电梯',
}
function sceneObject(o) {
  const [type, x, y, n, alpha = 1, deg = 0, sx = 1, sy = 1, brightness = 1, add = false] = o
  const name = world.lookup[type]?.[n]
  if (!name) return
  c.save()
  if (brightness !== 1) c.filter = 'brightness(' + Math.max(0.05, brightness) + ')'
  if (floorLabels[name]) {
    c.translate(x, y)
    c.rotate((deg * Math.PI) / 180)
    c.scale(Math.abs(sx), Math.abs(sy))
    c.globalAlpha = alpha
    if (name === 'decal_free_01') c.rotate(-Math.PI / 2)
    const arrow = name === 'decal_free_24' || name === 'decal_free_05'
    if (arrow) draw('decal_free_49', 0, -16, 0, 0.72)
    text(
      floorLabels[name],
      0,
      arrow ? 17 : 0,
      name === 'decal_free_24' ? 26 : 17,
      '#ded6c0',
      'center',
      'Title',
      name === 'decal_free_01' ? 100 : art[name].width,
    )
    c.restore()
    return
  }
  draw(name === 'decal_free_02' ? 'prop_12' : name, x, y, (deg * Math.PI) / 180, sx, sy, alpha, add)
  c.restore()
}
// GameLevel applies the episode colour transform before multiplying the floor.
let floorTexture,
  textureMission = -1
function missionTexture() {
  if (textureMission === run.mission) return floorTexture
  const layer = document.createElement('canvas')
  layer.width = 800
  layer.height = 600
  const ctx = layer.getContext('2d')
  ctx.drawImage(art.floor_base, 0, 0)
  const pixels = ctx.getImageData(0, 0, 800, 600)
  const [red, green, blue] = media.tints[run.mission]
  const data = pixels.data
  for (let i = 0; i < data.length; i += 4) {
    data[i] *= red
    data[i + 1] *= green
    data[i + 2] *= blue
  }
  ctx.putImageData(pixels, 0, 0)
  textureMission = run.mission
  floorTexture = layer
  return layer
}
function bake() {
  const old = c
  c = floor.getContext('2d')
  c.drawImage(art[pitName(run.mission)], 0, 0)
  c.save()
  c.beginPath()
  for (const p of board.values()) c.rect(p.x - 26, p.y - 26, 52, 52)
  c.clip()
  box(0, 0, 800, 600, '#fff')
  for (const p of board.values()) if (p.bridge) draw('floor_tile_01', p.x, p.y)
  for (const o of layout) if (o[0] === 'FloorTile') sceneObject(o)
  c.globalCompositeOperation = 'multiply'
  c.drawImage(missionTexture(), 0, 0)
  c.restore()
  for (const o of layout) if (o[0] === 'FloorDecal' || o[0] === 'FreeFloorDecal') sceneObject(o)
  if ((!run.mission && flags(run.at).includes(0)) || (run.mission === 6 && goal(run.at))) {
    draw('ship', 200, 300)
    glow(130, 224, 30, '#ffba5f')
    glow(269, 224, 30, '#ffba5f')
    glow(200, 435, 30, '#58ceff')
  }
  draw('walls', 400, 300)
  c = old
}
const captions = [
  ['佣兵飞船「暗星号」', '正在进入火星轨道'],
  ['目的地　泰坦一号空间站', '空间站已被敌方机器人占领'],
  ['任务　夺回泰坦一号空间站'],
]
const asteroids = [
  [949, 442, 1],
  [232, 93, 0.75],
  [430, 507, 0.4],
  [491, 253, 0.2],
]
function storyLayers(layers, tick, x = 0, y = 0) {
  for (const layer of layers) {
    const {
      name,
      baseRotation = 0,
      baseScaleX = 1,
      baseScaleY = 1,
      baseAlpha = 1,
      Interval,
      BlinkAlpha,
      Speed,
    } = layer
    layer.offset ??= roll(0, 100)
    let rotation = baseRotation
    if (layer.rotationSpeed) {
      layer.startAngle ??= Math.random() * 360
      rotation = layer.startAngle + tick * layer.rotationSpeed
    }
    const time = tick + layer.offset
    let alpha = baseAlpha
    if (Interval && time % Interval > Interval / 2) alpha *= BlinkAlpha
    if (Speed) alpha *= (1 + Math.sin((time * Speed * Math.PI) / 90)) / 2
    if (!alpha) continue
    if (layer.brightness) c.filter = 'brightness(' + layer.brightness + ')'
    draw(
      name,
      x + layer.x,
      y + layer.y,
      (rotation * Math.PI) / 180,
      baseScaleX,
      baseScaleY,
      alpha,
      layer.additive,
    )
    if (layer.brightness) c.filter = 'none'
  }
}
function drawStory(elapsed) {
  if (elapsed >= 19.6) {
    change('menu')
    return
  }
  const scene = Math.floor(elapsed / 7)
  const tick = Math.floor((elapsed - scene * 7) * 100)
  storyLayers(storyData.scenes[scene], tick)
  if (scene === 0) {
    asteroids.forEach(([x, y, speed], i) => draw('ast_' + (i + 1), x - 0.75 * speed * tick, y))
  } else {
    const x = -50 + tick / 2,
      y = scene === 1 ? 500 : 400
    draw('story_ship_' + (3 - scene), x, y)
    storyLayers(storyData.ships[scene - 1], tick, x, y)
  }
  const lines = captions[scene]
  let count = Math.max(0, Math.floor((tick - 38) / 1.25))
  for (const [i, line] of lines.entries()) {
    text(line.slice(0, Math.max(0, count)), 10, 94 + i * 26, 20, cyan, 'left')
    count -= line.length + 1
  }
  if (elapsed < 0.5) box(0, 0, 800, 600, 'rgba(0,0,0,' + (1 - elapsed * 2) + ')')
  menuButton('跳过', 710, 550, () => change('menu'))
}
function menu() {
  const t = clock - entered
  if (mode === 'intro') return drawStory(t)
  draw('menu', 400, 300)
  draw('logo_glow', 399, 54, 0, 1, 1, 0.16 + 0.13 * Math.sin(clock * 2), true)
  box(181, 111, 435, 34, '#130e0c')
  text('机 械 杀 手　·　泰 坦 一 号', 400, 128, 20, gold)
  box(137, 584, 370, 16, '#04060a')
  text('一代　·　原作 © 2008 Rock Solid Arcade', 144, 592, 12, white, 'left')
  if (mode === 'menu') {
    const slide = 320 * Math.pow(Math.max(0, 1 - t * 2.8), 3)
    menuButton('开始游戏', 400 + slide, 246, () => {
      slot = 0
      change(profiles.some(Boolean) ? 'profiles' : 'name')
    })
    menuButton('选项', 400 - slide, 299, () => change('options'))
    menuButton('制作信息', 400 + slide, 352, () => change('credits'))
    menuButton('导出存档', 310, 405, exportSave)
    menuButton('导入存档', 490, 405, importSave)
    text(
      touchDevice
        ? '建议横屏游玩 · 可在选项中设置触控'
        : padCursor
          ? '左摇杆移动光标 · A 确认 · B 返回'
          : '战斗中按 F2 打开调试工具',
      400,
      459,
      15,
      white,
    )
  } else if (mode === 'restore') {
    box(82, 151, 636, 368, '#061428f5')
    text('确认恢复全部存档', 400, 187, 23, gold)
    text('当前角色', 250, 230, 16, cyan)
    text('备份中的角色', 550, 230, 16, cyan)
    const summary = (p) =>
      p
        ? p.name + ' · ' + p.hero.level + ' 级' + (p.run ? ' · 第 ' + (p.run.mission + 1) + ' 关' : '')
        : '空存档'
    profiles.forEach((p, i) => {
      const y = 264 + i * 30
      text(summary(p), 250, y, 15, white, 'center', 'Title', 248)
      text('→', 400, y, 18, cyan)
      text(summary(pendingSave.profiles[i]), 550, y, 15, white, 'center', 'Title', 248)
    })
    text('恢复会替换全部五个槽位和影音设置，包括空槽位', 400, 426, 16, gold)
    blueButton('取消', 300, 475, () => change('menu'))
    blueButton('确认覆盖', 500, 475, confirmRestore)
  } else if (mode === 'options') {
    settingsButtons(menuButton, 222)
    menuButton('重播开场', 310, 351, () => change('intro'))
    menuButton(touchLabel(), 490, 351, toggleTouch)
    menuButton('返回', 400, 415, () => change('menu'))
    controlHints(483)
  } else if (mode === 'credits') {
    text('原作 · Rock Solid Arcade', 400, 249, 34, gold)
    text('机械杀手 · 泰坦一号', 400, 297, 22, white)
    menuButton('返回', 400, 403, () => change('menu'))
  } else if (mode === 'profiles') {
    profiles.forEach((p, i) => {
      menuButton(p ? p.name : '空存档', 310, 206 + i * 53, () => {
        slot = i
        profile = p
        change(p ? 'missions' : 'name')
      })
      if (p)
        menuButton('删除', 495, 206 + i * 53, () => {
          deleteSlot = i
          change('delete')
        })
    })
    menuButton('返回', 400, 501, () => change('menu'))
  } else if (mode === 'delete') {
    text('确定删除存档 ' + profiles[deleteSlot].name + '？', 400, 230, 31, gold)
    menuButton('删除', 307, 304, () => {
      profiles[deleteSlot] = null
      save()
      change('profiles')
    })
    menuButton('返回', 495, 304, () => change('profiles'))
  } else if (mode === 'name') {
    text('输入驾驶员姓名', 400, 229, 36, gold)
    menuButton('继续', 400, 380, submitName)
    menuButton('返回', 400, 445, () => change(profiles.some(Boolean) ? 'profiles' : 'menu'))
  } else if (mode === 'missions') {
    text('选择任务', 400, 188, 27, gold, 'center', 'Slant')
    let i = 0
    for (const [j, count] of [4, 3, 3, 3].entries()) {
      const x = 111 + j * 193
      text('章节 ' + (j + 1), x, 243, 26, gold, 'center', 'Slant')
      for (let r = 0; r < count; r++) {
        const n = i++
        menuButton(
          (profile.run?.mission === n ? '继续任务 ' : '任务 ') + (n + 1),
          x,
          292 + 53 * r,
          () => prepareMission(n, () => mission(n)),
          n <= profile.unlocked || profile.run?.mission === n,
        )
      }
    }
    menuButton('返回', 305, 510, () => change('profiles'))
    difficultyButton(495, 510)
    text('点击切换难度', 495, 545, 14, white)
  }
}
const rankColors = ['#3bf875', '#368aff', '#ff3232', '#ff521b']
function rankedImage(name, rank) {
  const key = name + '-rank-' + rank
  if (art[key]) return key
  const src = art[name]
  const layer = document.createElement('canvas')
  layer.width = src.width
  layer.height = src.height
  const ctx = layer.getContext('2d')
  blit(ctx, src, 0, 0)
  const pixels = ctx.getImageData(0, 0, layer.width, layer.height)
  if (!pixels) return name
  const rgba = pixels.data
  // Recolor painted panels, retaining metallic highlights and shadows.
  const tint = [
    [0.08, 1, 0.27],
    [0.09, 0.48, 1],
    [1, 0.06, 0.04],
    [1, 0.14, 0.02],
  ][rank]
  for (let i = 0; i < rgba.length; i += 4) {
    if (!rgba[i + 3]) continue
    const low = Math.min(rgba[i], rgba[i + 1], rgba[i + 2])
    const strength = Math.max(rgba[i], rgba[i + 1], rgba[i + 2]) - low
    if (strength < 12) continue
    for (let j = 0; j < 3; j++) rgba[i + j] = low + strength * tint[j]
  }
  ctx.putImageData(pixels, 0, 0)
  art[key] = layer
  return key
}
function drawEnemy(e) {
  const t =
      (e.drilling || e.extension > 0) && !e.destination
        ? Math.PI
        : (e.aimAngle ?? angle(e, (e.boss && e.destination) || hero)) + Math.PI / 2,
    f = Math.floor(e.walk),
    dir = (e.face ?? 0) + Math.PI / 2
  if (e.arrival > 0 || e.retreat) {
    draw('teleport_ring', e.x, e.y, clock * 5, 1, 1, 0.9, true)
    glow(e.x, e.y, 40, '#38ceff')
  }
  let image = enemyImages[e.type]
  if (e.cover > 0) {
    const elapsed = Math.max(0, (e.coverDuration ?? e.cover + 0.1) - e.cover)
    image = frame('charge_shield', Math.min(6, Math.floor(Math.min(e.cover, elapsed) * 100)))
  }
  if (e.type === 'MineLayer' && e.aimLeft != null)
    draw('minelayerglow', e.x, e.y, t, 1, 1, clamp((2 - e.aimLeft) / 1.6, 0, 1), true)
  const rank = e.fromBoss ? 2 : e.rank || 0
  if (rank === 3) glow(e.x, e.y, e.r * 2.5, Math.sin(clock * 10) > 0 ? '#ff3420' : '#ffa52b')
  const body = (name, ...args) => {
    const sprite = e.boss ? name : rankedImage(name, rank)
    draw(sprite, ...args)
    if (e.hitTime > 0.04) {
      c.save()
      c.globalCompositeOperation = 'lighter'
      draw(sprite, ...args)
      c.restore()
    }
  }
  if (e.type.includes('Grunt') || ['Beserker', 'GunFighter', 'Sleeper'].includes(e.type)) {
    body(frame('grunt_legs', f % 20), e.x, e.y, dir)
  }
  if (e.type === 'Hulk') body(frame('hulk_legs', f % 20), e.x, e.y, dir)
  if (e.type === 'Walker') {
    for (const p of walkerGuns(e)) body(frame('grunt_legs', f % 20), p.x, p.y, dir)
  }
  if (e.type === 'Inertia')
    draw(
      frame('inertia_trail_', Math.floor(clock * 14) % 4),
      e.x - 18 * Math.sin(t),
      e.y + 18 * Math.cos(t),
      t,
      1,
      1,
      0.8,
      true,
    )
  if (e.type === 'Spider') image = frame('spider', f % 16)
  if (e.type === 'Swarm') image = frame('swarm', f % 16)
  if (e.type === 'Jumper') image = frame('jumper', f % 12)
  if (e.type.includes('Turret')) body('turretmedium', e.x, e.y)
  if (e.boss) {
    if (e.destination) {
      for (const side of [-10, 10]) {
        draw(
          'boss_thrust',
          e.x + side * Math.cos(t) - 35 * Math.sin(t),
          e.y + side * Math.sin(t) + 35 * Math.cos(t),
          t,
          0.8,
          1,
          0.8,
          true,
        )
      }
    }
    draw(frame('boss_fly', Math.round((e.legs || 0) * 7)), e.x, e.y, t)
    if ((e.drilling || e.extension > 0) && !e.destination) {
      const offset = 70 * (e.extension ?? 1)
      const index = Math.floor(((e.drillTime || 0) * 100) / 3)
      draw(frame('boss_drill', index > 21 ? 16 + ((index - 16) % 5) : index), e.x, e.y + offset, Math.PI)
      if (index > 21) glow(e.x, e.y + offset + 15, 24, '#ff9238')
    }
  }
  const facing =
    e.turretAngle != null
      ? e.turretAngle + Math.PI / 2
      : e.type === 'Walker'
        ? dir
        : e.type === 'Spawn'
          ? 0
          : t
  const recoil = (e.recoil || 0) * 50
  body(
    image,
    e.x - Math.sin(facing) * recoil,
    e.y + Math.cos(facing) * recoil,
    facing,
    1,
    1,
    e.type === 'Sleeper' && !e.awake ? 0.65 : 1,
  )
  if (e.type === 'Walker') {
    for (const [i, p] of walkerGuns(e).entries())
      if (p.gun.hp > 0) body(i ? 'turrettop' : 'turretmedium', p.x, p.y, angle(p, hero) + Math.PI / 2)
  }
  if (e.type === 'Sleeper' && e.awake)
    draw('sleeper_light', e.x, e.y, t, 1, 1, Math.min(e.awake, 1) * (e.awake % 1 < 0.5 ? 0.5 : 1), true)
  if (e.cover > 0) glow(e.x, e.y, 27, '#50dfff')
  if (e.type === 'Spider' && !e.launched) {
    if (e.aim > 0) glow(e.x, e.y, 8 + 8 * e.aim, '#ff9d20')
    draw('spider_shot001', e.x, e.y, t)
  }
  if (e.frozen > 0) {
    glow(e.x, e.y, e.r * 2, '#50ebff')
    draw('teleport_ring', e.x, e.y, 0, 0.82, 0.82, 0.75, true)
  }
  if (e.hp < e.max || e.boss) {
    const w = e.boss ? 108 : 30
    box(e.x - w / 2, e.y - e.r - 12, w, 4, '#110a08')
    box(e.x - w / 2, e.y - e.r - 12, (w * e.hp) / e.max, 3, e.boss ? '#df4622' : rankColors[rank])
  }
}
function drawPlayer() {
  // The original player and weapon bitmaps point down. The flash points up.
  const aim = angle(hero, cursor)
  const t = aim - Math.PI / 2
  const dx = Math.cos(aim),
    dy = Math.sin(aim)
  // PlayerBase offsets the feet towards the camera centre.
  draw(
    frame('player_legs', Math.floor(hero.walk) % 20),
    hero.x - (hero.x - 400) / 80,
    hero.y - (hero.y - 300) / 60,
    hero.face - Math.PI / 2,
  )
  for (let i = 0; i < weaponSlots; i++) {
    const g = hero.items[i]
    if (!g) continue
    const m = mount(i)
    const sprite = weapons[g.type][1] + '_' + ['s', 'm', 'h'][g.tier]
    const elapsed = firingTime - (weaponTimers.get(g)?.last ?? -Infinity)
    const phase = clamp((elapsed * 5) / 0.3, 0, 5)
    const kick = ([3, 10, 5, 10, 10, 5, 10][g.type] * phase ** 0.25 * (5 - phase)) / 4
    const back = art[sprite].height / 2 + kick
    draw(sprite, m.x - back * dx, m.y - back * dy, t, i % 2 ? 1 : -1, 1)
    if (elapsed < 0.045)
      draw('gun_flash', m.x + (5 - kick) * dx, m.y + (5 - kick) * dy, aim + Math.PI / 2, 1, 1, 0.9, true)
  }
  draw(frame('player_head', Math.min(7, Math.floor((hero.level - 1) / 5))), hero.x, hero.y, t)
  if (bonus(0)) draw('riotshield', hero.x, hero.y, t)
  if (hero.flash > 0) draw('teleport_ring', hero.x, hero.y, 0, 1, 1, 0.75, true)
}
function hud() {
  const shownXp = Math.max(0, hero.xp - Math.ceil(room.xpToShow || 0))
  for (const [x, w, label, fraction, color] of [
    [0, 93, '金币 ' + hero.cash, 0, gold],
    [95, 151, '护盾 ' + Math.ceil(hero.shield) + ' / ' + capacity(), hero.shield / capacity(), cyan],
    [558, 150, '经验 ' + shownXp + ' / ' + threshold(), shownXp / threshold(), gold],
    [710, 90, '等级 ' + hero.level, 0, gold],
  ]) {
    box(x, 0, w, 21, '#637683')
    box(x + 1, 0, w - 2, 20, '#081424')
    box(x + 2, 17, (w - 4) * fraction, 3, color)
    text(label, x + w / 2, 8, 12, white, 'center', 'Title', w - 6)
  }
  if (!room.clear && room.xpToShow > 0) text('+' + room.xpToShow, 633, 34, 14, gold)
  if (run.keys) {
    draw('icon_key0', 274, 13)
    text(run.keys, 292, 13, 15, gold)
  }
  for (const [n, x, fn] of [
    ['map', 681, () => change('map')],
    ['inv', 729, () => openBag(false)],
    ['menu', 777, () => change('pause')],
  ]) {
    const hot = mode === 'play' && action(x, 590, 47, 20, fn)
    box(x - 23, 580, 46, 20, hot ? gold : '#6084a2')
    box(x - 22, 581, 44, 18, '#081424')
    text({ map: '地图', inv: '背包', menu: '暂停' }[n], x, 590, 12, hot ? gold : white)
  }
}
function drawShredder(b) {
  const width = 3 + b.tier * 1.6
  const pulse = 1 + Math.sin(clock * 38) * 0.12
  c.save()
  c.globalCompositeOperation = 'lighter'
  c.lineCap = 'round'
  c.beginPath()
  c.moveTo(b.x, b.y)
  c.lineTo(b.end.x, b.end.y)
  for (const [size, color] of [
    [4.5, '#ff370024'],
    [2.4, '#ff520055'],
    [1.25, '#ff8c13'],
    [0.52, '#fff7c2'],
  ]) {
    c.lineWidth = width * size * pulse
    c.strokeStyle = color
    c.stroke()
  }
  c.restore()
  glow(b.x, b.y, width * 3, '#ffb443')
  glow(b.end.x, b.end.y, width * 5 * pulse, '#ff6000')
  draw('laserhit', b.end.x, b.end.y, clock * 6, 0.75, 0.75, 0.9, true)
}
let sceneEffects = []
function setupEffects(scene) {
  sceneEffects = scene
    .filter((o) => ['Pulse', 'Flicker', 'Fan'].includes(o[0]))
    .map(([type, x, y, n, alpha = 1, deg = 0, sx = 1, sy = 1, brightness = 1]) => {
      // Two SWF symbol names share bitmap IDs with other images.
      const pulse = n === 7 ? 'decal_18' : n === 16 ? 'red_glow' : 'pulse_' + pad(n + 1)
      return {
        type,
        x,
        y,
        alpha,
        sx,
        sy,
        brightness,
        angle: (deg * Math.PI) / 180,
        sprite: type === 'Pulse' ? pulse : 'flicker_' + pad(n + 1),
        ticks: roll(0, 299),
        cutoff: roll(2, 9),
        fade: 0,
      }
    })
}
function updateEffects(dt) {
  const dark = run.mission === 10 && goal(run.at) && (room.machine || 0) < 2
  for (const p of sceneEffects) {
    p.ticks += dt * 100
    if (p.type === 'Fan' || (dark && p.type === 'Pulse')) continue
    if (p.fade || room.foes.length < p.cutoff) p.fade = Math.min(1, p.fade + dt)
  }
}
function stage() {
  c.drawImage(floor, 0, 0)
  for (const p of sceneEffects) {
    const fan = p.type === 'Fan'
    if (!fan && (lowDetail || !p.fade)) continue
    const tick = Math.floor(p.ticks)
    let opacity = fan ? 1 : p.fade
    if (p.type === 'Pulse') opacity *= 0.5 + 0.5 * Math.sin((p.ticks * Math.PI) / 90)
    if (p.type === 'Flicker' && tick % 300 > 250 && ((tick % 300) - 250) % 15 > 8) opacity *= 0.5
    const image = fan ? frame('floor_fan', Math.floor(p.ticks / 3.9) % 6) : p.sprite
    c.save()
    if (p.brightness !== 1) c.filter = 'brightness(' + p.brightness + ')'
    draw(image, p.x, p.y, p.angle, p.sx, p.sy, p.alpha * opacity, !fan)
    c.restore()
  }
  for (const p of hazards) {
    draw(p.laser ? 'lazer_machine' : 'flamethrowertile', p.x, p.y, Math.atan2(-p.dx, p.dy))
    if (run.lootTime != null) continue
    if (!p.paired && p.wait < 0.35) glow(p.x, p.y, 22, '#ff5b16')
    if (p.active > 0) {
      const midX = (p.start.x + p.end.x) / 2
      const midY = (p.start.y + p.end.y) / 2
      draw(
        'laser_H',
        midX,
        midY,
        Math.atan2(-p.dx, p.dy),
        1 + Math.sin(clock * 30) * 0.25,
        distance(p.start, p.end) / art.laser_H.height,
        1,
        true,
      )
      glow(p.start.x, p.start.y, 22, '#ff6743')
      glow(p.end.x, p.end.y, 22, '#ff6743')
    }
  }
  for (const scar of room.scars || [])
    draw(scar.image, scar.x, scar.y, 0, 1, 1, clamp(scar.alpha ?? 1, 0, 1))
  for (const f of fx) {
    if (f.fragmentAge == null || !floorAt(f.x, f.y)) continue
    const index = Math.min(23, Math.floor(f.fragmentAge / (f.frameTime || 0.07)))
    draw(frame(f.sprite, index), f.x, f.y, f.rotation, 1, 1, Math.min(1, f.life * 5))
  }
  for (const p of room.props) {
    draw(world.lookup.FloorProp[p.n], p.x, p.y)
    if (destructible(p) && p.hp < 7) box(p.x - 14, p.y + 21, (28 * p.hp) / 7, 2, gold)
  }
  for (const s of room.stations) {
    if (s.type === 'Shuttle' && room.launch) {
      const scale = Math.pow(0.998, room.launch * 100)
      if (room.launch < 7) draw('shuttle', s.x, s.y, 0, scale, scale, Math.min(1, (7 - room.launch) / 2))
      continue
    }
    draw(
      {
        OpenChest: 'treasure_open',
        ShopTile: 'shop_icon',
        RespawnPoint: 'respawn',
        Shuttle: 'shuttle',
        Ship: 'ship',
      }[s.type],
      s.x,
      s.y,
    )
    if (s.type === 'ShopTile') {
      box(s.x - 17, s.y - 9, 34, 18, '#071120')
      text('商店', s.x, s.y, 14, gold)
    }
  }
  doors.forEach((d, i) => {
    const k = neighbor(i)
    if (!mapData()[k]) return
    const closed = !canLeaveRoom() || (locked(k) && !run.keys)
    draw(!closed ? 'door010' : 'door001', d.x, d.y, (i * Math.PI) / 2)
    if (!closed && !locked(k) && !run.rooms[k]?.clear) {
      const offset = 26 + 4 * Math.sin(clock * 5)
      draw('arrow', d.x - d.dx * offset, d.y - d.dy * offset, (i * Math.PI) / 2, 0.75, 0.75, 0.85)
    }
    if (locked(k)) draw('icon_key0', d.x - 34 * d.dx, d.y - 34 * d.dy)
  })
  for (const l of room.loot) {
    const image = l.gear
      ? isGun(l.gear)
        ? ['wep_L', 'wep_M', 'wep_H'][l.gear.tier]
        : 'item'
      : {
          KeyPlace: 'icon_key0',
          Cash: l.amount < 250 ? 'cash_S' : l.amount < 750 ? 'cash_M' : 'cash_H',
          Shield: 'shieldpickup_01',
          TreasureChest: 'treasure',
        }[l.type]
    if (l.bossLoot) {
      glow(l.x, l.y, 36, '#ffbc18')
      text(
        l.gear ? itemName(l.gear) : '$' + l.amount,
        clamp(l.x, 65, 735),
        Math.max(34, l.y - 24),
        12,
        gold,
        'center',
        'Title',
        94,
      )
    }
    const y = l.y + 2 * Math.sin(clock * 4)
    const rarity = l.gear ? modCount(l.gear) : 0
    if (rarity) glow(l.x, y, 33, rarity > 1 ? '#ffbd20' : '#35f9ff')
    else if (l.gear || l.type === 'KeyPlace') glow(l.x, y, 29, '#59abff')
    draw(image, l.x, y)
    if (l.gear && isGun(l.gear)) {
      box(l.x - 14, y - 6, 28, 12, '#344725')
      text(['轻型', '中型', '重型'][l.gear.tier], l.x, y, 10, white)
      if (rarity)
        text(rarity > 1 ? '稀有' : '强化', l.x, y + (l.bossLoot ? 17 : -17), 12, rarity > 1 ? gold : cyan)
    }
    if (l.type === 'TreasureChest' && !room.clear) draw('treasurelocked', l.x, l.y)
  }
  if (!room.ambush) for (const e of room.foes) drawEnemy(e)
  if (room.bossWreck) {
    const wreck = room.bossWreck
    draw('boss_fly001', wreck.x, wreck.y, wreck.heading)
    draw('boss_head', wreck.x + Math.sin(wreck.time * 70) * 3, wreck.y, wreck.heading + wreck.time * 0.35)
  }
  drawPlayer()
  for (const b of shots) {
    if (b.kind === 6) {
      drawShredder(b)
    } else if (b.kind === 3 || b.enemyLaser) {
      const phase = 1 - b.life / b.duration
      const head = Math.min(1, 3 * phase),
        tail = Math.max(0, 1.5 * phase - 0.5)
      const mid = (head + tail) / 2
      draw(
        b.image,
        b.x + (b.end.x - b.x) * mid,
        b.y + (b.end.y - b.y) * mid,
        b.t - Math.PI / 2,
        1,
        ((head - tail) * b.range) / art[b.image].height,
        1,
        true,
      )
    } else draw(b.image, b.x, b.y, b.t + ((b.bad ? 1 : -1) * Math.PI) / 2, 1, 1, 1, true)
  }
  for (const f of fx) {
    if (f.fragmentAge != null) continue
    if (f.flash) {
      draw(f.flash, f.x, f.y, f.rotation, 1, 1, 1, true)
      continue
    }
    if (f.sprite === 'gastankdestroy') {
      const fraction = clamp(f.life / f.duration, 0, 1)
      const scale = 3 * (1 - fraction)
      draw(f.sprite, f.x, f.y, 0, scale, scale, Math.min(1, 2 * fraction), true)
      continue
    }
    if (f.frames) {
      const index = clamp(Math.floor((f.duration - f.life) / 0.04), 0, f.frames - 1)
      draw(frame(f.sprite, index), f.x, f.y, 0, f.scale, f.scale, 1, true)
      continue
    }
    if (!f.sprite) {
      box(f.x, f.y, 3, 3, f.color)
      continue
    }
    const blast = f.sprite === 'rancorblast_'
    const frames = blast ? 32 : 24
    const index = clamp(Math.floor(frames - f.life * 40), 0, frames - 1)
    const scale = f.scale || 1
    draw(
      frame(f.sprite, index),
      f.x,
      f.y,
      f.rotation || 0,
      scale,
      scale,
      Math.min(1, f.life * 5),
      blast,
    )
  }
  if (run.mission === 0 && ['2,4', '2,3'].includes(run.at) && mode === 'play') {
    box(43, 244, 212, 112, '#041326dc')
    box(43, 244, 3, 112, cyan)
    const tips = padCursor
      ? ['左摇杆移动', '右摇杆瞄准并射击', 'LB 背包　 RB 地图', 'Start 暂停　B 返回']
      : touchPanel && !touchPanel.hidden
        ? ['左摇杆移动', '右摇杆瞄准并射击', 'Q 背包　 E 地图', '轻触暂停可调整设置']
        : ['WASD 或方向键移动', '鼠标瞄准，按住左键射击', 'Q 背包　 E 地图', 'Esc 暂停　 F2 调试']
    for (const [i, line] of tips.entries()) text(line, 59, 263 + i * 25, 15, i === 1 ? gold : white, 'left')
  }
  hud()
  if (run.lootTime != null) {
    box(232, 22, 336, 29, '#031322ed')
    box(232, 49, (336 * run.lootTime) / lootSeconds, 2, gold)
    if (room.loot.some((l) => l.bossLoot))
      text('结算自动拾取首领奖励，背包满时按售价折现', 400, 98, 15, gold)
    const finish = padCursor
      ? '按 A 结算'
      : touchPanel && !touchPanel.hidden
        ? '点结算提前结束'
        : '按回车结束任务'
    text('拾取战利品　' + Math.ceil(run.lootTime) + ' 秒　' + finish, 400, 36, 16, gold)
  }
  if (clock < noticeEnd) text(notice, 400, 72, 19, gold)
  else if (run.lootTime != null) return
  else if (room.clear && keyWaiting()) text('拾取钥匙后即可开门', 400, 72, 18, gold)
  else if (goal(run.at) && room.clear && !objectiveDone(run.at)) {
    const hint = shuttleWaiting(room) ? '穿梭机正在起飞' : '拾取稀有武器'
    text(hint, 400, 72, 18, gold)
  } else if (room.wave) text('增援波次　' + room.wave.count + '/10', 400, 54, 16, gold)
  else if (room.machine)
    text('反推引擎　' + Math.min(100, Math.floor((room.machine * 100) / 3)) + '%', 400, 54, 16, gold)
}
function portraitFrame(source, elapsed) {
  if (source?.buffer && audio && audio.state === 'running') {
    const buffer = source.buffer
    const position = Math.floor((audio.currentTime - source.startedAt) * buffer.sampleRate)
    if (position >= 0 && position < buffer.length) {
      const samples = buffer.getChannelData(0)
      const end = Math.min(position + Math.ceil(buffer.sampleRate * 0.035), samples.length)
      let peak = 0
      for (let i = position; i < end; i += 4) peak = Math.max(peak, Math.abs(samples[i]))
      if (peak >= 0.1) return 1 + Math.floor(Math.min(4, peak * 4.5))
    }
  }
  const blink = elapsed % 2.2
  return blink < 2 ? 0 : 8 - Math.floor(Math.abs(blink - 2.1) * 25)
}
function communication(finished = false) {
  const elapsed = clock - entered
  const lines = finished
    ? (missionReports[run.mission]?.lines ?? ['干得漂亮，任务完成。'])
    : world.briefings[run.mission]
  c.save()
  c.globalAlpha = clamp(elapsed / 0.3, 0, 1)
  draw('shop_character', 400, 120)
  const speaker = run.mission === 1 && elapsed > 5.2 ? null : voice
  draw(frame('foreman', portraitFrame(speaker, elapsed)), 151, 120)
  let count = Math.max(0, Math.floor((elapsed - 0.38) * 20))
  const x = run.mission === 9 ? 214 : 245
  for (const [i, line] of lines.entries()) {
    text(line.slice(0, Math.max(0, count)), x, 85 + i * 21, 16, cyan, 'left', 'Title', 682 - x)
    count -= line.length + 1
  }
  c.restore()
  if (!finished) blueButton('跳过', 290, 159, () => change('play'))
}
function ending() {
  storyLayers(storyData.ending, Math.floor((clock - entered) * 100))
  box(95, 181, 610, 178, '#030c19d9')
  text('全部任务完成', 400, 214, 32, gold)
  text('剩余金币', 132, 252, 21, white, 'left')
  text('摧毁机器人', 132, 281, 21, white, 'left')
  text('$' + hero.cash.toLocaleString('zh-CN'), 517, 252, 21, gold, 'left', 'Title', 160)
  text(hero.kills.toLocaleString('zh-CN'), 517, 281, 21, gold, 'left', 'Title', 160)
  if (room.bossSale) text('首领奖励折现 +$' + room.bossSale, 132, 328, 16, gold, 'left')
  blueButton('确定', 610, 328, () => change('menu'))
}
function drawMap() {
  box(0, 0, 800, 600, '#020816eb')
  const coords = Object.keys(mapData()).map((k) => k.split(',').map(Number))
  const xs = coords.map((p) => p[0]),
    ys = coords.map((p) => p[1])
  const mx = Math.min(...xs),
    my = Math.min(...ys),
    w = Math.max(...xs) - mx,
    h = Math.max(...ys) - my
  const scale = Math.min(1, 715 / ((w + 1) * 48), 430 / ((h + 1) * 36))
  text('任务 ' + (run.mission + 1) + '    /    ' + objectiveLabel(), 400, 32, 22, gold)
  for (const [a, b] of coords) {
    const k = a + ',' + b,
      x = 400 + (a - mx - w / 2) * 48 * scale,
      y = 278 + (b - my - h / 2) * 36 * scale,
      state = run.rooms[k]
    if (mapData()[neighbor(1, k)]) box(x + 17 * scale, y - 1, 14 * scale, 3, '#657784')
    if (mapData()[neighbor(2, k)]) box(x - 1, y + 12 * scale, 3, 12 * scale, '#657784')
    draw(state?.clear ? 'map_room1' : 'map_room2', x, y, 0, scale)
    const vendor = mapData()[k][2].some(([type]) => type === 'ShopTile')
    const pad = state?.clear && (vendor || state.stations.some((s) => s.type === 'RespawnPoint'))
    const target = goal(k)
    const hasKey = state
      ? state.loot.some((l) => l.type === 'KeyPlace')
      : mapData()[k][2].some(([type]) => type === 'KeyPlace')
    if (target) {
      const done = objectiveDone(k)
      draw(done ? 'map_complete' : 'map_uncomplete', x, y, 0, scale)
      text(
        done ? '✓' : '★',
        x - (locked(k) || hasKey ? 6 : 0) * scale,
        y,
        19 * scale,
        done ? '#80ff91' : gold,
        'center',
        'sans-serif',
      )
    }
    const keyX = x + (target ? 10 : 0) * scale
    if (locked(k)) draw('icon_key0', keyX, y, 0, (target ? 0.37 : 0.6) * scale)
    else if (hasKey) text('钥', keyX, y, 15 * scale, cyan)
    if (pad && !vendor) draw('map_teleporter', x, y, 0, scale)
    if (k !== run.at && (debugState || (pad && canLeaveRoom()))) {
      const hot = action(x, y, 38 * scale, 28 * scale, () => {
        if (debugState) delete run.lootTime
        sound('teleport')
        enter(k)
      })
      if (hot) box(x - 18 * scale, y - 13 * scale, 36 * scale, 26 * scale, '#ffbc4055')
    }
    if (vendor) {
      draw('shop_icon', x, y, 0, 0.61 * scale)
      box(x - 11 * scale, y - 6 * scale, 22 * scale, 12 * scale, '#071120')
      text('商店', x, y, 12 * scale, gold, 'center', 'Title', 31 * scale)
    }
    if (k === run.at) {
      if (!vendor && !target && !hasKey) draw('map_room3', x, y, 0, scale)
      c.strokeStyle = white
      c.lineWidth = 2
      c.strokeRect(x - 19 * scale, y - 14 * scale, 38 * scale, 28 * scale)
    }
  }
  draw('shop_icon', 95, 518, 0, 0.55)
  box(85, 513, 20, 10, '#071120')
  text('商店', 95, 518, 11, gold)
  text('商店 / 快速传送', 122, 518, 14, cyan, 'left')
  text('★', 325, 517, 18, gold, 'center', 'sans-serif')
  text('任务目标', 340, 518, 14, cyan, 'left')
  text('钥　钥匙', 461, 518, 14, cyan)
  draw('map_teleporter', 531, 517)
  text(debugState ? '点击任意房间传送' : '清场后可传送', 552, 518, 14, cyan, 'left')
  if (debugState) blueButton('返回调试  F2', 300, 560, openTest)
  blueButton('确定', debugState ? 500 : 400, 560, () => change('play'))
}

function slotPositions() {
  const result = []
  for (let index = 0; index < bagStart; index++) {
    const row = Math.floor(index / weaponSlots)
    result.push({ index, x: 104 + (index % weaponSlots) * 41, y: [342, 407, 449][row] })
  }
  for (let i = 0; i < pageSize; i++)
    result.push({ index: pageStart(bagPage) + i, x: 444 + (i % 7) * 42, y: 390 + Math.floor(i / 7) * 42 })
  return result
}
function gearIcon(g, x, y) {
  draw(icon(g), x, y)
  const badge = isGun(g)
    ? modCount(g) > 1
      ? 'rare'
      : modCount(g)
        ? 'uncommon'
        : null
    : 'item_level' + (grade(g) + 1)
  if (badge) draw(badge, x + 20 - art[badge].width / 2, y - 20 + art[badge].height / 2)
  if (isGun(g)) {
    if (g.xp) {
      box(x - 18, y + 17, 36, 3, '#062039')
      box(x - 18, y + 17, (36 * g.xp) / masteryLimit(g), 3, g.xp === masteryLimit(g) ? gold : cyan)
      if (g.xp === masteryLimit(g)) {
        box(x - 19, y - 19, 20, 14, '#091325')
        text('×2', x - 9, y - 12, 13, gold, 'center', 'Arial')
      }
    }
    box(x - 18, y + 7, 13, 10, '#031324')
    text(['轻', '中', '重'][g.tier], x - 12, y + 13, 10, gold)
  }
  if (minLevel(g) > hero.level) text(minLevel(g) + '级', x + 6, y + 12, 10, '#ff725c')
}
function shopSlotAt() {
  return run.stock.findIndex((_, i) =>
    inside({ x: 444 + (i % 7) * 42, y: 178 + Math.floor(i / 7) * 42, w: 40, h: 40 }),
  )
}
function inventory() {
  draw('inventory', 400, 345)
  draw('shop_character', 400, 82)
  draw(
    frame(shop ? 'alien' : 'droid', portraitFrame(shop ? merchantVoice : null, clock - entered)),
    151,
    79,
  )
  const stock = shop ? run.stock : []
  const saleIndex = shop ? shopSlotAt() : -1
  const hover = saleIndex < 0 ? slotAt() : inventorySize + saleIndex
  const focus = selected >= 0 ? selected : hover
  const g = focus >= inventorySize ? stock[focus - inventorySize] : hero.items[focus]
  const details = g ? attributes(g) : []
  const merging = fusionTarget >= 0
  const caption = shop
    ? (g ? itemName(g) : '装备商店') + '   /   $' + hero.cash
    : merging
      ? (isGun(g) ? '武器' : '配件') + '合成 · 选择金框材料'
      : '机甲整备　 /　' + profile.name
  const info = shop
    ? g
      ? details.join(' / ')
      : '拖至背包空格购买，拖至货架出售'
    : merging
      ? isGun(g)
        ? '消耗材料，保留主武器词条，继承材料经验的 25%'
        : '消耗同类同品级配件，强化主配件的原有属性'
      : '拖动装备，或选中后切换背包页并点击空格'
  text(caption, 237, 55, 18, cyan, 'left', 'Title', 445)
  text(clock < noticeEnd ? notice : info, 237, 85, 15, gold, 'left', 'Title', 445)
  function bar(x, y, w, label) {
    box(x, y, w, 19, '#10304a')
    box(x, y, 3, 19, cyan)
    text(label, x + 10, y + 10, 13, cyan, 'left')
  }
  bar(84, 134, 328, '驾驶员信息')
  box(84, 154, 328, 141, '#041020de')
  const stats = [
    ['驾驶员', profile.name],
    ['等级', hero.level],
    ['护盾上限', capacity()],
    ['基础伤害', power().toFixed(2) + '×'],
    ...accessoryStats(hero.items),
    ['累计击杀', hero.kills],
    ['金币', '$' + hero.cash],
  ]
  stats.forEach(([label, value], i) => {
    const x = 92 + (i % 2) * 164,
      y = 166 + Math.floor(i / 2) * 23
    text(label, x, y, 13, cyan, 'left')
    text(String(value), x + 146, y, 14, i >= 4 && i < 10 ? gold : white, 'right', 'Arial', 82)
  })
  bar(84, 301, 328, '武器   /   8 槽独立冷却 · 错峰发射')
  bar(84, 366, 328, '配件   /   16 槽')
  if (shop) {
    bar(424, 134, 292, '在售装备')
    stock.forEach((entry, i) => {
      const x = 444 + (i % 7) * 42,
        y = 178 + Math.floor(i / 7) * 42
      draw('weaponslot', x, y)
      if (!entry) return
      if (drag?.index !== inventorySize + i) gearIcon(entry, x, y)
      if (saleIndex === i || selected === inventorySize + i) outline(x, y)
    })
  } else {
    bar(424, 134, 292, merging ? '合成预览' : '装备详情')
    box(424, 154, 292, 182, '#041020de')
  }
  const count = hero.items.slice(bagStart).filter(Boolean).length
  text('背包 ' + count + '/' + (inventorySize - bagStart), 425, 355, 13, cyan, 'left')
  for (let page = 0; page < bagPages; page++) {
    const x = 538 + page * 39
    const hot = action(x, 355, 36, 23, () => {
      if (shop && selected >= bagStart && selected < inventorySize && bagPage !== page) selected = -1
      bagPage = page
    })
    box(x - 17, 344, 34, 22, page === bagPage ? '#ac6500' : hot ? '#256283' : '#133654')
    text(String(page + 1), x, 355, 14, page === bagPage ? white : cyan)
  }
  for (const { x, y, index } of slotPositions()) {
    draw('weaponslot', x, y)
    const entry = hero.items[index]
    if (entry && drag?.index !== index) gearIcon(entry, x, y)
    if (merging) {
      if (index >= bagStart && fusionPlan(g, entry)) outline(x, y)
      if (index === fusionSource || index === fusionTarget) {
        box(x - 19, y - 19, 38, 38, '#58edff44')
        text(index === fusionTarget ? '主' : '材', x, y, 15, white)
      }
    } else if (index === selected || inside({ x, y, w: 40, h: 40 })) outline(x, y)
  }
  if (g) {
    const stats = isGun(g)
      ? '伤害 ' +
        Number(weaponDamage(g).toFixed(2)) +
        ' × ' +
        weapons[g.type][6] +
        '    ' +
        (1 / delay(g)).toFixed(1) +
        ' 发/秒　需要等级 ' +
        minLevel(g)
      : '配件　品级 ' + (grade(g) + 1)
    const color = minLevel(g) > hero.level ? '#ff725c' : cyan
    if (shop) {
      text(stats, 570, 297, 14, color)
      const label = focus >= inventorySize ? '购买 $' + price(g, true) : '出售 $' + price(g)
      if (selected >= 0) blueButton(label, 570, 325, trade)
      else text(label, 570, 325, 16, gold)
    } else {
      text(itemName(g), 570, 173, 18, gold)
      text(stats, 570, 197, 14, color, 'center', 'Title', 278)
      for (let i = 0; i < details.length; i += 2)
        text(details.slice(i, i + 2).join('  /  '), 570, 215 + i * 8, 14, white, 'center', 'Title', 274)
      if (isGun(g)) {
        box(441, 295, 258, 5, '#1c354b')
        box(441, 295, (258 * (g.xp || 0)) / masteryLimit(g), 5, g.xp === masteryLimit(g) ? gold : cyan)
        text(
          '杀敌经验 ' +
            (g.xp || 0) +
            ' / ' +
            masteryLimit(g) +
            '    ' +
            (g.xp === masteryLimit(g) ? '已精通 ×2' : '精通伤害翻倍'),
          570,
          282,
          14,
          gold,
        )
      }
      if (!isGun(g)) text('属性 ' + stat(g) + ' / ' + upgrades[g.type - 7].high, 570, 277, 15, gold)
      text('售价 $' + price(g), 570, 319, 14, cyan)
    }
  }
  if (!shop && !g) {
    text('选择装备查看属性', 570, 218, 17, white)
    text('武器合成词条 · 配件合成强化', 570, 250, 14, gold)
  }
  if (merging) {
    const material = hero.items[fusionSource]
    const plan = fusionPlan(g, material)
    text(
      '消耗第 ' +
        (1 + Math.floor((fusionSource - bagStart) / pageSize)) +
        ' 页第 ' +
        (((fusionSource - bagStart) % pageSize) + 1) +
        ' 格 · ' +
        attributes(material).join(' / '),
      248,
      489,
      14,
      white,
      'center',
      'Title',
      325,
    )
    text(plan.xp == null ? plan.label : plan.label + '　合成后经验 ' + plan.xp, 248, 514, 15, gold)
    blueButton('确认合成', 164, 553, () => finishFusion(true))
    blueButton('取消', 332, 553, () => finishFusion(false))
  } else {
    if (!shop && selected >= 0 && g) {
      blueButton(isGun(g) ? '武器合成' : '配件合成', 247, 503, beginFusion)
      text(
        isGun(g)
          ? '同类同档 · 随机新增至 ' + fusionLimit(g) + ' 条 · 满后强化数值'
          : '同类同品级 · 属性上限 ' + upgrades[g.type - 7].high,
        247,
        532,
        13,
        white,
      )
    } else text(shop ? '点击装备后可直接交易' : '普通击杀 +1　精英 +3　首领 +10', 247, 504, 14, white)
    blueButton('整理全部背包', 305, 561, organizeBag)
    blueButton('确定', 495, 561, closeBag)
  }
  if (drag && g) draw(icon(g), cursor.x, cursor.y)
}
function outline(x, y) {
  c.strokeStyle = gold
  c.lineWidth = 2
  c.strokeRect(x - 19, y - 19, 38, 38)
}
function difficultyButton(x, y) {
  const current = difficultyIndex(profile)
  const setting = difficulties[current]
  blueButton(setting.name + ' · 承伤 ' + setting.damage + '%', x, y, () => {
    profile.difficulty = (current + 1) % difficulties.length
    save()
  })
}
function settingsButtons(button, y) {
  button(musicMuted ? '音乐已关' : '音乐已开', 310, y, toggleMusic)
  button(muted ? '音效已关' : '音效已开', 490, y, toggleSound)
  button(lowDetail ? '画质 · 低' : '画质 · 高', 310, y + 54, toggleDetail)
  button('切换全屏', 490, y + 54, fullscreen)
}
function drawPromotion({ from, age }) {
  const levels = hero.level - from
  const shield = Math.floor(10 * levels * clamp((age - 0.3) / 0.7, 0, 1))
  const damage = Math.floor(5 * levels * clamp((age - 1.1) / 0.4, 0, 1))
  c.save()
  c.translate(91, hero.y > 300 ? 119 : 381)
  c.globalAlpha = clamp((4.5 - age) / 0.35, 0, 1)
  box(35, 10, 540, 130, '#071322ef')
  draw('levelup_frame', 309, 75)
  box(137, 52, 331, 42, '#071322')
  text('等级提升', 291, 39, 30, gold)
  if (age >= 1.4) {
    const unlocked = []
    for (const [type, tiers] of requirements.entries()) {
      for (const [tier, level] of tiers.entries()) {
        if (level > from && level <= hero.level) unlocked.push(item(type, tier))
      }
    }
    if (unlocked.length) {
      const gun = unlocked[Math.floor(((age - 1.4) * unlocked.length) / 2.76) % unlocked.length]
      draw(icon(gun), 177, 75, 0, 0.72)
      text('已解锁  ' + itemName(gun), 315, 76, 18, cyan)
    } else
      text('护盾上限 ' + capacity() + '    伤害倍率 ' + Math.round(power() * 100) + '%', 291, 76, 17, cyan)
  }
  text('护盾 +' + shield, 208, 122, 16, white)
  text('伤害 +' + damage + '%', 377, 122, 16, white)
  if (!lowDetail && age < 1) {
    const pulse = (age * 5) % 1
    draw('levelup_star', 543, 75, 0, 1 + pulse, 1 + pulse, (1 - pulse) * 0.7, true)
  }
  text(String(hero.level).padStart(2, '0'), 543, 78, 33, white)
  c.restore()
}
function drawGuidance() {
  if (debugState || !room.clear || room.bossWreck || room.ambush) return
  if (profile.promotion) return drawPromotion(profile.promotion)
  if (!room.lesson) return
  const y = hero.y > 300 ? 122 : 495
  box(165, y - 22, 470, 44, '#031322ef')
  box(165, y - 22, 3, 44, gold)
  text(lessons[room.lesson.key], 400, y, 17, cyan)
}
function modal() {
  box(0, 0, 800, 600, '#020717c9')
  if (mode === 'pause') {
    blueButton('调试工具  F2', 400, 498, openTest)
    text('游戏暂停', 400, 93, 34, gold)
    difficultyButton(400, 147)
    text('点击切换难度 · 本角色立即生效', 400, 183, 14, white)
    blueButton('继续战斗', 400, 228, () => change('play'))
    settingsButtons(blueButton, 282)
    blueButton(touchLabel(), 490, 390, toggleTouch)
    controlHints(545)
    blueButton('重开本关', 310, 390, () => change('restart'))
    blueButton('主菜单', 400, 444, () => {
      save()
      change('menu')
    })
  } else if (mode === 'restart') {
    text('确定重开任务 ' + (run.mission + 1) + '？', 400, 204, 31, gold)
    text('保留等级、金币和装备', 400, 258, 18, white)
    text('重置房间、钥匙和任务目标', 400, 288, 18, cyan)
    blueButton('取消', 308, 354, () => change(hero.shield > 0 ? 'pause' : 'dead'))
    blueButton('重新开始', 492, 354, restartMission)
  } else if (mode === 'dead') {
    text('机甲已被摧毁', 400, 223, 34, gold)
    text('敌军最多可夺回两个房间', 400, 266)
    text('若丢失房间将扣除 $' + Math.min(hero.cash, hero.level * 50), 400, 294, 17, white)
    blueButton('重新部署', 400, 345, respawn)
    difficultyButton(400, 453)
    blueButton('重开本关', 400, 399, () => change('restart'))
  } else {
    if (room.bossSale) text('背包已满，首领奖励折现 +$' + room.bossSale, 400, 392, 17, gold)
    communication(true)
    text('任务完成', 400, 214, 39, gold)
    text(objectiveLabel(), 400, 275, 21)
    blueButton('继续', 400, 342, () => change('missions'))
  }
}
function render() {
  buttons = []
  box(0, 0, 800, 600, '#000')
  if (mode === 'complete' && run.mission === 12) ending()
  else if (['play', 'brief', 'bag', 'map', 'pause', 'restart', 'dead', 'complete'].includes(mode)) {
    stage()
    if (mode === 'play') drawGuidance()
    if (mode === 'brief') communication()
    if (mode === 'bag') inventory()
    if (mode === 'map') drawMap()
    if (['pause', 'restart', 'dead', 'complete'].includes(mode)) modal()
  } else if (mode === 'debug') debugPanel()
  else menu()
  if (debugState && mode !== 'debug') text('测试中 · 正式存档已隔离   F2', 400, 587, 14, gold)
  if (['menu', 'restore', 'options', 'pause', 'missions', 'debug'].includes(mode) && clock < noticeEnd)
    text(notice, 400, mode === 'pause' ? 60 : 542, 17, gold)
  if (!storageOK) text('本地存档不可用，请从主菜单导出备份', 400, 578, 14, gold)
  drawControlCursor()
  canvas.style.cursor = buttons.some(inside) ? 'pointer' : mode === 'play' ? 'crosshair' : 'default'
}
;
// Only the active profile is cloned. The normal slot stays at the pre-test checkpoint.
function openTest() {
  if (!debugState) {
    save()
    profile = JSON.parse(JSON.stringify(profile))
    hero = profile.hero
    run = profile.run
    room = run.rooms[run.at]
    shots = []
    fx = []
    debugState = {
      muted,
      musicMuted,
      lowDetail,
      gear: item(6, 2),
      rank: 0,
      message: '点击颜色、装备名或型号可切换，按 F2 返回战斗',
    }
  }
  debugState.editing = false
  debugState.level = run.mission
  change('debug')
}

function endTest() {
  restoreSettings(debugState)
  debugState = null
  profile = profiles[slot]
  hero = profile.hero
  run = profile.run
  room = run.rooms[run.at]
  shots = []
  fx = []
}

function spawnTest(type) {
  if (run.lootTime != null || sequenceActive()) {
    debugState.message = '目标已完成，请切换关卡再召唤'
    return
  }
  routeField()
  if (!reinforce(type, debugState.rank)) {
    debugState.message = '没有可用的召唤位置或已达数量上限'
    return
  }
  room.fought = true
  room.clear = false
  debugState.message = '召唤成功，房内敌人共 ' + room.foes.length + ' 个'
}

function editTestGear() {
  const g = debugState.gear
  text(itemName(g), 400, 153, 22, white)
  draw(icon(g), 400, 202)
  if (isGun(g)) {
    const options = modifierOptions(g.type)
    for (const [i, [key, label, low, high]] of options.entries()) {
      const y = 243 + i * 35
      const value = g.mods[key]
      if (high) {
        const adjust = (step) => {
          const next = (g.mods[key] || low - 1) + step
          if (next < low) delete g.mods[key]
          else g.mods[key] = Math.min(high, next)
        }
        blueButton('减少', 205, y, () => adjust(-1))
        blueButton('增加', 595, y, () => adjust(1))
        blueButton(label + (value ? ' +' + value + '%' : ' · 关'), 400, y, () => {
          if (g.mods[key]) delete g.mods[key]
          else g.mods[key] = high
        })
      } else
        blueButton(label + (value ? ' · 开' : ' · 关'), 400, y, () => {
          if (g.mods[key]) delete g.mods[key]
          else g.mods[key] = true
        })
    }
    text('点击属性切换开关，数值属性开启时默认取最大值', 400, 477, 15, gold)
  } else {
    const info = upgrades[g.type - 7]
    text(attributes(g)[0], 400, 284, 18, cyan)
    text('属性范围 ' + info.low + ' ～ ' + info.high, 400, 331, 16, white)
    for (const [i, step] of [-10, -1, 1, 10].entries()) {
      blueButton((step > 0 ? '+' : '') + step, 145 + i * 170, 389, () => {
        g.attribute = clamp(g.attribute + step, info.low, info.high)
      })
    }
  }
  blueButton('返回调试', 300, 517, () => {
    debugState.editing = false
  })
  blueButton('放入背包', 500, 517, addTestGear)
}
function addTestGear() {
  const free = hero.items.indexOf(null, bagStart)
  debugState.editing = false
  if (free < 0) {
    debugState.message = '背包已满'
    return
  }
  const g = debugState.gear
  hero.items[free] = JSON.parse(JSON.stringify(g))
  debugState.message = itemName(g) + ' 已放入背包，按 Q 装备'
}
function debugPanel() {
  const state = debugState
  box(0, 0, 800, 600, '#040e1a')
  box(50, 40, 700, 520, '#102542')
  box(50, 40, 700, 3, cyan)
  text(state.editing ? '装备属性设置' : '战斗调试 · 临时副本', 400, 81, 27, gold)
  if (state.editing) return editTestGear()
  text('退出测试、返回选关或关闭游戏后，测试进度会丢弃', 400, 118, 16, white)
  const columns = [169, 400, 631]
  for (const [index, [key, label]] of [
    ['invincible', '无敌'],
    ['lethal', '一击必杀'],
    ['freeze', '冻结敌军与敌弹'],
  ].entries()) {
    blueButton(label + (state[key] ? ' · 开' : ' · 关'), columns[index], 163, () => {
      state[key] = !state[key]
    })
  }
  blueButton('金币 +10000', 169, 214, () => {
    hero.cash += 10000
  })
  blueButton('升至 40 级并回满', 400, 214, () => {
    hero.level = Math.max(hero.level, 40)
    hero.shield = capacity()
  })
  blueButton('钥匙 +10', 631, 214, () => {
    run.keys += 10
  })
  text(
    '金币 ' +
      hero.cash +
      '      等级 ' +
      hero.level +
      '      护盾 ' +
      Math.ceil(hero.shield) +
      '      钥匙 ' +
      run.keys,
    400,
    252,
    15,
    gold,
  )
  blueButton(['绿色 · 初级', '蓝色 · 中级', '红色 · 高级', '红色 · 精英'][state.rank], 169, 292, () => {
    state.rank = (state.rank + 1) % 4
  })
  blueButton('召唤导弹甲虫', 400, 292, () => spawnTest('Spider'))
  blueButton('召唤小蜘蛛', 631, 292, () => spawnTest('Swarm'))
  const g = state.gear
  blueButton(isGun(g) ? weapons[g.type][0] : itemName(g), 169, 345, () => {
    state.gear = item((g.type + 1) % 13, g.tier)
    if (!isGun(state.gear)) state.gear.attribute = upgrades[state.gear.type - 7].high
  })
  if (isGun(g))
    blueButton(['轻型', '中型', '重型'][g.tier], 400, 345, () => {
      g.tier = (g.tier + 1) % 3
    })
  else text('属性 ' + g.attribute, 400, 345, 16)
  blueButton('放入背包', 631, 345, addTestGear)
  blueButton('上一关', 169, 398, () => {
    state.level = (state.level + 12) % 13
  })
  blueButton('进入第 ' + (state.level + 1) + ' 关', 400, 398, () => {
    prepareMission(state.level, () => {
      profile.run = null
      mission(state.level)
    })
  })
  blueButton('下一关', 631, 398, () => {
    state.level = (state.level + 1) % 13
  })
  text(state.message, 400, 430, 14, gold)
  blueButton('配置装备属性', 284, 465, () => {
    state.editing = true
  })
  blueButton('房间传送  E', 516, 465, () => change('map'))
  blueButton('直达最终首领', 400, 507, () => {
    prepareMission(12, () => {
      profile.run = null
      mission(12)
      enter(objectiveRooms()[0])
    })
  })
  blueButton('返回战斗  F2', 223, 507, () => change('play'))
  blueButton('退出测试', 577, 507, () => {
    prepareMission(profiles[slot].run.mission, () => {
      endTest()
      mission(run.mission)
    })
  })
}
;
// Touch layout is a device preference, separate from character saves.
const touchKey = 'titan.controls.touch'
let touchMode = 'auto'
try {
  const preference = localStorage.getItem(touchKey)
  if (['auto', 'on', 'off'].includes(preference)) touchMode = preference
} catch {}
const touchLabel = () => '触控 · ' + { auto: '自动', on: '显示', off: '隐藏' }[touchMode]
function toggleTouch() {
  touchMode = { auto: 'on', on: 'off', off: 'auto' }[touchMode]
  try {
    localStorage.setItem(touchKey, touchMode)
  } catch {}
  updateTouchLayout()
}
function controlHints(y) {
  text('左摇杆移动　右摇杆瞄准并开火　松开停火', 400, y, 15, white)
  text('手柄  LB 背包　RB 地图　Start 暂停　A 确认 / 拖动　B 返回', 400, y + 24, 14, cyan)
}

const movement = point(0, 0)
const aimStick = point(0, 0)
let stickAiming = false
let touchPanel, finishKey
let touchDevice = false
const sticks = []
let padCursor = false
let padIndex = null
let previousButtons = []
let padPressed = false
let padMoving = false

function resetControls() {
  for (const stick of sticks) {
    stick.id = null
    stick.knob.style.transform = ''
  }
  movement.x = movement.y = aimStick.x = aimStick.y = 0
  if (stickAiming) held = false
  stickAiming = padMoving = padPressed = false
  updateTouchLayout()
}
function updateTouchLayout() {
  if (!touchPanel) return
  const visible = touchMode === 'on' || (touchMode === 'auto' && touchDevice)
  touchPanel.hidden = !visible || !['play', 'bag', 'map'].includes(mode)
  touchPanel.classList.toggle('panel', mode !== 'play')
  document.body.classList.toggle('touching', !touchPanel.hidden && mode === 'play')
  finishKey.hidden = mode !== 'play' || run?.lootTime == null
}
function setVector(target, x, y, deadZone) {
  const length = Math.hypot(x, y)
  const scale = length <= deadZone ? 0 : Math.min(1, (length - deadZone) / (1 - deadZone)) / length
  target.x = x * scale
  target.y = y * scale
}
function setAim(x, y) {
  setVector(aimStick, x, y, 0.18)
  stickAiming = !!(aimStick.x || aimStick.y)
  held = stickAiming
}
function aimFromStick() {
  const length = Math.hypot(aimStick.x, aimStick.y)
  const dx = aimStick.x / length,
    dy = aimStick.y / length
  // Give endpoint effects a useful range when aiming at a nearby enemy.
  let range = 65 + length * 435
  let best = Infinity
  for (const e of room.foes) {
    if (e.hp <= 0 || e.arrival > 0) continue
    const x = e.x - hero.x,
      y = e.y - hero.y
    const ahead = x * dx + y * dy
    const lateral = Math.abs(x * dy - y * dx)
    if (ahead < 1 || lateral > e.r + 10) continue
    const score = lateral + ahead * 0.035
    if (score < best) {
      best = score
      range = Math.max(36, ahead)
    }
  }
  cursor.x = hero.x + dx * range
  cursor.y = hero.y + dy * range
}
function setupStick(id, move) {
  const el = document.getElementById(id)
  const stick = { id: null, knob: el.firstElementChild }
  sticks.push(stick)
  function update(e) {
    if (stick.id !== e.pointerId) return
    const rect = el.getBoundingClientRect()
    const x = e.clientX - rect.left - rect.width / 2,
      y = e.clientY - rect.top - rect.height / 2
    const radius = rect.width * 0.32
    const scale = radius / Math.max(radius, Math.hypot(x, y))
    stick.knob.style.transform = 'translate(' + x * scale + 'px,' + y * scale + 'px)'
    if (move) setVector(movement, x / radius, y / radius, 0.13)
    else setAim(x / radius, y / radius)
  }
  el.onpointerdown = (e) => {
    if (stick.id !== null || mode !== 'play') return
    e.preventDefault()
    enableAudio()
    if (padCursor) {
      resetControls()
      padCursor = false
    }
    stick.id = e.pointerId
    el.setPointerCapture(e.pointerId)
    update(e)
  }
  el.onpointermove = update
  el.onlostpointercapture =
    el.onpointerup =
    el.onpointercancel =
      (e) => {
        if (stick.id !== e.pointerId) return
        stick.id = null
        stick.knob.style.transform = ''
        if (move) movement.x = movement.y = 0
        else setAim(0, 0)
      }
}
function setupControls() {
  touchDevice = navigator.maxTouchPoints > 0 || window.matchMedia('(pointer: coarse)').matches
  touchPanel = document.getElementById('touch')
  finishKey = document.getElementById('finishKey')
  setupStick('moveStick', true)
  setupStick('aimStick', false)
  touchPanel.oncontextmenu = (e) => e.preventDefault()
  for (const key of touchPanel.querySelectorAll('button')) {
    const activate = () => {
      enableAudio()
      handleKey(key.dataset.key)
    }
    key.onpointerdown = (e) => {
      if (e.button !== 0) return
      e.preventDefault()
      activate()
    }
    key.onclick = (e) => {
      if (e.detail === 0) activate()
    }
  }
  window.addEventListener('resize', resetControls)
  updateTouchLayout()
}

function drawControlCursor() {
  if (mode === 'play' ? !stickAiming : !padCursor) return
  const x = clamp(cursor.x, 8, 792),
    y = clamp(cursor.y, 8, 592)
  c.save()
  c.beginPath()
  c.arc(x, y, 8, 0, Math.PI * 2)
  c.lineWidth = 4
  c.strokeStyle = '#061629'
  c.stroke()
  c.strokeStyle = gold
  c.lineWidth = 2
  c.stroke()
  box(x - 1.5, y - 1.5, 3, 3, white)
  c.restore()
}
function pollGamepad(dt) {
  if (document.hidden || !navigator.getGamepads) return
  let pads
  try {
    pads = navigator.getGamepads()
  } catch {
    return
  }
  let pad = pads[padIndex]
  if (!pad) {
    if (padIndex !== null) {
      padIndex = null
      previousButtons = []
      padCursor = false
      drag = null
      resetControls()
      if (mode === 'play') handleKey('Escape')
      return
    }
    pad = Array.from(pads).find(
      (p) =>
        p?.mapping === 'standard' &&
        (p.buttons.some((b) => b.pressed) || p.axes.some((axis) => Math.abs(axis) > 0.24)),
    )
    if (!pad) return
    padIndex = pad.index
  }
  const down = pad.buttons.map((b) => b.pressed)
  const pressed = (i) => down[i] && !previousButtons[i]
  const x = Number(down[15]) - Number(down[14]) || pad.axes[0] || 0
  const y = Number(down[13]) - Number(down[12]) || pad.axes[1] || 0
  const ax = pad.axes[2] || 0,
    ay = pad.axes[3] || 0
  const moving = Math.hypot(x, y) > 0.2
  const aiming = Math.hypot(ax, ay) > 0.18
  const click = pressed(0),
    back = pressed(1),
    start = pressed(9),
    bag = pressed(4),
    map = pressed(5)
  previousButtons = down
  if (sticks.some((s) => s.id !== null)) return
  if (canvasPointer !== null) return
  if (click || back || start || bag || map || moving || aiming) padCursor = true
  if (!padCursor) return
  if (click || start) enableAudio()
  if (mode !== 'play') {
    cursor.x = clamp(cursor.x, 1, 799)
    cursor.y = clamp(cursor.y, 1, 599)
  }
  if (mode === 'play') {
    if (start || back) return handleKey('Escape')
    if (bag || map) return handleKey(bag ? 'KeyQ' : 'KeyE')
    if (click && run.lootTime != null) return handleKey('Enter')
    if (moving || padMoving) setVector(movement, x, y, 0.2)
    padMoving = moving
    if (aiming || stickAiming) setAim(ax, ay)
    return
  }
  if (mode === 'intro' || mode === 'brief') {
    if (start || click || back) handleKey('Enter')
    return
  }
  if (mode === 'name' && (start || (click && !buttons.some(inside)))) {
    if (!field.value.trim()) field.value = '驾驶员' + (slot + 1)
    return submitName()
  }
  if (back || (start && mode === 'pause')) {
    if (mode === 'name') return change('menu')
    return handleKey('Escape')
  }
  if ((bag || map) && ['bag', 'map'].includes(mode)) return handleKey(bag ? 'KeyQ' : 'KeyE')
  if (start && ['menu', 'complete', 'dead'].includes(mode)) return handleKey('Enter')
  if (moving) {
    const speed = dt * (down[6] ? 115 : 480)
    cursor.x = clamp(cursor.x + x * speed, 1, 799)
    cursor.y = clamp(cursor.y + y * speed, 1, 599)
  }
  if (click) {
    if (mode === 'name' && !field.value.trim()) field.value = '驾驶员' + (slot + 1)
    padPressed = true
    pressCanvas()
  } else if (padPressed && !down[0]) {
    padPressed = false
    releaseCanvas()
  }
}
;
// The desktop file supplies data URLs. Pages and WAF use content-addressed files.
const sourceURL = (path) => files[path] || path
const loadedPages = new Map()
const pitName = (i) => 'pit_' + pad(media.pits[i])
let preparing = false

// Scripts stay on the game origin. Only hash-named media can use the mirror.
let cdnActive = false
async function loadMirror(path, load) {
  const blob = await verifiedMedia(media.cdn + path, 3500)
  const url = URL.createObjectURL(blob)
  try {
    return await load(url)
  } finally {
    URL.revokeObjectURL(url)
  }
}

async function loadAsset(path, load) {
  if (cdnActive) {
    try {
      return await loadMirror(path, load)
    } catch (error) {
      cdnActive = false
      console.warn('CDN 资源不可用，改从本站加载', path, error)
      return load(sourceURL(path))
    }
  }
  try {
    return await load(sourceURL(path))
  } catch (error) {
    if (!media.route || !(await media.route).auto) throw error
    return loadMirror(path, load)
  }
}

function loadImagePage(url, path, entries) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const timer = setTimeout(() => {
      img.onload = img.onerror = null
      reject(new Error('资源加载超时 ' + path))
    }, 30000)
    img.onerror = () => {
      clearTimeout(timer)
      reject(new Error('无法载入 ' + path))
    }
    img.onload = () => {
      clearTimeout(timer)
      if (typeof entries === 'string') art[entries] = img
      else
        for (const [name, [x, y, width, height]] of Object.entries(entries)) {
          art[name] = art[name.toLowerCase()] = { sheet: img, x, y, width, height }
        }
      // Background tabs may defer decode indefinitely. Drawing must never wait on it.
      if (media.scenePages) img.decode?.().catch(() => {})
      resolve()
    }
    img.src = url
  })
}

function loadPage([path, entries]) {
  if (loadedPages.has(path)) return loadedPages.get(path)
  const task = loadAsset(path, url => loadImagePage(url, path, entries)).catch((error) => {
    loadedPages.delete(path)
    throw error
  })
  loadedPages.set(path, task)
  return task
}

async function loadGroups(names, update) {
  const pages = names.flatMap((name) => media.groups[name])
  let completed = 0
  update(0, pages.length)
  await Promise.all(
    pages.map(async (page) => {
      await loadPage(page)
      update(++completed, pages.length)
    }),
  )
}

const sceneRequests = new Map()
function loadScenePage(path) {
  if (!sceneRequests.has(path)) {
    const request = loadAsset(path, async url => {
      const response = await fetch(url, { signal: AbortSignal.timeout?.(30000) })
      if (!response.ok) throw new Error('无法加载房间数据')
      return response.json()
    })
      .then((scenes) => Object.assign(world.scenes, scenes))
      .catch((error) => {
        sceneRequests.delete(path)
        throw error
      })
    sceneRequests.set(path, request)
  }
  return sceneRequests.get(path)
}

function missionGroups(i) {
  const groups = ['combat', pitName(i), ...media.extras[i]]
  if (i === 12) groups.push('end_1')
  return groups
}

function missionTasks(i) {
  return [
    ...(media.scenePages?.[i] || []).map(loadScenePage),
    ...missionGroups(i).flatMap((name) => media.groups[name].map(loadPage)),
  ]
}

function warmMission(candidate) {
  if (!media.scenePages || preparing || window.navigator?.connection?.saveData) return
  const i = candidate?.run?.mission ?? Math.min(candidate?.unlocked || 0, media.pits.length - 1)
  // Failed requests are evicted by the loaders. Selecting the mission retries them.
  Promise.all(missionTasks(i)).catch(() => {})
}

async function prepareMission(i, start) {
  if (preparing) return
  const attempt = {}
  preparing = attempt
  const status = document.getElementById('missionLoad')
  status.hidden = false
  const groups = missionGroups(i)
  try {
    const tasks = missionTasks(i)
    let completed = 0
    status.textContent = '准备任务 ' + (i + 1)
    await Promise.all(
      tasks.map(async (task) => {
        await task
        if (preparing !== attempt) return
        status.textContent =
          '准备任务 ' + (i + 1) + '　' + Math.floor((++completed * 100) / tasks.length) + '%'
      }),
    )
  } catch (error) {
    console.warn(error)
    notify('任务资源加载失败，请重新选择任务')
    return
  } finally {
    status.hidden = true
    preparing = false
  }
  art.beserker = art.charge_shield001
  // Flash exports identical bitmaps under a single symbol ID.
  art.smoke_d016 = art.smoke_c016
  for (let i = 0; i < 24; i++) art[frame('p_purple', i)] ??= art[frame('spark', i)]
  start()
  // A room change is synchronous. Only release backgrounds after a successful transition.
  for (const name of Object.keys(media.groups)) {
    if (!name.startsWith('pit_') && name !== 'end_1') continue
    if (groups.includes(name)) continue
    for (const [path] of media.groups[name]) loadedPages.delete(path)
    delete art[name]
  }
}

const pendingAudio = new Map()
const failedAudio = new Map()
function loadSample(name) {
  const path = media.audio[name]
  if (!audio || !path || failedAudio.get(path) > performance.now()) return
  if (pendingAudio.has(path)) return pendingAudio.get(path)
  const task = loadAsset(path, async url => {
    const response = await fetch(url)
    if (!response.ok) throw new Error('音频加载失败 ' + name)
    return audio.decodeAudioData(await response.arrayBuffer())
  })
    .then((buffer) => {
      for (const [key, file] of Object.entries(media.audio)) {
        if (file === path) samples[key] = buffer
      }
      return buffer
    })
    .catch((error) => {
      failedAudio.set(path, performance.now() + 15000)
      console.warn(error)
    })
    .finally(() => pendingAudio.delete(path))
  pendingAudio.set(path, task)
  return task
}
;
const field = document.querySelector('input')
let audio = null,
  track = null,
  trackName = '',
  lastTime = 0
const samples = {}
async function enableAudio() {
  if (muted && musicMuted) return
  if (audio) {
    if (audio.state === 'suspended') audio.resume()
    return
  }
  if (!window.AudioContext) return
  audio = new AudioContext()
  music()
  syncVoice()
}
function sound(name, volume = 0.25, loop = false, musicTrack = false) {
  if (!audio || (musicTrack ? musicMuted : muted)) return
  if (!samples[name]) {
    const requested = clock
    const scene = room
    let cancelled = false
    let source
    loadSample(name)?.then((buffer) => {
      if (buffer && !cancelled && room === scene && clock - requested < 0.5 && !document.hidden)
        source = sound(name, volume, loop, musicTrack)
    })
    return {
      // Portrait animation can start as soon as this deferred sound is playing.
      get buffer() {
        return source?.buffer
      },
      get startedAt() {
        return source?.startedAt
      },
      stop() {
        cancelled = true
        source?.stop()
      },
    }
  }
  const node = audio.createBufferSource(),
    gain = audio.createGain()
  node.buffer = samples[name]
  node.loop = loop
  gain.gain.value = volume
  node.connect(gain)
  gain.connect(audio.destination)
  node.startedAt = audio.currentTime
  node.start()
  return node
}
function impactSound(group, volume) {
  if (!muted && audio) sound(group + '_' + roll(1, 3), volume)
}
let merchantVoice
function merchantSpeak(index) {
  merchantVoice?.stop()
  merchantVoice = index ? sound('alienTalk_' + index, 0.38) : null
}
const ambientNodes = new Map()
const propSounds = new Set([6, 10, 14, 15, 19, 23])
function syncAmbience() {
  if (!audio) return
  const wanted = new Map()
  if (!muted && !document.hidden) {
    if (mode === 'play') {
      wanted.set('droneBig_1', 0.065)
      for (const p of room.props) {
        if (p.hp > 0 && propSounds.has(p.n + 1)) wanted.set('prop' + (p.n + 1), 0.075)
      }
      if (room.clear && room.xpToShow > 0) wanted.set('experienceTick', 0.12)
      if (
        room.foes.some(
          (e) =>
            e.boss &&
            e.hp > 0 &&
            e.drilling &&
            !e.destination &&
            e.extension > 0 &&
            e.drillAge >= (samples.drillStart?.duration || 0),
        )
      )
        wanted.set('drillLoop', 0.13)
    }
    if (mode === 'intro') {
      const elapsed = clock - entered
      const lines = captions[Math.floor(elapsed / 7)]
      const tick = (elapsed % 7) * 100
      if (lines && tick >= 40 && tick < 38 + lines.join(' ').length * 1.25) wanted.set('textPrint', 0.14)
    }
  }
  for (const [name, node] of ambientNodes) {
    if (wanted.has(name)) continue
    node.stop()
    ambientNodes.delete(name)
  }
  for (const [name, volume] of wanted) {
    if (!samples[name]) loadSample(name)
    else if (!ambientNodes.has(name)) ambientNodes.set(name, sound(name, volume, true))
  }
}
function music() {
  syncAmbience()
  const next =
    musicMuted || mode === 'pause' || mode === 'debug' || document.hidden
      ? ''
      : mode === 'intro'
        ? 'introTrack'
        : ['play', 'brief', 'bag', 'map'].includes(mode)
          ? 'cavern'
          : 'menuTrack'
  if (next === trackName) return
  track?.stop()
  track = null
  trackName = ''
  if (next && !samples[next]) loadSample(next)
  if (next && samples[next]) {
    track = sound(next, 0.11, true, true)
    trackName = next
  }
}
const missionReports = {
  1: { clip: 3, lines: ['干得漂亮，通信已恢复。'] },
  4: { clip: 6, lines: ['干得好，所有幸存者都已乘穿梭机安全撤离。'] },
  6: { clip: 8, lines: ['干得好。', '停机坪已经安全了。'] },
  9: { clip: 11, lines: ['我们收到了一条求救信号。', '幸存者正在维修层坚守。'] },
}
let voice, voiceKey
function syncVoice() {
  let name = ''
  if (!muted && !document.hidden && clock - entered >= 0.4) {
    if (mode === 'brief') name = 'Quest_' + (run.mission + 1)
    if (mode === 'complete') {
      const report = missionReports[run.mission]
      name = report ? 'missionCompleteDescriptive_' + report.clip : 'missionComplete'
    }
  }
  if (name === voiceKey) return
  voice?.stop()
  voice = null
  voiceKey = ''
  if (name && !samples[name]) loadSample(name)
  if (name && samples[name]) {
    voice = sound(name, 0.65)
    voiceKey = name
  }
}
function toggleMusic() {
  musicMuted = !musicMuted
  enableAudio()
  music()
  save()
}
function toggleDetail() {
  lowDetail = !lowDetail
  save()
}
function toggleSound() {
  muted = !muted
  if (muted) merchantSpeak(0)
  enableAudio()
  music()
  syncVoice()
  save()
}
function fullscreen() {
  if (document.fullscreenElement) document.exitFullscreen()
  else if (document.documentElement.requestFullscreen)
    document.documentElement.requestFullscreen().catch(() => notify('浏览器未开启全屏'))
  else notify('当前浏览器不支持全屏')
}
function exportSave() {
  const data = JSON.stringify(saveData(), null, 2)
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }))
  link.download = '机械杀手一代-' + new Date().toISOString().slice(0, 10) + '.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}

let pendingSave = null
async function readBackup(file) {
  pendingSave = null
  try {
    const data = JSON.parse(await file.text())
    if (mode !== 'menu') return
    if (Array.isArray(data?.profiles)) migrateInventory(data.profiles)
    if (!validBackup(data)) throw new Error()
    if (!data.profiles.some(Boolean)) return notify('备份没有角色，请选择其他存档')
    pendingSave = data
    noticeEnd = 0
    change('restore')
  } catch {
    if (mode === 'menu') notify('存档格式无效，请选择本游戏导出的 JSON 文件')
  }
}
function importSave() {
  const picker = document.createElement('input')
  picker.type = 'file'
  picker.accept = '.json,application/json'
  picker.onchange = () => {
    if (picker.files.length) readBackup(picker.files[0])
  }
  picker.click()
}
function confirmRestore() {
  if (mode !== 'restore' || !pendingSave) return
  const { profiles: slots, muted: soundOff, musicMuted: musicOff, lowDetail: low } = pendingSave
  const data = { profiles: slots, muted: soundOff, musicMuted: musicOff, lowDetail: low }
  try {
    localStorage.setItem(saveId, JSON.stringify(data))
  } catch {
    notify('存储空间不足或不可写，恢复失败')
    return
  }
  storageOK = true
  profiles = data.profiles
  restoreSettings(data)
  profile = hero = run = room = null
  pendingSave = null
  slot = 0
  noticeEnd = 0
  change('profiles')
}

function submitName() {
  const name = field.value.trim()
  if (name) createProfile(name)
  else field.focus()
}
let bagPage = 0,
  fusionTarget = -1,
  fusionSource = -1
function organizeBag() {
  if (fusionTarget >= 0 || drag) return
  sortBag(hero.items)
  selected = -1
  bagPage = 0
  save()
  notify('已整理全部 5 页背包')
}
function beginFusion() {
  const source = hero.items.findIndex((g, i) => i >= bagStart && fusionPlan(hero.items[selected], g))
  if (source < 0) {
    const g = hero.items[selected]
    if (!g) return
    if (isGun(g))
      return notify(
        !fusionOptions(g).choices.length ? '词条已满，暂无可强化数值' : '背包中需要同类同档的材料武器',
      )
    return notify(stat(g) >= upgrades[g.type - 7].high ? '配件属性已满' : '背包中需要同类同品级配件')
  }
  fusionTarget = selected
  fusionSource = source
  bagPage = Math.floor((source - bagStart) / pageSize)
  noticeEnd = 0
}
function finishFusion(confirm) {
  const result = confirm && fuse(hero.items, fusionTarget, fusionSource)
  if (result) {
    sound('levelUp')
    save()
    notify('合成成功 · ' + result)
  }
  selected = fusionTarget
  if (selected >= bagStart) bagPage = Math.floor((selected - bagStart) / pageSize)
  fusionSource = fusionTarget = -1
}
function openBag(atShop) {
  if (atShop) stockShop()
  shop = atShop
  change('bag')
  sound('invPickup')
  if (atShop) merchantSpeak(1)
}
function closeBag() {
  hero.shield = Math.min(hero.shield, capacity())
  save()
  change('play')
}
function slotAt() {
  return slotPositions().find(({ x, y }) => inside({ x, y, w: 40, h: 40 }))?.index ?? -1
}
function swap(a, b) {
  const list = hero.items
  if (!fits(list[a], b) || !fits(list[b], a)) {
    notify('插槽类型不匹配')
    return
  }
  if (
    a < weaponSlots &&
    b >= bagStart &&
    !list[b] &&
    list.slice(0, weaponSlots).filter(Boolean).length === 1
  ) {
    notify('请至少保留一把武器')
    return
  }
  if (
    (b < weaponSlots && list[a] && minLevel(list[a]) > hero.level) ||
    (a < weaponSlots && list[b] && minLevel(list[b]) > hero.level)
  ) {
    notify('等级不足')
    return
  }
  ;[list[a], list[b]] = [list[b], list[a]]
  selected = -1
  hero.shield = Math.min(hero.shield, capacity())
  sound('invPlace')
  save()
}
function purchaseSlot() {
  const start = pageStart(bagPage)
  const free = hero.items.indexOf(null, start)
  return free >= 0 && free < start + pageSize ? free : hero.items.indexOf(null, bagStart)
}
function trade(target = purchaseSlot()) {
  if (selected >= inventorySize) {
    const g = run.stock[selected - inventorySize],
      free = target
    if (!g) return
    if (free < 0) {
      notify('背包已满')
      return
    }
    if (free < bagStart || free >= hero.items.length || hero.items[free]) {
      notify('请拖到背包空格')
      return
    }
    if (hero.cash < price(g, true)) {
      merchantSpeak(4)
      notify('金币不足')
      return
    }
    merchantSpeak(2)
    notify('已购买' + itemName(g) + '　−$' + price(g, true))
    hero.cash -= price(g, true)
    hero.items[free] = g
    bagPage = Math.floor((free - bagStart) / pageSize)
    run.stock[selected - inventorySize] = null
  } else {
    if (selected < 0 || !hero.items[selected]) return
    if (selected < weaponSlots && hero.items.slice(0, weaponSlots).filter(Boolean).length === 1) {
      notify('请至少保留一把武器')
      return
    }
    merchantSpeak(3)
    notify('已出售' + itemName(hero.items[selected]) + '　+$' + price(hero.items[selected]))
    hero.cash += price(hero.items[selected])
    hero.items[selected] = null
  }
  selected = -1
  sound('pickup')
  save()
}
let canvasPointer = null
function pointer(e) {
  if (padCursor) {
    padCursor = false
    if (padPressed) drag = null
    resetControls()
  }
  const rect = canvas.getBoundingClientRect()
  cursor.x = ((e.clientX - rect.left) * 800) / rect.width
  cursor.y = ((e.clientY - rect.top) * 600) / rect.height
}
canvas.onpointermove = (e) => {
  if (sticks.some((s) => s.id !== null)) return
  if (e.pointerType === 'touch' && e.pointerId !== canvasPointer) return
  pointer(e)
}
canvas.onpointerdown = (e) => {
  if (e.button !== 0 || mode === 'loading' || canvasPointer !== null || sticks.some((s) => s.id !== null))
    return
  canvasPointer = e.pointerId
  if (e.pointerId != null) canvas.setPointerCapture(e.pointerId)
  pointer(e)
  enableAudio()
  pressCanvas()
}
function pressCanvas() {
  if (preparing) return
  const b = buttons.find(inside)
  if (b) {
    buttons = []
    sound('slide', 0.08)
    b.fn()
    return
  }
  if (mode === 'intro') {
    change('menu')
    return
  }
  if (mode === 'bag') {
    const sale = shop ? shopSlotAt() : -1
    if (sale >= 0 && run.stock[sale]) {
      selected = inventorySize + sale
      drag = { index: selected }
      return
    }
    const i = slotAt()
    if (fusionTarget >= 0) {
      if (i >= bagStart && fusionPlan(hero.items[fusionTarget], hero.items[i])) fusionSource = i
      else notify('请选择背包中带金框的材料')
      return
    }
    if (i < 0) {
      selected = -1
      return
    }
    if (
      selected >= 0 &&
      selected < inventorySize &&
      selected !== i &&
      hero.items[selected] &&
      !hero.items[i]
    ) {
      swap(selected, i)
      return
    }
    selected = hero.items[i] ? i : -1
    if (selected >= 0) {
      drag = { index: i }
    }
  } else if (mode === 'play') held = true
}
window.onpointerup = (e) => {
  if (e.pointerId != null && e.pointerId !== canvasPointer) return
  canvasPointer = null
  if (drag) pointer(e)
  releaseCanvas()
}
function releaseCanvas() {
  if (!stickAiming) held = false
  if (drag) {
    const target = slotAt()
    if (shop && drag.index >= inventorySize) {
      if (target >= 0) trade(target)
    } else if (shop && shopSlotAt() >= 0) trade()
    else if (target >= 0 && target !== drag.index) swap(drag.index, target)
    drag = null
  }
}
window.onpointercancel = (e) => {
  if (e.pointerId != null && e.pointerId !== canvasPointer) return
  canvasPointer = null
  drag = null
  held = false
}
window.onkeydown = (e) => {
  if (mode === 'loading') return
  enableAudio()
  if (mode === 'name') {
    if (e.key === 'Enter' && !e.isComposing) submitName()
    if (e.key === 'Escape') change('menu')
    return
  }
  if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault()
  if (e.repeat) return
  if (e.code === 'F2') e.preventDefault()
  handleKey(e.code)
}
function handleKey(key) {
  if (preparing) return
  if (mode === 'debug') {
    if (key === 'Escape' && debugState.editing) {
      debugState.editing = false
      return
    }
    if (key === 'KeyE') return change('map')
    if (key === 'Escape' || key === 'F2') change('play')
    return
  }
  if (debugState && mode === 'map' && key === 'F2') return openTest()
  if (key === 'F2' && ['play', 'pause', 'brief'].includes(mode)) {
    return openTest()
  }
  if (mode === 'intro') return change('menu')
  if (mode === 'brief') return change('play')
  if (mode === 'restart') {
    if (key === 'Escape') change(hero.shield > 0 ? 'pause' : 'dead')
    return
  }
  if (mode === 'play' && key === 'Enter' && run.lootTime != null) return finishMission()
  if (mode === 'complete' && key === 'Enter') return change(run.mission === 12 ? 'menu' : 'missions')
  if (mode === 'bag' && key === 'Escape' && fusionTarget >= 0) return finishFusion(false)
  if (mode === 'bag' && key === 'KeyE') {
    closeBag()
    return change('map')
  }
  if (mode === 'map' && key === 'KeyQ') return openBag(false)
  if (mode === 'bag' && ['KeyQ', 'Escape'].includes(key)) return closeBag()
  if (mode === 'map' && ['KeyE', 'Escape'].includes(key)) return change('play')
  if (mode === 'pause' && ['Escape', 'KeyP'].includes(key)) return change('play')
  if (mode === 'dead' && key === 'Enter') return respawn()
  if (mode === 'menu' && key === 'Enter') {
    slot = 0
    return change(profiles.some(Boolean) ? 'profiles' : 'name')
  }
  if (mode !== 'play') {
    if (key === 'Escape' && mode !== 'dead') change('menu')
    return
  }
  if (key === 'KeyQ') return openBag(false)
  if (key === 'KeyE') return change('map')
  if (key === 'Escape' || key === 'KeyP') {
    save()
    return change('pause')
  }
  keys.add(key)
}
window.onkeyup = (e) => keys.delete(e.code)
window.onblur = () => {
  canvasPointer = null
  resetControls()
  held = false
  drag = null
  keys.clear()
  if (mode === 'play') {
    save()
    change('pause')
  }
}
window.onpagehide = () => {
  if (profile) save()
}
document.onvisibilitychange = () => {
  syncVoice()
  music()
  if (document.hidden) {
    window.onblur()
    if (profile) save()
  }
}
function loop(now) {
  const dt = Math.min(0.075, (now - lastTime) / 1000)
  lastTime = now
  clock += dt
  if (!preparing) pollGamepad(dt)
  let rest = dt
  while (mode === 'play' && rest > 0) {
    const step = Math.min(rest, 1 / 120)
    simulate(step)
    rest -= step
  }
  if (mode === 'brief' || mode === 'complete') syncVoice()
  if (audio && !track && !musicMuted) music()
  else syncAmbience()
  if (finishKey) finishKey.hidden = mode !== 'play' || run?.lootTime == null
  render()
  requestAnimationFrame(loop)
}
async function boot() {
  setupControls()
  const route = media.route ? await media.route : null
  cdnActive = Boolean(route?.cdn)
  const fonts = [
    ['Pixel', '617'],
    ['Title', '633'],
    ['Slant', '900'],
  ]
  for (const [name, id] of fonts) {
    if (id === '617' && route?.face) {
      document.fonts.add(route.face)
      continue
    }
    loadAsset(media.fonts[id], url => new FontFace(name, 'url(' + url + ')').load())
      .then(face => document.fonts.add(face))
      .catch(() => console.warn('Font fallback', name))
  }
  await loadGroups(['opening'], (done, count) => startup.update('载入画面', done, count))
  change('intro')
  // Paint the opening scene before removing the loader, even if animation frames are deferred.
  clock = entered + 0.5
  render()
  startup.finish()
  if (media.scenePages) {
    setTimeout(() => {
      if (mode === 'intro' || mode === 'menu') warmMission(profiles.find(Boolean))
    }, 150)
  }
  lastTime = performance.now()
  requestAnimationFrame(loop)
}
boot().catch(startup.fail)

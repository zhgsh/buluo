import type {
  BuildingDefinition,
  BuildingLevelStats,
  BuildingType,
  CampaignStage,
  PlacedBuilding,
  SpellDefinition,
  SpellType,
  TroopDefinition,
  TroopType,
  VillageState,
  TroopBattleStage,
} from './types';

export const GRID_SIZE = 28; // 28x28 playable village grid

export const BUILDING_CATALOG: Record<BuildingType, BuildingDefinition> = {
  town_hall: {
    type: 'town_hall',
    name: '大本营',
    category: 'resource',
    size: 4,
    description: '部落的核心建筑，升级大本营可解锁更多建筑、兵种和更高等级上限。可无上限持续升级！',
    maxCountByTH: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1, 8: 1, 9: 1, 10: 1, 11: 1, 12: 1, 13: 1, 14: 1, 15: 1 },
    levels: [
      { level: 1, hp: 450, cost: 0, costType: 'gold', buildTimeSec: 0, thRequired: 1, storageCapacity: 1000 },
      { level: 2, hp: 800, cost: 1000, costType: 'gold', buildTimeSec: 6, thRequired: 1, storageCapacity: 1500 },
      { level: 3, hp: 1200, cost: 2500, costType: 'gold', buildTimeSec: 10, thRequired: 2, storageCapacity: 2500 },
      { level: 4, hp: 1650, cost: 6000, costType: 'gold', buildTimeSec: 14, thRequired: 3, storageCapacity: 4000 },
      { level: 5, hp: 2200, cost: 12000, costType: 'gold', buildTimeSec: 18, thRequired: 4, storageCapacity: 6000 },
      { level: 6, hp: 2800, cost: 24000, costType: 'gold', buildTimeSec: 22, thRequired: 5, storageCapacity: 10000 },
      { level: 7, hp: 3500, cost: 48000, costType: 'gold', buildTimeSec: 26, thRequired: 6, storageCapacity: 16000 },
      { level: 8, hp: 4300, cost: 95000, costType: 'gold', buildTimeSec: 30, thRequired: 7, storageCapacity: 25000 },
      { level: 9, hp: 5200, cost: 180000, costType: 'gold', buildTimeSec: 35, thRequired: 8, storageCapacity: 40000 },
      { level: 10, hp: 6200, cost: 350000, costType: 'gold', buildTimeSec: 40, thRequired: 9, storageCapacity: 65000 },
      { level: 11, hp: 7300, cost: 650000, costType: 'gold', buildTimeSec: 46, thRequired: 10, storageCapacity: 100000 },
      { level: 12, hp: 8500, cost: 1200000, costType: 'gold', buildTimeSec: 52, thRequired: 11, storageCapacity: 150000 },
      { level: 13, hp: 9800, cost: 2200000, costType: 'gold', buildTimeSec: 60, thRequired: 12, storageCapacity: 220000 },
      { level: 14, hp: 11200, cost: 4000000, costType: 'gold', buildTimeSec: 70, thRequired: 13, storageCapacity: 320000 },
      { level: 15, hp: 13000, cost: 7500000, costType: 'gold', buildTimeSec: 80, thRequired: 14, storageCapacity: 450000 },
    ],
  },
  gold_mine: {
    type: 'gold_mine',
    name: '金矿',
    category: 'resource',
    size: 3,
    description: '源源不断地开采金币，点击资源气泡即可收取。',
    maxCountByTH: { 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6, 7: 6, 8: 6, 9: 6, 10: 7, 11: 7, 12: 7, 13: 7, 14: 7, 15: 7 },
    levels: [
      { level: 1, hp: 400, cost: 150, costType: 'elixir', buildTimeSec: 3, thRequired: 1, productionPerHour: 3600, storageCapacity: 600 },
      { level: 2, hp: 440, cost: 300, costType: 'elixir', buildTimeSec: 5, thRequired: 1, productionPerHour: 5400, storageCapacity: 1000 },
      { level: 3, hp: 480, cost: 700, costType: 'elixir', buildTimeSec: 7, thRequired: 2, productionPerHour: 7800, storageCapacity: 1600 },
      { level: 4, hp: 520, cost: 1400, costType: 'elixir', buildTimeSec: 9, thRequired: 3, productionPerHour: 10800, storageCapacity: 2500 },
      { level: 5, hp: 580, cost: 2800, costType: 'elixir', buildTimeSec: 12, thRequired: 4, productionPerHour: 14400, storageCapacity: 3800 },
      { level: 6, hp: 650, cost: 5600, costType: 'elixir', buildTimeSec: 15, thRequired: 5, productionPerHour: 18500, storageCapacity: 5500 },
      { level: 7, hp: 730, cost: 11000, costType: 'elixir', buildTimeSec: 18, thRequired: 6, productionPerHour: 23500, storageCapacity: 8000 },
      { level: 8, hp: 820, cost: 22000, costType: 'elixir', buildTimeSec: 22, thRequired: 7, productionPerHour: 29500, storageCapacity: 12000 },
      { level: 9, hp: 920, cost: 42000, costType: 'elixir', buildTimeSec: 26, thRequired: 8, productionPerHour: 36500, storageCapacity: 18000 },
      { level: 10, hp: 1030, cost: 80000, costType: 'elixir', buildTimeSec: 30, thRequired: 9, productionPerHour: 45000, storageCapacity: 26000 },
      { level: 11, hp: 1150, cost: 150000, costType: 'elixir', buildTimeSec: 34, thRequired: 10, productionPerHour: 55000, storageCapacity: 36000 },
      { level: 12, hp: 1280, cost: 280000, costType: 'elixir', buildTimeSec: 38, thRequired: 11, productionPerHour: 66000, storageCapacity: 50000 },
      { level: 13, hp: 1420, cost: 500000, costType: 'elixir', buildTimeSec: 42, thRequired: 12, productionPerHour: 78000, storageCapacity: 70000 },
      { level: 14, hp: 1580, cost: 900000, costType: 'elixir', buildTimeSec: 46, thRequired: 13, productionPerHour: 91000, storageCapacity: 95000 },
      { level: 15, hp: 1750, cost: 1600000, costType: 'elixir', buildTimeSec: 50, thRequired: 14, productionPerHour: 105000, storageCapacity: 130000 },
    ],
  },
  elixir_collector: {
    type: 'elixir_collector',
    name: '圣水收集器',
    category: 'resource',
    size: 3,
    description: '从大地深处抽取紫色圣水，用于训练军队与升级矿场。',
    maxCountByTH: { 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6, 7: 6, 8: 6, 9: 6, 10: 7, 11: 7, 12: 7, 13: 7, 14: 7, 15: 7 },
    levels: [
      { level: 1, hp: 400, cost: 150, costType: 'gold', buildTimeSec: 3, thRequired: 1, productionPerHour: 3600, storageCapacity: 600 },
      { level: 2, hp: 440, cost: 300, costType: 'gold', buildTimeSec: 5, thRequired: 1, productionPerHour: 5400, storageCapacity: 1000 },
      { level: 3, hp: 480, cost: 700, costType: 'gold', buildTimeSec: 7, thRequired: 2, productionPerHour: 7800, storageCapacity: 1600 },
      { level: 4, hp: 520, cost: 1400, costType: 'gold', buildTimeSec: 9, thRequired: 3, productionPerHour: 10800, storageCapacity: 2500 },
      { level: 5, hp: 580, cost: 2800, costType: 'gold', buildTimeSec: 12, thRequired: 4, productionPerHour: 14400, storageCapacity: 3800 },
      { level: 6, hp: 650, cost: 5600, costType: 'gold', buildTimeSec: 15, thRequired: 5, productionPerHour: 18500, storageCapacity: 5500 },
      { level: 7, hp: 730, cost: 11000, costType: 'gold', buildTimeSec: 18, thRequired: 6, productionPerHour: 23500, storageCapacity: 8000 },
      { level: 8, hp: 820, cost: 22000, costType: 'gold', buildTimeSec: 22, thRequired: 7, productionPerHour: 29500, storageCapacity: 12000 },
      { level: 9, hp: 920, cost: 42000, costType: 'gold', buildTimeSec: 26, thRequired: 8, productionPerHour: 36500, storageCapacity: 18000 },
      { level: 10, hp: 1030, cost: 80000, costType: 'gold', buildTimeSec: 30, thRequired: 9, productionPerHour: 45000, storageCapacity: 26000 },
      { level: 11, hp: 1150, cost: 150000, costType: 'gold', buildTimeSec: 34, thRequired: 10, productionPerHour: 55000, storageCapacity: 36000 },
      { level: 12, hp: 1280, cost: 280000, costType: 'gold', buildTimeSec: 38, thRequired: 11, productionPerHour: 66000, storageCapacity: 50000 },
      { level: 13, hp: 1420, cost: 500000, costType: 'gold', buildTimeSec: 42, thRequired: 12, productionPerHour: 78000, storageCapacity: 70000 },
      { level: 14, hp: 1580, cost: 900000, costType: 'gold', buildTimeSec: 46, thRequired: 13, productionPerHour: 91000, storageCapacity: 95000 },
      { level: 15, hp: 1750, cost: 1600000, costType: 'gold', buildTimeSec: 50, thRequired: 14, productionPerHour: 105000, storageCapacity: 130000 },
    ],
  },
  gold_storage: {
    type: 'gold_storage',
    name: '储金罐',
    category: 'resource',
    size: 3,
    description: '安全存放你掠夺和开采的金币，提升金币库容上限。',
    maxCountByTH: { 1: 1, 2: 1, 3: 2, 4: 2, 5: 3, 6: 3, 7: 3, 8: 4, 9: 4, 10: 4, 11: 4, 12: 4, 13: 4, 14: 4, 15: 4 },
    levels: [
      { level: 1, hp: 450, cost: 300, costType: 'elixir', buildTimeSec: 4, thRequired: 1, storageCapacity: 2500 },
      { level: 2, hp: 600, cost: 750, costType: 'elixir', buildTimeSec: 6, thRequired: 2, storageCapacity: 5000 },
      { level: 3, hp: 800, cost: 1500, costType: 'elixir', buildTimeSec: 8, thRequired: 2, storageCapacity: 10000 },
      { level: 4, hp: 1050, cost: 3000, costType: 'elixir', buildTimeSec: 10, thRequired: 3, storageCapacity: 18000 },
      { level: 5, hp: 1300, cost: 6000, costType: 'elixir', buildTimeSec: 13, thRequired: 4, storageCapacity: 30000 },
      { level: 6, hp: 1600, cost: 12000, costType: 'elixir', buildTimeSec: 16, thRequired: 5, storageCapacity: 50000 },
      { level: 7, hp: 1950, cost: 24000, costType: 'elixir', buildTimeSec: 20, thRequired: 6, storageCapacity: 85000 },
      { level: 8, hp: 2350, cost: 48000, costType: 'elixir', buildTimeSec: 24, thRequired: 7, storageCapacity: 140000 },
      { level: 9, hp: 2800, cost: 90000, costType: 'elixir', buildTimeSec: 28, thRequired: 8, storageCapacity: 220000 },
      { level: 10, hp: 3300, cost: 175000, costType: 'elixir', buildTimeSec: 32, thRequired: 9, storageCapacity: 350000 },
      { level: 11, hp: 3900, cost: 325000, costType: 'elixir', buildTimeSec: 36, thRequired: 10, storageCapacity: 550000 },
      { level: 12, hp: 4600, cost: 600000, costType: 'elixir', buildTimeSec: 40, thRequired: 11, storageCapacity: 850000 },
      { level: 13, hp: 5400, cost: 1100000, costType: 'elixir', buildTimeSec: 45, thRequired: 12, storageCapacity: 1300000 },
      { level: 14, hp: 6300, cost: 2000000, costType: 'elixir', buildTimeSec: 50, thRequired: 13, storageCapacity: 2000000 },
      { level: 15, hp: 7300, cost: 3800000, costType: 'elixir', buildTimeSec: 55, thRequired: 14, storageCapacity: 3000000 },
    ],
  },
  elixir_storage: {
    type: 'elixir_storage',
    name: '圣水瓶',
    category: 'resource',
    size: 3,
    description: '存放珍贵的紫色圣水，升级后可储存更多圣水。',
    maxCountByTH: { 1: 1, 2: 1, 3: 2, 4: 2, 5: 3, 6: 3, 7: 3, 8: 4, 9: 4, 10: 4, 11: 4, 12: 4, 13: 4, 14: 4, 15: 4 },
    levels: [
      { level: 1, hp: 450, cost: 300, costType: 'gold', buildTimeSec: 4, thRequired: 1, storageCapacity: 2500 },
      { level: 2, hp: 600, cost: 750, costType: 'gold', buildTimeSec: 6, thRequired: 2, storageCapacity: 5000 },
      { level: 3, hp: 800, cost: 1500, costType: 'gold', buildTimeSec: 8, thRequired: 2, storageCapacity: 10000 },
      { level: 4, hp: 1050, cost: 3000, costType: 'gold', buildTimeSec: 10, thRequired: 3, storageCapacity: 18000 },
      { level: 5, hp: 1300, cost: 6000, costType: 'gold', buildTimeSec: 13, thRequired: 4, storageCapacity: 30000 },
      { level: 6, hp: 1600, cost: 12000, costType: 'gold', buildTimeSec: 16, thRequired: 5, storageCapacity: 50000 },
      { level: 7, hp: 1950, cost: 24000, costType: 'gold', buildTimeSec: 20, thRequired: 6, storageCapacity: 85000 },
      { level: 8, hp: 2350, cost: 48000, costType: 'gold', buildTimeSec: 24, thRequired: 7, storageCapacity: 140000 },
      { level: 9, hp: 2800, cost: 90000, costType: 'gold', buildTimeSec: 28, thRequired: 8, storageCapacity: 220000 },
      { level: 10, hp: 3300, cost: 175000, costType: 'gold', buildTimeSec: 32, thRequired: 9, storageCapacity: 350000 },
      { level: 11, hp: 3900, cost: 325000, costType: 'gold', buildTimeSec: 36, thRequired: 10, storageCapacity: 550000 },
      { level: 12, hp: 4600, cost: 600000, costType: 'gold', buildTimeSec: 40, thRequired: 11, storageCapacity: 850000 },
      { level: 13, hp: 5400, cost: 1100000, costType: 'gold', buildTimeSec: 45, thRequired: 12, storageCapacity: 1300000 },
      { level: 14, hp: 6300, cost: 2000000, costType: 'gold', buildTimeSec: 50, thRequired: 13, storageCapacity: 2000000 },
      { level: 15, hp: 7300, cost: 3800000, costType: 'gold', buildTimeSec: 55, thRequired: 14, storageCapacity: 3000000 },
    ],
  },
  builders_hut: {
    type: 'builders_hut',
    name: '建筑工人小屋',
    category: 'resource',
    size: 2,
    description: '每位建筑工人可同时建造或升级一座建筑，提高村庄发展效率。',
    maxCountByTH: { 1: 2, 2: 3, 3: 3, 4: 4, 5: 5, 6: 5, 7: 5, 8: 5, 9: 5, 10: 5, 11: 5, 12: 5, 13: 5, 14: 5, 15: 5 },
    levels: [
      { level: 1, hp: 250, cost: 150, costType: 'gems', buildTimeSec: 0, thRequired: 1 },
    ],
  },
  army_camp: {
    type: 'army_camp',
    name: '军营',
    category: 'army',
    size: 4,
    description: '驻扎训练完成的部队，升级军营可大幅扩充出征人口上限。',
    maxCountByTH: { 1: 1, 2: 1, 3: 2, 4: 2, 5: 3, 6: 3, 7: 4, 8: 4, 9: 4, 10: 4, 11: 4, 12: 4, 13: 4, 14: 4, 15: 4 },
    levels: [
      { level: 1, hp: 250, cost: 250, costType: 'elixir', buildTimeSec: 4, thRequired: 1, troopCapacity: 20 },
      { level: 2, hp: 300, cost: 750, costType: 'elixir', buildTimeSec: 6, thRequired: 2, troopCapacity: 30 },
      { level: 3, hp: 360, cost: 1500, costType: 'elixir', buildTimeSec: 8, thRequired: 3, troopCapacity: 40 },
      { level: 4, hp: 420, cost: 3500, costType: 'elixir', buildTimeSec: 11, thRequired: 4, troopCapacity: 50 },
      { level: 5, hp: 500, cost: 7000, costType: 'elixir', buildTimeSec: 14, thRequired: 5, troopCapacity: 60 },
      { level: 6, hp: 580, cost: 14000, costType: 'elixir', buildTimeSec: 18, thRequired: 6, troopCapacity: 65 },
      { level: 7, hp: 670, cost: 28000, costType: 'elixir', buildTimeSec: 22, thRequired: 7, troopCapacity: 70 },
      { level: 8, hp: 770, cost: 55000, costType: 'elixir', buildTimeSec: 26, thRequired: 8, troopCapacity: 75 },
      { level: 9, hp: 880, cost: 110000, costType: 'elixir', buildTimeSec: 30, thRequired: 9, troopCapacity: 80 },
      { level: 10, hp: 1000, cost: 220000, costType: 'elixir', buildTimeSec: 35, thRequired: 10, troopCapacity: 85 },
      { level: 11, hp: 1130, cost: 420000, costType: 'elixir', buildTimeSec: 40, thRequired: 11, troopCapacity: 90 },
      { level: 12, hp: 1270, cost: 800000, costType: 'elixir', buildTimeSec: 45, thRequired: 12, troopCapacity: 95 },
    ],
  },
  barracks: {
    type: 'barracks',
    name: '兵营',
    category: 'army',
    size: 3,
    description: '训练野蛮人、弓箭手、巨人与气球兵，升级解锁更高阶兵种。',
    maxCountByTH: { 1: 1, 2: 1, 3: 2, 4: 2, 5: 3, 6: 3, 7: 4, 8: 4, 9: 4, 10: 4, 11: 4, 12: 4, 13: 4, 14: 4, 15: 4 },
    levels: [
      { level: 1, hp: 250, cost: 200, costType: 'elixir', buildTimeSec: 4, thRequired: 1 },
      { level: 2, hp: 310, cost: 600, costType: 'elixir', buildTimeSec: 6, thRequired: 1 },
      { level: 3, hp: 370, cost: 1200, costType: 'elixir', buildTimeSec: 8, thRequired: 2 },
      { level: 4, hp: 430, cost: 2500, costType: 'elixir', buildTimeSec: 10, thRequired: 3 },
      { level: 5, hp: 500, cost: 5000, costType: 'elixir', buildTimeSec: 13, thRequired: 4 },
      { level: 6, hp: 580, cost: 10000, costType: 'elixir', buildTimeSec: 16, thRequired: 5 },
      { level: 7, hp: 670, cost: 20000, costType: 'elixir', buildTimeSec: 20, thRequired: 6 },
      { level: 8, hp: 770, cost: 40000, costType: 'elixir', buildTimeSec: 24, thRequired: 7 },
      { level: 9, hp: 880, cost: 80000, costType: 'elixir', buildTimeSec: 28, thRequired: 8 },
      { level: 10, hp: 1000, cost: 160000, costType: 'elixir', buildTimeSec: 32, thRequired: 9 },
      { level: 11, hp: 1130, cost: 300000, costType: 'elixir', buildTimeSec: 36, thRequired: 10 },
      { level: 12, hp: 1270, cost: 600000, costType: 'elixir', buildTimeSec: 40, thRequired: 11 },
    ],
  },
  spell_factory: {
    type: 'spell_factory',
    name: '法术工厂',
    category: 'army',
    size: 3,
    description: '炼制疗伤与狂暴法术药水，扭转战局的关键所在。',
    maxCountByTH: { 1: 0, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1, 8: 1, 9: 1, 10: 1, 11: 1, 12: 1, 13: 1, 14: 1, 15: 1 },
    levels: [
      { level: 1, hp: 250, cost: 1000, costType: 'elixir', buildTimeSec: 6, thRequired: 2, spellCapacity: 2 },
      { level: 2, hp: 320, cost: 2200, costType: 'elixir', buildTimeSec: 9, thRequired: 3, spellCapacity: 3 },
      { level: 3, hp: 400, cost: 4500, costType: 'elixir', buildTimeSec: 12, thRequired: 4, spellCapacity: 4 },
      { level: 4, hp: 500, cost: 9500, costType: 'elixir', buildTimeSec: 16, thRequired: 5, spellCapacity: 5 },
      { level: 5, hp: 610, cost: 19000, costType: 'elixir', buildTimeSec: 20, thRequired: 6, spellCapacity: 6 },
      { level: 6, hp: 730, cost: 38000, costType: 'elixir', buildTimeSec: 24, thRequired: 7, spellCapacity: 7 },
    ],
  },
  clan_castle: {
    type: 'clan_castle',
    name: '部落城堡',
    category: 'army',
    size: 3,
    description: '加入部落联盟并向盟友请求增援部队，战斗中可作为强力援军部署出战。',
    maxCountByTH: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1, 8: 1, 9: 1, 10: 1, 11: 1, 12: 1, 13: 1, 14: 1, 15: 1 },
    levels: [
      { level: 1, hp: 900, cost: 500, costType: 'gold', buildTimeSec: 4, thRequired: 1, clanCapacity: 10 },
      { level: 2, hp: 1300, cost: 1500, costType: 'gold', buildTimeSec: 7, thRequired: 2, clanCapacity: 15 },
      { level: 3, hp: 1800, cost: 3500, costType: 'gold', buildTimeSec: 10, thRequired: 3, clanCapacity: 20 },
      { level: 4, hp: 2300, cost: 7000, costType: 'gold', buildTimeSec: 13, thRequired: 4, clanCapacity: 25 },
      { level: 5, hp: 2900, cost: 12000, costType: 'gold', buildTimeSec: 16, thRequired: 5, clanCapacity: 30 },
      { level: 6, hp: 3500, cost: 25000, costType: 'gold', buildTimeSec: 20, thRequired: 6, clanCapacity: 35 },
      { level: 7, hp: 4200, cost: 50000, costType: 'gold', buildTimeSec: 24, thRequired: 7, clanCapacity: 40 },
      { level: 8, hp: 5000, cost: 100000, costType: 'gold', buildTimeSec: 28, thRequired: 8, clanCapacity: 45 },
      { level: 9, hp: 5900, cost: 200000, costType: 'gold', buildTimeSec: 32, thRequired: 9, clanCapacity: 50 },
      { level: 10, hp: 6900, cost: 380000, costType: 'gold', buildTimeSec: 36, thRequired: 10, clanCapacity: 55 },
      { level: 11, hp: 8000, cost: 700000, costType: 'gold', buildTimeSec: 40, thRequired: 11, clanCapacity: 60 },
      { level: 12, hp: 9200, cost: 1300000, costType: 'gold', buildTimeSec: 45, thRequired: 12, clanCapacity: 65 },
    ],
  },
  cannon: {
    type: 'cannon',
    name: '加农炮',
    category: 'defense',
    size: 3,
    description: '强力的单体地面防御炮台，射速稳定，专克地面进攻部队。',
    maxCountByTH: { 1: 1, 2: 2, 3: 2, 4: 3, 5: 3, 6: 4, 7: 4, 8: 5, 9: 5, 10: 6, 11: 6, 12: 6, 13: 7, 14: 7, 15: 7 },
    levels: [
      { level: 1, hp: 420, cost: 250, costType: 'gold', buildTimeSec: 4, thRequired: 1, dps: 12, damagePerShot: 10, attackSpeed: 0.85, range: 8.5, targetGround: true, targetAir: false },
      { level: 2, hp: 490, cost: 600, costType: 'gold', buildTimeSec: 6, thRequired: 1, dps: 16, damagePerShot: 14, attackSpeed: 0.85, range: 8.5, targetGround: true, targetAir: false },
      { level: 3, hp: 560, cost: 1200, costType: 'gold', buildTimeSec: 8, thRequired: 2, dps: 21, damagePerShot: 18, attackSpeed: 0.85, range: 8.5, targetGround: true, targetAir: false },
      { level: 4, hp: 640, cost: 2400, costType: 'gold', buildTimeSec: 10, thRequired: 3, dps: 27, damagePerShot: 23, attackSpeed: 0.85, range: 8.5, targetGround: true, targetAir: false },
      { level: 5, hp: 740, cost: 4800, costType: 'gold', buildTimeSec: 13, thRequired: 4, dps: 34, damagePerShot: 29, attackSpeed: 0.85, range: 8.5, targetGround: true, targetAir: false },
      { level: 6, hp: 850, cost: 9500, costType: 'gold', buildTimeSec: 16, thRequired: 5, dps: 42, damagePerShot: 36, attackSpeed: 0.85, range: 8.5, targetGround: true, targetAir: false },
      { level: 7, hp: 980, cost: 19000, costType: 'gold', buildTimeSec: 20, thRequired: 6, dps: 51, damagePerShot: 43, attackSpeed: 0.85, range: 8.5, targetGround: true, targetAir: false },
      { level: 8, hp: 1120, cost: 38000, costType: 'gold', buildTimeSec: 24, thRequired: 7, dps: 62, damagePerShot: 53, attackSpeed: 0.85, range: 8.5, targetGround: true, targetAir: false },
      { level: 9, hp: 1280, cost: 72000, costType: 'gold', buildTimeSec: 28, thRequired: 8, dps: 74, damagePerShot: 63, attackSpeed: 0.85, range: 8.5, targetGround: true, targetAir: false },
      { level: 10, hp: 1450, cost: 135000, costType: 'gold', buildTimeSec: 32, thRequired: 9, dps: 88, damagePerShot: 75, attackSpeed: 0.85, range: 8.5, targetGround: true, targetAir: false },
      { level: 11, hp: 1640, cost: 250000, costType: 'gold', buildTimeSec: 36, thRequired: 10, dps: 104, damagePerShot: 88, attackSpeed: 0.85, range: 8.5, targetGround: true, targetAir: false },
      { level: 12, hp: 1850, cost: 460000, costType: 'gold', buildTimeSec: 40, thRequired: 11, dps: 122, damagePerShot: 104, attackSpeed: 0.85, range: 8.5, targetGround: true, targetAir: false },
      { level: 13, hp: 2080, cost: 850000, costType: 'gold', buildTimeSec: 45, thRequired: 12, dps: 142, damagePerShot: 121, attackSpeed: 0.85, range: 8.5, targetGround: true, targetAir: false },
      { level: 14, hp: 2330, cost: 1550000, costType: 'gold', buildTimeSec: 50, thRequired: 13, dps: 165, damagePerShot: 140, attackSpeed: 0.85, range: 8.5, targetGround: true, targetAir: false },
      { level: 15, hp: 2600, cost: 2800000, costType: 'gold', buildTimeSec: 55, thRequired: 14, dps: 190, damagePerShot: 162, attackSpeed: 0.85, range: 8.5, targetGround: true, targetAir: false },
    ],
  },
  archer_tower: {
    type: 'archer_tower',
    name: '箭塔',
    category: 'defense',
    size: 3,
    description: '哨塔上的弓箭手视野极广，可同时精准打击地面与空中目标。',
    maxCountByTH: { 1: 0, 2: 1, 3: 2, 4: 2, 5: 3, 6: 4, 7: 4, 8: 5, 9: 5, 10: 6, 11: 6, 12: 6, 13: 7, 14: 7, 15: 7 },
    levels: [
      { level: 1, hp: 380, cost: 500, costType: 'gold', buildTimeSec: 5, thRequired: 2, dps: 14, damagePerShot: 7, attackSpeed: 0.5, range: 10, targetGround: true, targetAir: true },
      { level: 2, hp: 440, cost: 1000, costType: 'gold', buildTimeSec: 7, thRequired: 2, dps: 18, damagePerShot: 9, attackSpeed: 0.5, range: 10, targetGround: true, targetAir: true },
      { level: 3, hp: 510, cost: 2000, costType: 'gold', buildTimeSec: 9, thRequired: 3, dps: 23, damagePerShot: 11.5, attackSpeed: 0.5, range: 10, targetGround: true, targetAir: true },
      { level: 4, hp: 580, cost: 4000, costType: 'gold', buildTimeSec: 11, thRequired: 4, dps: 29, damagePerShot: 14.5, attackSpeed: 0.5, range: 10, targetGround: true, targetAir: true },
      { level: 5, hp: 660, cost: 7000, costType: 'gold', buildTimeSec: 14, thRequired: 5, dps: 36, damagePerShot: 18, attackSpeed: 0.5, range: 10, targetGround: true, targetAir: true },
      { level: 6, hp: 750, cost: 13000, costType: 'gold', buildTimeSec: 17, thRequired: 5, dps: 44, damagePerShot: 22, attackSpeed: 0.5, range: 10, targetGround: true, targetAir: true },
      { level: 7, hp: 850, cost: 25000, costType: 'gold', buildTimeSec: 21, thRequired: 6, dps: 53, damagePerShot: 26.5, attackSpeed: 0.5, range: 10, targetGround: true, targetAir: true },
      { level: 8, hp: 960, cost: 48000, costType: 'gold', buildTimeSec: 25, thRequired: 7, dps: 63, damagePerShot: 31.5, attackSpeed: 0.5, range: 10, targetGround: true, targetAir: true },
      { level: 9, hp: 1080, cost: 90000, costType: 'gold', buildTimeSec: 29, thRequired: 8, dps: 75, damagePerShot: 37.5, attackSpeed: 0.5, range: 10, targetGround: true, targetAir: true },
      { level: 10, hp: 1220, cost: 165000, costType: 'gold', buildTimeSec: 33, thRequired: 9, dps: 88, damagePerShot: 44, attackSpeed: 0.5, range: 10, targetGround: true, targetAir: true },
      { level: 11, hp: 1380, cost: 300000, costType: 'gold', buildTimeSec: 37, thRequired: 10, dps: 103, damagePerShot: 51.5, attackSpeed: 0.5, range: 10, targetGround: true, targetAir: true },
      { level: 12, hp: 1550, cost: 550000, costType: 'gold', buildTimeSec: 42, thRequired: 11, dps: 120, damagePerShot: 60, attackSpeed: 0.5, range: 10, targetGround: true, targetAir: true },
      { level: 13, hp: 1740, cost: 980000, costType: 'gold', buildTimeSec: 47, thRequired: 12, dps: 139, damagePerShot: 69.5, attackSpeed: 0.5, range: 10, targetGround: true, targetAir: true },
      { level: 14, hp: 1950, cost: 1750000, costType: 'gold', buildTimeSec: 52, thRequired: 13, dps: 160, damagePerShot: 80, attackSpeed: 0.5, range: 10, targetGround: true, targetAir: true },
      { level: 15, hp: 2180, cost: 3100000, costType: 'gold', buildTimeSec: 57, thRequired: 14, dps: 184, damagePerShot: 92, attackSpeed: 0.5, range: 10, targetGround: true, targetAir: true },
    ],
  },
  mortar: {
    type: 'mortar',
    name: '迫击炮',
    category: 'defense',
    size: 3,
    description: '发射高抛爆裂炮弹造成大范围溅射伤害，能瞬间瓦解人海战术（近身存在盲区）。',
    maxCountByTH: { 1: 0, 2: 0, 3: 1, 4: 1, 5: 2, 6: 2, 7: 3, 8: 3, 9: 3, 10: 4, 11: 4, 12: 4, 13: 4, 14: 4, 15: 4 },
    levels: [
      { level: 1, hp: 400, cost: 1600, costType: 'gold', buildTimeSec: 7, thRequired: 3, dps: 14, damagePerShot: 56, attackSpeed: 4.0, range: 11.5, minRange: 3.5, splashRadius: 2.0, targetGround: true, targetAir: false },
      { level: 2, hp: 460, cost: 3000, costType: 'gold', buildTimeSec: 10, thRequired: 3, dps: 18, damagePerShot: 72, attackSpeed: 4.0, range: 11.5, minRange: 3.5, splashRadius: 2.0, targetGround: true, targetAir: false },
      { level: 3, hp: 530, cost: 5500, costType: 'gold', buildTimeSec: 13, thRequired: 4, dps: 23, damagePerShot: 92, attackSpeed: 4.0, range: 11.5, minRange: 3.5, splashRadius: 2.1, targetGround: true, targetAir: false },
      { level: 4, hp: 610, cost: 9000, costType: 'gold', buildTimeSec: 15, thRequired: 5, dps: 28, damagePerShot: 112, attackSpeed: 4.0, range: 11.5, minRange: 3.5, splashRadius: 2.2, targetGround: true, targetAir: false },
      { level: 5, hp: 700, cost: 16000, costType: 'gold', buildTimeSec: 18, thRequired: 6, dps: 34, damagePerShot: 136, attackSpeed: 4.0, range: 11.5, minRange: 3.5, splashRadius: 2.2, targetGround: true, targetAir: false },
      { level: 6, hp: 800, cost: 30000, costType: 'gold', buildTimeSec: 22, thRequired: 7, dps: 41, damagePerShot: 164, attackSpeed: 4.0, range: 11.5, minRange: 3.5, splashRadius: 2.3, targetGround: true, targetAir: false },
      { level: 7, hp: 920, cost: 58000, costType: 'gold', buildTimeSec: 26, thRequired: 8, dps: 49, damagePerShot: 196, attackSpeed: 4.0, range: 11.5, minRange: 3.5, splashRadius: 2.3, targetGround: true, targetAir: false },
      { level: 8, hp: 1050, cost: 110000, costType: 'gold', buildTimeSec: 30, thRequired: 9, dps: 58, damagePerShot: 232, attackSpeed: 4.0, range: 11.5, minRange: 3.5, splashRadius: 2.4, targetGround: true, targetAir: false },
      { level: 9, hp: 1200, cost: 200000, costType: 'gold', buildTimeSec: 35, thRequired: 10, dps: 68, damagePerShot: 272, attackSpeed: 4.0, range: 11.5, minRange: 3.5, splashRadius: 2.4, targetGround: true, targetAir: false },
      { level: 10, hp: 1370, cost: 380000, costType: 'gold', buildTimeSec: 40, thRequired: 11, dps: 80, damagePerShot: 320, attackSpeed: 4.0, range: 11.5, minRange: 3.5, splashRadius: 2.5, targetGround: true, targetAir: false },
      { level: 11, hp: 1560, cost: 700000, costType: 'gold', buildTimeSec: 45, thRequired: 12, dps: 94, damagePerShot: 376, attackSpeed: 4.0, range: 11.5, minRange: 3.5, splashRadius: 2.5, targetGround: true, targetAir: false },
      { level: 12, hp: 1770, cost: 1300000, costType: 'gold', buildTimeSec: 50, thRequired: 13, dps: 110, damagePerShot: 440, attackSpeed: 4.0, range: 11.5, minRange: 3.5, splashRadius: 2.6, targetGround: true, targetAir: false },
    ],
  },
  air_defense: {
    type: 'air_defense',
    name: '防空火箭',
    category: 'defense',
    size: 3,
    description: '对空中单位极具毁灭性的防空炮台，气球兵的头号克星。',
    maxCountByTH: { 1: 0, 2: 0, 3: 1, 4: 1, 5: 2, 6: 2, 7: 3, 8: 3, 9: 3, 10: 4, 11: 4, 12: 4, 13: 4, 14: 4, 15: 4 },
    levels: [
      { level: 1, hp: 650, cost: 1800, costType: 'gold', buildTimeSec: 7, thRequired: 3, dps: 45, damagePerShot: 45, attackSpeed: 1.0, range: 10.5, targetGround: false, targetAir: true },
      { level: 2, hp: 740, cost: 3600, costType: 'gold', buildTimeSec: 10, thRequired: 4, dps: 62, damagePerShot: 62, attackSpeed: 1.0, range: 10.5, targetGround: false, targetAir: true },
      { level: 3, hp: 850, cost: 6800, costType: 'gold', buildTimeSec: 13, thRequired: 5, dps: 82, damagePerShot: 82, attackSpeed: 1.0, range: 10.5, targetGround: false, targetAir: true },
      { level: 4, hp: 970, cost: 13000, costType: 'gold', buildTimeSec: 17, thRequired: 6, dps: 105, damagePerShot: 105, attackSpeed: 1.0, range: 10.5, targetGround: false, targetAir: true },
      { level: 5, hp: 1110, cost: 25000, costType: 'gold', buildTimeSec: 21, thRequired: 7, dps: 132, damagePerShot: 132, attackSpeed: 1.0, range: 10.5, targetGround: false, targetAir: true },
      { level: 6, hp: 1260, cost: 48000, costType: 'gold', buildTimeSec: 25, thRequired: 8, dps: 165, damagePerShot: 165, attackSpeed: 1.0, range: 10.5, targetGround: false, targetAir: true },
      { level: 7, hp: 1430, cost: 90000, costType: 'gold', buildTimeSec: 30, thRequired: 9, dps: 202, damagePerShot: 202, attackSpeed: 1.0, range: 10.5, targetGround: false, targetAir: true },
      { level: 8, hp: 1620, cost: 170000, costType: 'gold', buildTimeSec: 35, thRequired: 10, dps: 245, damagePerShot: 245, attackSpeed: 1.0, range: 10.5, targetGround: false, targetAir: true },
      { level: 9, hp: 1830, cost: 320000, costType: 'gold', buildTimeSec: 40, thRequired: 11, dps: 295, damagePerShot: 295, attackSpeed: 1.0, range: 10.5, targetGround: false, targetAir: true },
      { level: 10, hp: 2060, cost: 600000, costType: 'gold', buildTimeSec: 45, thRequired: 12, dps: 352, damagePerShot: 352, attackSpeed: 1.0, range: 10.5, targetGround: false, targetAir: true },
      { level: 11, hp: 2320, cost: 1100000, costType: 'gold', buildTimeSec: 50, thRequired: 13, dps: 418, damagePerShot: 418, attackSpeed: 1.0, range: 10.5, targetGround: false, targetAir: true },
      { level: 12, hp: 2600, cost: 2000000, costType: 'gold', buildTimeSec: 55, thRequired: 14, dps: 492, damagePerShot: 492, attackSpeed: 1.0, range: 10.5, targetGround: false, targetAir: true },
    ],
  },
  wizard_tower: {
    type: 'wizard_tower',
    name: '法师塔',
    category: 'defense',
    size: 3,
    description: '塔顶大法师释放奥术火球，对地面与空中部队同时造成范围伤害。',
    maxCountByTH: { 1: 0, 2: 0, 3: 0, 4: 1, 5: 2, 6: 2, 7: 3, 8: 3, 9: 3, 10: 4, 11: 4, 12: 4, 13: 4, 14: 4, 15: 4 },
    levels: [
      { level: 1, hp: 600, cost: 3200, costType: 'gold', buildTimeSec: 9, thRequired: 4, dps: 22, damagePerShot: 28, attackSpeed: 1.3, range: 7.5, splashRadius: 1.4, targetGround: true, targetAir: true },
      { level: 2, hp: 680, cost: 6000, costType: 'gold', buildTimeSec: 12, thRequired: 4, dps: 28, damagePerShot: 36, attackSpeed: 1.3, range: 7.5, splashRadius: 1.4, targetGround: true, targetAir: true },
      { level: 3, hp: 770, cost: 9800, costType: 'gold', buildTimeSec: 15, thRequired: 5, dps: 35, damagePerShot: 45, attackSpeed: 1.3, range: 7.5, splashRadius: 1.5, targetGround: true, targetAir: true },
      { level: 4, hp: 870, cost: 18000, costType: 'gold', buildTimeSec: 19, thRequired: 6, dps: 43, damagePerShot: 56, attackSpeed: 1.3, range: 7.5, splashRadius: 1.5, targetGround: true, targetAir: true },
      { level: 5, hp: 980, cost: 34000, costType: 'gold', buildTimeSec: 23, thRequired: 7, dps: 52, damagePerShot: 68, attackSpeed: 1.3, range: 7.5, splashRadius: 1.6, targetGround: true, targetAir: true },
      { level: 6, hp: 1100, cost: 65000, costType: 'gold', buildTimeSec: 27, thRequired: 8, dps: 63, damagePerShot: 82, attackSpeed: 1.3, range: 7.5, splashRadius: 1.6, targetGround: true, targetAir: true },
      { level: 7, hp: 1240, cost: 120000, costType: 'gold', buildTimeSec: 32, thRequired: 9, dps: 76, damagePerShot: 99, attackSpeed: 1.3, range: 7.5, splashRadius: 1.7, targetGround: true, targetAir: true },
      { level: 8, hp: 1390, cost: 230000, costType: 'gold', buildTimeSec: 37, thRequired: 10, dps: 91, damagePerShot: 118, attackSpeed: 1.3, range: 7.5, splashRadius: 1.7, targetGround: true, targetAir: true },
      { level: 9, hp: 1560, cost: 430000, costType: 'gold', buildTimeSec: 42, thRequired: 11, dps: 108, damagePerShot: 140, attackSpeed: 1.3, range: 7.5, splashRadius: 1.8, targetGround: true, targetAir: true },
      { level: 10, hp: 1740, cost: 800000, costType: 'gold', buildTimeSec: 47, thRequired: 12, dps: 128, damagePerShot: 166, attackSpeed: 1.3, range: 7.5, splashRadius: 1.8, targetGround: true, targetAir: true },
      { level: 11, hp: 1940, cost: 1500000, costType: 'gold', buildTimeSec: 52, thRequired: 13, dps: 150, damagePerShot: 195, attackSpeed: 1.3, range: 7.5, splashRadius: 1.9, targetGround: true, targetAir: true },
      { level: 12, hp: 2160, cost: 2700000, costType: 'gold', buildTimeSec: 57, thRequired: 14, dps: 175, damagePerShot: 228, attackSpeed: 1.3, range: 7.5, splashRadius: 1.9, targetGround: true, targetAir: true },
    ],
  },
  wall: {
    type: 'wall',
    name: '城墙',
    category: 'defense',
    size: 1,
    description: '坚固的防御壁垒，阻挡敌方地面部队前进，为防御塔争取输出时间。',
    maxCountByTH: { 1: 12, 2: 25, 3: 50, 4: 75, 5: 100, 6: 125, 7: 150, 8: 175, 9: 200, 10: 225, 11: 250, 12: 275, 13: 300, 14: 325, 15: 350 },
    levels: [
      { level: 1, hp: 300, cost: 50, costType: 'gold', buildTimeSec: 0, thRequired: 1 },
      { level: 2, hp: 500, cost: 150, costType: 'gold', buildTimeSec: 0, thRequired: 2 },
      { level: 3, hp: 750, cost: 400, costType: 'gold', buildTimeSec: 0, thRequired: 3 },
      { level: 4, hp: 1050, cost: 900, costType: 'gold', buildTimeSec: 0, thRequired: 4 },
      { level: 5, hp: 1400, cost: 1800, costType: 'gold', buildTimeSec: 0, thRequired: 5 },
      { level: 6, hp: 1800, cost: 3600, costType: 'gold', buildTimeSec: 0, thRequired: 6 },
      { level: 7, hp: 2300, cost: 7200, costType: 'gold', buildTimeSec: 0, thRequired: 7 },
      { level: 8, hp: 2900, cost: 15000, costType: 'gold', buildTimeSec: 0, thRequired: 8 },
      { level: 9, hp: 3600, cost: 30000, costType: 'gold', buildTimeSec: 0, thRequired: 9 },
      { level: 10, hp: 4400, cost: 60000, costType: 'gold', buildTimeSec: 0, thRequired: 10 },
      { level: 11, hp: 5300, cost: 120000, costType: 'gold', buildTimeSec: 0, thRequired: 11 },
      { level: 12, hp: 6300, cost: 240000, costType: 'gold', buildTimeSec: 0, thRequired: 12 },
      { level: 13, hp: 7500, cost: 480000, costType: 'gold', buildTimeSec: 0, thRequired: 13 },
      { level: 14, hp: 8900, cost: 950000, costType: 'gold', buildTimeSec: 0, thRequired: 14 },
      { level: 15, hp: 10500, cost: 1900000, costType: 'gold', buildTimeSec: 0, thRequired: 15 },
    ],
  },
  flag: {
    type: 'flag',
    name: '部落战旗',
    category: 'decoration',
    size: 1,
    description: '迎风飘扬的红色部落战旗，装点领地彰显荣耀（纯美观装饰，无属性加成）。',
    maxCountByTH: { 1: 6, 2: 8, 3: 10, 4: 12, 5: 15, 6: 18, 7: 20, 8: 22, 9: 25, 10: 28, 11: 30, 12: 32, 13: 35, 14: 38, 15: 40 },
    levels: [
      { level: 1, hp: 0, cost: 100, costType: 'gold', buildTimeSec: 0, thRequired: 1 },
    ],
  },
  flower_bed: {
    type: 'flower_bed',
    name: '精致花坛',
    category: 'decoration',
    size: 1,
    description: '石砖砌成的缤纷花坛，美化村庄环境（纯美观装饰，无属性加成）。',
    maxCountByTH: { 1: 8, 2: 12, 3: 16, 4: 20, 5: 25, 6: 30, 7: 35, 8: 40, 9: 45, 10: 50, 11: 55, 12: 60, 13: 65, 14: 70, 15: 75 },
    levels: [
      { level: 1, hp: 0, cost: 150, costType: 'gold', buildTimeSec: 0, thRequired: 1 },
    ],
  },
  statue: {
    type: 'statue',
    name: '勇士雕像',
    category: 'decoration',
    size: 2,
    description: '雕工精美的野蛮人英雄石像，彰显首领威望（纯美观装饰，无属性加成）。',
    maxCountByTH: { 1: 2, 2: 3, 3: 4, 4: 5, 5: 6, 6: 7, 7: 8, 8: 9, 9: 10, 10: 11, 11: 12, 12: 13, 13: 14, 14: 15, 15: 16 },
    levels: [
      { level: 1, hp: 0, cost: 500, costType: 'gold', buildTimeSec: 0, thRequired: 1 },
    ],
  },
  barbarian_king_altar: {
    type: 'barbarian_king_altar',
    name: '野蛮人之王祭坛',
    category: 'army',
    size: 3,
    description: '野蛮人之王在此休养生息与巡逻警戒。进攻时作为无畏先锋出战，释放【铁拳出击】能瞬间回血并召唤野蛮人近卫军！',
    maxCountByTH: { 1: 0, 2: 0, 3: 0, 4: 1, 5: 1, 6: 1, 7: 1, 8: 1, 9: 1, 10: 1, 11: 1, 12: 1, 13: 1, 14: 1, 15: 1 },
    levels: [
      { level: 1, hp: 1200, cost: 5000, costType: 'elixir', buildTimeSec: 8, thRequired: 4, dps: 120 },
      { level: 2, hp: 1400, cost: 9000, costType: 'elixir', buildTimeSec: 12, thRequired: 4, dps: 135 },
      { level: 3, hp: 1650, cost: 16000, costType: 'elixir', buildTimeSec: 16, thRequired: 5, dps: 155 },
      { level: 4, hp: 1950, cost: 28000, costType: 'elixir', buildTimeSec: 20, thRequired: 5, dps: 175 },
      { level: 5, hp: 2300, cost: 48000, costType: 'elixir', buildTimeSec: 26, thRequired: 6, dps: 200 },
      { level: 6, hp: 2700, cost: 80000, costType: 'elixir', buildTimeSec: 32, thRequired: 7, dps: 230 },
      { level: 7, hp: 3150, cost: 140000, costType: 'elixir', buildTimeSec: 38, thRequired: 8, dps: 265 },
      { level: 8, hp: 3650, cost: 240000, costType: 'elixir', buildTimeSec: 44, thRequired: 9, dps: 305 },
      { level: 9, hp: 4200, cost: 400000, costType: 'elixir', buildTimeSec: 50, thRequired: 10, dps: 350 },
      { level: 10, hp: 4800, cost: 700000, costType: 'elixir', buildTimeSec: 58, thRequired: 11, dps: 400 },
    ],
  },
  archer_queen_altar: {
    type: 'archer_queen_altar',
    name: '弓箭女皇祭坛',
    category: 'army',
    size: 3,
    description: '弓箭女皇在此驻守并巡逻。进攻时超远射程狙杀防塔，激活【皇家披风】可隐身规避火力并召唤精锐弓手齐射！',
    maxCountByTH: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 1, 6: 1, 7: 1, 8: 1, 9: 1, 10: 1, 11: 1, 12: 1, 13: 1, 14: 1, 15: 1 },
    levels: [
      { level: 1, hp: 1100, cost: 600, costType: 'dark_elixir', buildTimeSec: 10, thRequired: 5, dps: 165 },
      { level: 2, hp: 1280, cost: 900, costType: 'dark_elixir', buildTimeSec: 14, thRequired: 5, dps: 185 },
      { level: 3, hp: 1480, cost: 1300, costType: 'dark_elixir', buildTimeSec: 18, thRequired: 6, dps: 210 },
      { level: 4, hp: 1700, cost: 1800, costType: 'dark_elixir', buildTimeSec: 22, thRequired: 6, dps: 238 },
      { level: 5, hp: 1950, cost: 2400, costType: 'dark_elixir', buildTimeSec: 26, thRequired: 7, dps: 270 },
      { level: 6, hp: 2250, cost: 3200, costType: 'dark_elixir', buildTimeSec: 32, thRequired: 8, dps: 305 },
      { level: 7, hp: 2580, cost: 4200, costType: 'dark_elixir', buildTimeSec: 38, thRequired: 9, dps: 345 },
      { level: 8, hp: 2950, cost: 5500, costType: 'dark_elixir', buildTimeSec: 44, thRequired: 10, dps: 390 },
      { level: 9, hp: 3350, cost: 7200, costType: 'dark_elixir', buildTimeSec: 50, thRequired: 11, dps: 440 },
      { level: 10, hp: 3800, cost: 9500, costType: 'dark_elixir', buildTimeSec: 58, thRequired: 12, dps: 500 },
    ],
  },
  laboratory: {
    type: 'laboratory',
    name: '科研实验室',
    category: 'army',
    size: 3,
    description: '研究兵种与法术的尖端科技，大幅提升出战军团生命、伤害与法术威力。',
    maxCountByTH: { 1: 0, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1, 8: 1, 9: 1, 10: 1, 11: 1, 12: 1, 13: 1, 14: 1, 15: 1 },
    levels: [
      { level: 1, hp: 500, cost: 800, costType: 'elixir', buildTimeSec: 5, thRequired: 2 },
      { level: 2, hp: 620, cost: 1800, costType: 'elixir', buildTimeSec: 8, thRequired: 3 },
      { level: 3, hp: 760, cost: 3800, costType: 'elixir', buildTimeSec: 12, thRequired: 4 },
      { level: 4, hp: 920, cost: 7500, costType: 'elixir', buildTimeSec: 16, thRequired: 5 },
      { level: 5, hp: 1100, cost: 15000, costType: 'elixir', buildTimeSec: 20, thRequired: 6 },
      { level: 6, hp: 1320, cost: 30000, costType: 'elixir', buildTimeSec: 25, thRequired: 7 },
    ],
  },
  dark_elixir_drill: {
    type: 'dark_elixir_drill',
    name: '暗黑重油钻井',
    category: 'resource',
    size: 3,
    description: '深入地脉钻取稀有的暗黑重油，用于训练暗黑兵种与培养弓箭女皇。',
    maxCountByTH: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 1, 6: 2, 7: 2, 8: 3, 9: 3, 10: 3, 11: 3, 12: 3, 13: 3, 14: 3, 15: 3 },
    levels: [
      { level: 1, hp: 650, cost: 4500, costType: 'elixir', buildTimeSec: 8, thRequired: 5, productionPerHour: 720, storageCapacity: 240 },
      { level: 2, hp: 780, cost: 8500, costType: 'elixir', buildTimeSec: 11, thRequired: 5, productionPerHour: 1080, storageCapacity: 380 },
      { level: 3, hp: 930, cost: 16000, costType: 'elixir', buildTimeSec: 15, thRequired: 6, productionPerHour: 1560, storageCapacity: 580 },
      { level: 4, hp: 1100, cost: 30000, costType: 'elixir', buildTimeSec: 19, thRequired: 7, productionPerHour: 2160, storageCapacity: 860 },
      { level: 5, hp: 1300, cost: 55000, costType: 'elixir', buildTimeSec: 24, thRequired: 8, productionPerHour: 2880, storageCapacity: 1250 },
      { level: 6, hp: 1540, cost: 98000, costType: 'elixir', buildTimeSec: 28, thRequired: 9, productionPerHour: 3720, storageCapacity: 1800 },
    ],
  },
  dark_elixir_storage: {
    type: 'dark_elixir_storage',
    name: '暗黑重油罐',
    category: 'resource',
    size: 3,
    description: '高强度黑曜石密封罐体，专用于储存高能暗黑重油并提升重油容量上限。',
    maxCountByTH: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 1, 6: 1, 7: 1, 8: 1, 9: 1, 10: 1, 11: 1, 12: 1, 13: 1, 14: 1, 15: 1 },
    levels: [
      { level: 1, hp: 1400, cost: 4000, costType: 'elixir', buildTimeSec: 7, thRequired: 5, storageCapacity: 2500 },
      { level: 2, hp: 1750, cost: 8000, costType: 'elixir', buildTimeSec: 10, thRequired: 5, storageCapacity: 5000 },
      { level: 3, hp: 2150, cost: 16000, costType: 'elixir', buildTimeSec: 14, thRequired: 6, storageCapacity: 9000 },
      { level: 4, hp: 2600, cost: 32000, costType: 'elixir', buildTimeSec: 18, thRequired: 7, storageCapacity: 15000 },
      { level: 5, hp: 3100, cost: 64000, costType: 'elixir', buildTimeSec: 22, thRequired: 8, storageCapacity: 24000 },
      { level: 6, hp: 3700, cost: 125000, costType: 'elixir', buildTimeSec: 28, thRequired: 9, storageCapacity: 38000 },
    ],
  },
  dark_barracks: {
    type: 'dark_barracks',
    name: '暗黑训练营',
    category: 'army',
    size: 3,
    description: '以暗黑重油培育精英暗黑部队：亡灵、可越墙的野猪骑士与狂暴旋风武神！',
    maxCountByTH: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 1, 6: 1, 7: 2, 8: 2, 9: 2, 10: 2, 11: 2, 12: 2, 13: 2, 14: 2, 15: 2 },
    levels: [
      { level: 1, hp: 480, cost: 4200, costType: 'elixir', buildTimeSec: 7, thRequired: 5 },
      { level: 2, hp: 600, cost: 9000, costType: 'elixir', buildTimeSec: 11, thRequired: 5 },
      { level: 3, hp: 740, cost: 18000, costType: 'elixir', buildTimeSec: 15, thRequired: 6 },
      { level: 4, hp: 900, cost: 35000, costType: 'elixir', buildTimeSec: 19, thRequired: 7 },
      { level: 5, hp: 1080, cost: 68000, costType: 'elixir', buildTimeSec: 24, thRequired: 8 },
    ],
  },
  hidden_tesla: {
    type: 'hidden_tesla',
    name: '特斯拉电磁塔',
    category: 'defense',
    size: 2,
    isHiddenDefense: true,
    triggerRange: 5.5,
    description: '敌军靠近前完全隐形埋伏于地下，敌人踏入 5.5 格或摧毁度过半时瞬间升起，极高射速电击地面与空中目标！',
    maxCountByTH: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 2, 6: 2, 7: 3, 8: 3, 9: 4, 10: 4, 11: 4, 12: 5, 13: 5, 14: 5, 15: 5 },
    levels: [
      { level: 1, hp: 600, cost: 4500, costType: 'gold', buildTimeSec: 9, thRequired: 5, dps: 38, damagePerShot: 23, attackSpeed: 0.6, range: 7.5, targetGround: true, targetAir: true },
      { level: 2, hp: 680, cost: 9000, costType: 'gold', buildTimeSec: 12, thRequired: 5, dps: 48, damagePerShot: 29, attackSpeed: 0.6, range: 7.5, targetGround: true, targetAir: true },
      { level: 3, hp: 770, cost: 18000, costType: 'gold', buildTimeSec: 16, thRequired: 6, dps: 60, damagePerShot: 36, attackSpeed: 0.6, range: 7.5, targetGround: true, targetAir: true },
      { level: 4, hp: 880, cost: 35000, costType: 'gold', buildTimeSec: 20, thRequired: 7, dps: 75, damagePerShot: 45, attackSpeed: 0.6, range: 7.5, targetGround: true, targetAir: true },
      { level: 5, hp: 1000, cost: 68000, costType: 'gold', buildTimeSec: 24, thRequired: 8, dps: 92, damagePerShot: 55, attackSpeed: 0.6, range: 7.5, targetGround: true, targetAir: true },
      { level: 6, hp: 1140, cost: 130000, costType: 'gold', buildTimeSec: 28, thRequired: 9, dps: 112, damagePerShot: 67, attackSpeed: 0.6, range: 7.5, targetGround: true, targetAir: true },
    ],
  },
  bomb: {
    type: 'bomb',
    name: '隐形炸弹',
    category: 'trap',
    size: 1,
    isTrap: true,
    triggerRange: 1.8,
    trapTargetDomain: 'ground',
    description: '埋藏在草地中的隐形爆破陷阱，敌人踏入触发范围后延时瞬间引爆，对地面集群部队造成爆炸伤害。',
    maxCountByTH: { 1: 0, 2: 2, 3: 2, 4: 4, 5: 4, 6: 6, 7: 6, 8: 6, 9: 6, 10: 6, 11: 6, 12: 7, 13: 7, 14: 8, 15: 8 },
    levels: [
      { level: 1, hp: 1, cost: 250, costType: 'gold', buildTimeSec: 0, thRequired: 2, trapDamage: 55, trapSplashRadius: 2.2 },
      { level: 2, hp: 1, cost: 600, costType: 'gold', buildTimeSec: 2, thRequired: 3, trapDamage: 80, trapSplashRadius: 2.3 },
      { level: 3, hp: 1, cost: 1400, costType: 'gold', buildTimeSec: 3, thRequired: 4, trapDamage: 115, trapSplashRadius: 2.4 },
      { level: 4, hp: 1, cost: 3000, costType: 'gold', buildTimeSec: 5, thRequired: 5, trapDamage: 155, trapSplashRadius: 2.5 },
      { level: 5, hp: 1, cost: 6500, costType: 'gold', buildTimeSec: 7, thRequired: 6, trapDamage: 205, trapSplashRadius: 2.6 },
    ],
  },
  spring_trap: {
    type: 'spring_trap',
    name: '隐形弹簧',
    category: 'trap',
    size: 1,
    isTrap: true,
    triggerRange: 1.4,
    trapTargetDomain: 'ground',
    description: '一踩即飞！将踏板上的多名地面敌军瞬间弹飞出战场（最多弹飞对应人口容量，英雄免疫弹飞）。',
    maxCountByTH: { 1: 0, 2: 0, 3: 2, 4: 2, 5: 4, 6: 4, 7: 6, 8: 6, 9: 6, 10: 6, 11: 8, 12: 8, 13: 9, 14: 9, 15: 9 },
    levels: [
      { level: 1, hp: 1, cost: 800, costType: 'gold', buildTimeSec: 0, thRequired: 3, trapSpringCapacity: 10, trapSplashRadius: 1.3 },
      { level: 2, hp: 1, cost: 2000, costType: 'gold', buildTimeSec: 3, thRequired: 4, trapSpringCapacity: 14, trapSplashRadius: 1.35 },
      { level: 3, hp: 1, cost: 4500, costType: 'gold', buildTimeSec: 5, thRequired: 5, trapSpringCapacity: 16, trapSplashRadius: 1.4 },
      { level: 4, hp: 1, cost: 9000, costType: 'gold', buildTimeSec: 7, thRequired: 6, trapSpringCapacity: 18, trapSplashRadius: 1.45 },
      { level: 5, hp: 1, cost: 18000, costType: 'gold', buildTimeSec: 10, thRequired: 7, trapSpringCapacity: 20, trapSplashRadius: 1.5 },
    ],
  },
  air_bomb: {
    type: 'air_bomb',
    name: '空中炸弹',
    category: 'trap',
    size: 1,
    isTrap: true,
    triggerRange: 3.4,
    trapTargetDomain: 'air',
    description: '悬停感应式防空陷阱，当气球兵或亡灵飞过上空时主动升空引爆，造成范围防空溅射打击。',
    maxCountByTH: { 1: 0, 2: 0, 3: 0, 4: 2, 5: 2, 6: 3, 7: 4, 8: 4, 9: 5, 10: 5, 11: 5, 12: 6, 13: 6, 14: 7, 15: 7 },
    levels: [
      { level: 1, hp: 1, cost: 1200, costType: 'gold', buildTimeSec: 0, thRequired: 4, trapDamage: 125, trapSplashRadius: 2.6 },
      { level: 2, hp: 1, cost: 2800, costType: 'gold', buildTimeSec: 4, thRequired: 5, trapDamage: 175, trapSplashRadius: 2.7 },
      { level: 3, hp: 1, cost: 6000, costType: 'gold', buildTimeSec: 6, thRequired: 6, trapDamage: 230, trapSplashRadius: 2.8 },
      { level: 4, hp: 1, cost: 12000, costType: 'gold', buildTimeSec: 9, thRequired: 7, trapDamage: 295, trapSplashRadius: 2.9 },
    ],
  },
  giant_bomb: {
    type: 'giant_bomb',
    name: '巨型炸弹',
    category: 'trap',
    size: 2,
    isTrap: true,
    triggerRange: 2.1,
    trapTargetDomain: 'ground',
    description: '毁灭级大范围地面陷阱！瞬间炸出巨额火海冲击波，对成群地面脆皮与野猪骑士具有致命威慑力。',
    maxCountByTH: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 1, 6: 2, 7: 3, 8: 4, 9: 4, 10: 5, 11: 5, 12: 6, 13: 6, 14: 7, 15: 7 },
    levels: [
      { level: 1, hp: 1, cost: 2500, costType: 'gold', buildTimeSec: 0, thRequired: 5, trapDamage: 220, trapSplashRadius: 3.3 },
      { level: 2, hp: 1, cost: 5500, costType: 'gold', buildTimeSec: 5, thRequired: 6, trapDamage: 295, trapSplashRadius: 3.4 },
      { level: 3, hp: 1, cost: 11000, costType: 'gold', buildTimeSec: 8, thRequired: 7, trapDamage: 375, trapSplashRadius: 3.5 },
      { level: 4, hp: 1, cost: 22000, costType: 'gold', buildTimeSec: 11, thRequired: 8, trapDamage: 465, trapSplashRadius: 3.6 },
    ],
  },
};

export function isTrapBuildingType(type: BuildingType): boolean {
  return Boolean(BUILDING_CATALOG[type]?.isTrap);
}

export function isHiddenDefenseType(type: BuildingType): boolean {
  return Boolean(BUILDING_CATALOG[type]?.isHiddenDefense);
}

export function getMaxBuildingCount(type: BuildingType, thLevel: number): number {
  const def = BUILDING_CATALOG[type];
  if (!def) return 0;
  const safeTH = Math.max(1, Math.floor(thLevel || 1));
  if (def.maxCountByTH[safeTH] !== undefined) {
    return def.maxCountByTH[safeTH];
  }
  const thKeys = Object.keys(def.maxCountByTH).map(Number).sort((a, b) => a - b);
  const highestDefinedTH = thKeys[thKeys.length - 1] ?? 5;
  const baseCount = def.maxCountByTH[highestDefinedTH] ?? 1;

  if (
    type === 'town_hall' ||
    type === 'clan_castle' ||
    type === 'spell_factory' ||
    type === 'laboratory' ||
    type === 'dark_elixir_storage' ||
    type === 'barbarian_king_altar' ||
    type === 'archer_queen_altar'
  ) {
    return 1;
  }
  if (type === 'dark_barracks') {
    return 2;
  }
  if (type === 'dark_elixir_drill') {
    return 3;
  }
  if (type === 'builders_hut') {
    return 5;
  }
  if (type === 'wall') {
    return baseCount + (safeTH - highestDefinedTH) * 25;
  }
  if (type === 'gold_storage' || type === 'elixir_storage' || type === 'army_camp') {
    return Math.min(4, baseCount + Math.floor((safeTH - highestDefinedTH) / 2));
  }
  if (type === 'gold_mine' || type === 'elixir_collector') {
    return Math.min(7, baseCount + Math.floor((safeTH - highestDefinedTH) / 2));
  }
  if (type === 'cannon' || type === 'archer_tower') {
    return Math.min(7, baseCount + Math.floor((safeTH - highestDefinedTH) / 2));
  }
  if (type === 'mortar' || type === 'air_defense' || type === 'wizard_tower' || type === 'hidden_tesla') {
    return Math.min(5, baseCount + Math.floor((safeTH - highestDefinedTH) / 3));
  }
  if (def.isTrap) {
    return baseCount + Math.max(0, safeTH - highestDefinedTH);
  }
  if (def.category === 'decoration') {
    return baseCount + (safeTH - highestDefinedTH) * 2;
  }
  return baseCount;
}

export function getBuildingLevelStats(
  type: BuildingType,
  level: number
): BuildingLevelStats | null {
  if (level <= 0) return null;
  const def = BUILDING_CATALOG[type];
  if (!def) return null;

  if (level <= def.levels.length) {
    return def.levels[level - 1];
  }

  // Pure decorative structures and builder huts do not have continuous upgrade tiers
  if (def.category === 'decoration' || type === 'builders_hut') {
    return null;
  }

  const last = def.levels[def.levels.length - 1];
  const step = level - def.levels.length;

  if (type === 'town_hall') {
    return {
      level,
      hp: Math.round(last.hp * Math.pow(1.15, step)),
      cost: Math.round(last.cost * Math.pow(1.5, step)),
      costType: 'gold',
      buildTimeSec: Math.min(300, last.buildTimeSec + step * 10),
      thRequired: level - 1, // Crucial: Upgrading Town Hall to level L requires Town Hall level L-1
      storageCapacity: Math.round((last.storageCapacity ?? 450000) * Math.pow(1.35, step)),
    };
  }

  if (type === 'gold_storage' || type === 'elixir_storage' || type === 'dark_elixir_storage') {
    return {
      level,
      hp: Math.round(last.hp * Math.pow(1.14, step)),
      cost: Math.round(last.cost * Math.pow(1.5, step)),
      costType: last.costType,
      buildTimeSec: Math.min(240, last.buildTimeSec + step * 8),
      thRequired: level - 1,
      storageCapacity: Math.round((last.storageCapacity ?? 3000000) * Math.pow(1.4, step)),
    };
  }

  if (type === 'gold_mine' || type === 'elixir_collector' || type === 'dark_elixir_drill') {
    return {
      level,
      hp: Math.round(last.hp * Math.pow(1.12, step)),
      cost: Math.round(last.cost * Math.pow(1.5, step)),
      costType: last.costType,
      buildTimeSec: Math.min(180, last.buildTimeSec + step * 6),
      thRequired: level - 1,
      productionPerHour: Math.round((last.productionPerHour ?? 105000) * Math.pow(1.15, step)),
      storageCapacity: Math.round((last.storageCapacity ?? 130000) * Math.pow(1.3, step)),
    };
  }

  if (def.isTrap) {
    return {
      level,
      hp: 1,
      cost: Math.round(last.cost * Math.pow(1.55, step)),
      costType: last.costType,
      buildTimeSec: Math.min(60, last.buildTimeSec + step * 3),
      thRequired: last.thRequired + step,
      trapDamage: last.trapDamage ? Math.round(last.trapDamage * Math.pow(1.22, step)) : undefined,
      trapSplashRadius: last.trapSplashRadius,
      trapSpringCapacity: last.trapSpringCapacity ? last.trapSpringCapacity + step * 2 : undefined,
    };
  }

  if (type === 'wall') {
    return {
      level,
      hp: Math.round(last.hp * Math.pow(1.25, step)),
      cost: Math.round(last.cost * Math.pow(1.7, step)),
      costType: 'gold',
      buildTimeSec: 0,
      thRequired: level,
    };
  }

  // Defenses and army buildings
  const dps = last.dps ? Math.round(last.dps * Math.pow(1.18, step)) : undefined;
  return {
    level,
    hp: Math.round(last.hp * Math.pow(1.12, step)),
    cost: Math.round(last.cost * Math.pow(1.5, step)),
    costType: last.costType,
    buildTimeSec: Math.min(240, last.buildTimeSec + step * 6),
    thRequired: level,
    dps,
    damagePerShot: dps && last.attackSpeed ? Math.round(dps * last.attackSpeed) : last.damagePerShot,
    attackSpeed: last.attackSpeed,
    range: last.range,
    minRange: last.minRange,
    splashRadius: last.splashRadius,
    targetAir: last.targetAir,
    targetGround: last.targetGround,
    troopCapacity: last.troopCapacity ? last.troopCapacity + step * 5 : undefined,
    clanCapacity: last.clanCapacity ? last.clanCapacity + step * 5 : undefined,
    spellCapacity: last.spellCapacity ? last.spellCapacity + Math.floor(step / 2) : undefined,
  };
}

export const TROOP_CATALOG: Record<TroopType, TroopDefinition> = {
  barbarian: {
    type: 'barbarian',
    name: '野蛮人',
    role: '近战均衡 · 冲锋先锋',
    housingSpace: 1,
    hp: 95,
    dps: 18,
    attackSpeed: 1.0,
    moveSpeed: 2.3,
    range: 0.7,
    isAir: false,
    favoriteTarget: 'any',
    trainCostElixir: 25,
    barracksLevelRequired: 1,
    color: '#eab308',
    accentColor: '#b91c1c',
  },
  archer: {
    type: 'archer',
    name: '弓箭手',
    role: '远程输出 · 可越墙射击',
    housingSpace: 1,
    hp: 46,
    dps: 16,
    attackSpeed: 0.9,
    moveSpeed: 2.5,
    range: 3.6,
    isAir: false,
    favoriteTarget: 'any',
    trainCostElixir: 40,
    barracksLevelRequired: 1,
    color: '#ec4899',
    accentColor: '#15803d',
  },
  giant: {
    type: 'giant',
    name: '巨人',
    role: '重装坦克 · 优先攻击防御',
    housingSpace: 5,
    hp: 460,
    dps: 24,
    attackSpeed: 1.8,
    moveSpeed: 1.4,
    range: 0.85,
    isAir: false,
    favoriteTarget: 'defense',
    trainCostElixir: 200,
    barracksLevelRequired: 2,
    color: '#f97316',
    accentColor: '#7c2d12',
  },
  goblin: {
    type: 'goblin',
    name: '哥布林',
    role: '极速掠夺 · 资源建筑2倍伤',
    housingSpace: 1,
    hp: 42,
    dps: 16,
    attackSpeed: 0.85,
    moveSpeed: 3.6,
    range: 0.65,
    isAir: false,
    favoriteTarget: 'resource',
    favoriteMultiplier: 2,
    trainCostElixir: 30,
    barracksLevelRequired: 2,
    color: '#22c55e',
    accentColor: '#a16207',
  },
  wall_breaker: {
    type: 'wall_breaker',
    name: '炸弹人',
    role: '破墙爆破 · 对城墙巨额溅射',
    housingSpace: 2,
    hp: 54,
    dps: 220,
    attackSpeed: 0.5,
    moveSpeed: 3.0,
    range: 0.8,
    isAir: false,
    splashRadius: 1.6,
    favoriteTarget: 'wall',
    favoriteMultiplier: 6,
    trainCostElixir: 120,
    barracksLevelRequired: 3,
    color: '#e2e8f0',
    accentColor: '#1e293b',
  },
  balloon: {
    type: 'balloon',
    name: '气球兵',
    role: '空中轰炸 · 无视城墙优先防御',
    housingSpace: 5,
    hp: 260,
    dps: 46,
    attackSpeed: 2.2,
    moveSpeed: 1.55,
    range: 0.9,
    isAir: true,
    splashRadius: 1.3,
    favoriteTarget: 'defense',
    trainCostElixir: 300,
    barracksLevelRequired: 4,
    color: '#dc2626',
    accentColor: '#f8fafc',
  },
  minion: {
    type: 'minion',
    name: '亡灵',
    role: '暗黑空军 · 高速远程吐息',
    housingSpace: 2,
    hp: 68,
    dps: 32,
    attackSpeed: 0.9,
    moveSpeed: 3.3,
    range: 3.0,
    isAir: true,
    favoriteTarget: 'any',
    trainCostElixir: 18,
    trainResource: 'dark_elixir',
    barracksLevelRequired: 1,
    darkBarracksLevelRequired: 1,
    color: '#0ea5e9',
    accentColor: '#312e81',
  },
  hog_rider: {
    type: 'hog_rider',
    name: '野猪骑士',
    role: '越墙突袭 · 飞跃城墙拆毁防御',
    housingSpace: 5,
    hp: 340,
    dps: 65,
    attackSpeed: 1.0,
    moveSpeed: 3.1,
    range: 0.75,
    isAir: false,
    canJumpWalls: true,
    favoriteTarget: 'defense',
    trainCostElixir: 45,
    trainResource: 'dark_elixir',
    barracksLevelRequired: 1,
    darkBarracksLevelRequired: 2,
    color: '#9a3412',
    accentColor: '#f59e0b',
  },
  valkyrie: {
    type: 'valkyrie',
    name: '瓦基丽武神',
    role: '重装旋风 · 360° 旋风重斧横扫',
    housingSpace: 8,
    hp: 620,
    dps: 92,
    attackSpeed: 1.4,
    moveSpeed: 2.6,
    range: 0.9,
    isAir: false,
    splashRadius: 1.75,
    whirlwindSplash: true,
    favoriteTarget: 'any',
    trainCostElixir: 75,
    trainResource: 'dark_elixir',
    barracksLevelRequired: 1,
    darkBarracksLevelRequired: 3,
    color: '#e11d48',
    accentColor: '#fbbf24',
  },
};

export const SPELL_CATALOG: Record<SpellType, SpellDefinition> = {
  heal: {
    type: 'heal',
    name: '疗伤法术',
    role: '持续恢复光环内友军生命值',
    housingSpace: 1,
    radius: 3.8,
    durationSec: 8,
    healPerSec: 42,
    spellFactoryLevelRequired: 1,
    brewCostElixir: 350,
    color: '#facc15',
  },
  rage: {
    type: 'rage',
    name: '狂暴法术',
    role: '光环内友军移速+60% · 伤害+70%',
    housingSpace: 1,
    radius: 4.0,
    durationSec: 8,
    speedBoost: 1.6,
    damageBoost: 1.7,
    spellFactoryLevelRequired: 1,
    brewCostElixir: 450,
    color: '#a855f7',
  },
  lightning: {
    type: 'lightning',
    name: '雷电法术',
    role: '召唤天雷轰击建筑并短暂眩晕防塔',
    housingSpace: 1,
    radius: 2.8,
    durationSec: 1.2,
    instantDamage: 240,
    stunDurationSec: 1.2,
    spellFactoryLevelRequired: 2,
    brewCostElixir: 400,
    color: '#38bdf8',
  },
  jump: {
    type: 'jump',
    name: '弹跳法术',
    role: '为地面部队搭建法阵，无视阻挡翻越城墙',
    housingSpace: 2,
    radius: 3.6,
    durationSec: 12,
    jumpDurationSec: 2.0,
    spellFactoryLevelRequired: 3,
    brewCostElixir: 550,
    color: '#4ade80',
  },
  freeze: {
    type: 'freeze',
    name: '冰冻法术',
    role: '冻结范围内所有敌方防御塔与守军 5.5 秒',
    housingSpace: 1,
    radius: 3.5,
    durationSec: 5.5,
    freezeDurationSec: 5.5,
    spellFactoryLevelRequired: 3,
    brewCostElixir: 500,
    color: '#67e8f9',
  },
};

export const TROOP_ORDER: TroopType[] = [
  'barbarian',
  'archer',
  'giant',
  'goblin',
  'wall_breaker',
  'balloon',
  'minion',
  'hog_rider',
  'valkyrie',
];

export const SPELL_ORDER: SpellType[] = ['heal', 'rage', 'lightning', 'jump', 'freeze'];

export const BUILDING_ORDER: BuildingType[] = [
  'town_hall',
  'gold_mine',
  'elixir_collector',
  'dark_elixir_drill',
  'gold_storage',
  'elixir_storage',
  'dark_elixir_storage',
  'builders_hut',
  'army_camp',
  'barracks',
  'dark_barracks',
  'laboratory',
  'spell_factory',
  'clan_castle',
  'barbarian_king_altar',
  'archer_queen_altar',
  'cannon',
  'archer_tower',
  'mortar',
  'air_defense',
  'wizard_tower',
  'hidden_tesla',
  'wall',
  'bomb',
  'spring_trap',
  'giant_bomb',
  'air_bomb',
  'flag',
  'statue',
  'flower_bed',
];

export const MAX_TROOP_LEVEL = 15;
export const MAX_SPELL_LEVEL = 5;

export function getTroopLevelStats(
  type: TroopType,
  rawLevel = 1
): {
  level: number;
  hp: number;
  dps: number;
  damagePerHit: number;
} {
  const def = TROOP_CATALOG[type];
  const level = Math.max(1, Math.min(MAX_TROOP_LEVEL, Math.floor(rawLevel || 1)));
  const multiplier = 1 + (level - 1) * 0.2;
  const hp = Math.round(def.hp * multiplier);
  const dps = Math.round(def.dps * multiplier);
  const damagePerHit = Math.round(dps * def.attackSpeed);
  return { level, hp, dps, damagePerHit };
}

export function getTroopUpgradeRequirement(
  type: TroopType,
  currentLevel: number
): {
  nextLevel: number;
  elixirCost: number;
  costType: 'elixir' | 'dark_elixir';
  requiredTownHall: number;
  requiredBarracks: number;
  requiredDarkBarracks?: number;
} | null {
  const clamped = Math.max(1, Math.floor(currentLevel || 1));
  if (clamped >= MAX_TROOP_LEVEL) return null;
  const def = TROOP_CATALOG[type];
  const nextLevel = clamped + 1;
  const scaleFactor = clamped <= 5 ? clamped : 5 * Math.pow(1.3, clamped - 5);
  if (def.trainResource === 'dark_elixir') {
    const dbReq = def.darkBarracksLevelRequired ?? 1;
    const deCost = Math.round(((def.trainCostElixir * 14 + dbReq * 150) * scaleFactor) / 50) * 50;
    const requiredTownHall = Math.min(MAX_TROOP_LEVEL, Math.max(5, nextLevel));
    const requiredDarkBarracks = Math.max(dbReq, Math.min(5, nextLevel));
    return {
      nextLevel,
      elixirCost: deCost,
      costType: 'dark_elixir',
      requiredTownHall,
      requiredBarracks: 1,
      requiredDarkBarracks,
    };
  }
  const baseElixir = def.trainCostElixir * 10 + def.barracksLevelRequired * 150;
  const elixirCost = Math.round((baseElixir * scaleFactor) / 50) * 50;
  const requiredTownHall = Math.min(MAX_TROOP_LEVEL, Math.max(1, nextLevel));
  const requiredBarracks = Math.max(def.barracksLevelRequired, Math.min(12, nextLevel));
  return {
    nextLevel,
    elixirCost,
    costType: 'elixir',
    requiredTownHall,
    requiredBarracks,
  };
}

export function getSpellLevelStats(
  type: SpellType,
  rawLevel = 1
): {
  level: number;
  healPerSec?: number;
  speedBoost?: number;
  damageBoost?: number;
  instantDamage?: number;
  durationSec: number;
  freezeDurationSec?: number;
} {
  const def = SPELL_CATALOG[type];
  const level = Math.max(1, Math.min(MAX_SPELL_LEVEL, Math.floor(rawLevel || 1)));
  const scale = 1 + (level - 1) * 0.16;
  return {
    level,
    healPerSec: def.healPerSec ? Math.round(def.healPerSec * scale) : undefined,
    speedBoost: def.speedBoost ? Number((def.speedBoost + (level - 1) * 0.08).toFixed(2)) : undefined,
    damageBoost: def.damageBoost ? Number((def.damageBoost + (level - 1) * 0.1).toFixed(2)) : undefined,
    instantDamage: def.instantDamage ? Math.round(def.instantDamage * scale) : undefined,
    durationSec: Number((def.durationSec + (level - 1) * (type === 'freeze' || type === 'jump' ? 0.6 : 0.4)).toFixed(1)),
    freezeDurationSec: def.freezeDurationSec
      ? Number((def.freezeDurationSec + (level - 1) * 0.6).toFixed(1))
      : undefined,
  };
}

export function getSpellUpgradeRequirement(
  type: SpellType,
  currentLevel: number
): {
  nextLevel: number;
  elixirCost: number;
  requiredTownHall: number;
  requiredSpellFactory: number;
} | null {
  const clamped = Math.max(1, Math.floor(currentLevel || 1));
  if (clamped >= MAX_SPELL_LEVEL) return null;
  const def = SPELL_CATALOG[type];
  const nextLevel = clamped + 1;
  const sfReq = def.spellFactoryLevelRequired ?? 1;
  const elixirCost = Math.round(((def.brewCostElixir * 5 + sfReq * 350) * clamped) / 50) * 50;
  const requiredTownHall = Math.min(6, Math.max(2, nextLevel));
  const requiredSpellFactory = Math.max(sfReq, Math.min(5, nextLevel));
  return {
    nextLevel,
    elixirCost,
    requiredTownHall,
    requiredSpellFactory,
  };
}

export interface TroopCombatDetails {
  damageType: string;
  damageRadius: string;
  targetPreference: string;
  attackRange: string;
  attackSpeed: string;
  moveSpeed: string;
  unitDomain: string;
  damagePerHit: number;
}

export function getTroopCombatDetails(
  type: TroopType,
  rawLevel = 1
): TroopCombatDetails {
  const def = TROOP_CATALOG[type];
  const stats = getTroopLevelStats(type, rawLevel);

  const damageType =
    def.splashRadius && def.splashRadius > 0
      ? '范围溅射'
      : def.range >= 2.0
        ? '单体远程'
        : '单体近战';

  const damageRadius =
    def.splashRadius && def.splashRadius > 0
      ? `${def.splashRadius} 格溅射`
      : '单体（无溅射）';

  const mult = def.favoriteMultiplier ?? 1;
  const targetPreference =
    def.favoriteTarget === 'defense'
      ? '防御建筑'
      : def.favoriteTarget === 'resource'
        ? `资源建筑（${mult}× 伤害）`
        : def.favoriteTarget === 'wall'
          ? `城墙（${mult}× 伤害）`
          : '任意目标';

  return {
    damageType,
    damageRadius,
    targetPreference,
    attackRange: `${def.range} 格`,
    attackSpeed: `${def.attackSpeed} 秒/次`,
    moveSpeed: `${def.moveSpeed} 格/秒`,
    unitDomain: def.isAir ? '空中单位' : '地面单位',
    damagePerHit: stats.damagePerHit,
  };
}

function wallLine(gx1: number, gy1: number, gx2: number, gy2: number, level = 1) {
  const res: Array<{ type: BuildingType; level: number; gx: number; gy: number }> = [];
  const dx = Math.sign(gx2 - gx1);
  const dy = Math.sign(gy2 - gy1);
  let x = gx1;
  let y = gy1;
  while (true) {
    res.push({ type: 'wall', level, gx: x, gy: y });
    if (x === gx2 && y === gy2) break;
    x += dx;
    y += dy;
  }
  return res;
}

function wallBox(gx: number, gy: number, w: number, h: number, level = 1) {
  const res: Array<{ type: BuildingType; level: number; gx: number; gy: number }> = [];
  for (let x = gx; x < gx + w; x++) {
    res.push({ type: 'wall', level, gx: x, gy });
    res.push({ type: 'wall', level, gx: x, gy: gy + h - 1 });
  }
  for (let y = gy + 1; y < gy + h - 1; y++) {
    res.push({ type: 'wall', level, gx, gy: y });
    res.push({ type: 'wall', level, gx: gx + w - 1, gy: y });
  }
  return res;
}

export const CAMPAIGN_STAGES: CampaignStage[] = [
  {
    id: 1,
    name: '第1关 · 哥布林前哨',
    subtitle: '木栅稀疏的侦察营地，适合野蛮人与弓箭手练兵',
    recommendedTH: 1,
    rewardGold: 1200,
    rewardElixir: 1200,
    buildings: [
      { type: 'town_hall', level: 1, gx: 12, gy: 12 },
      { type: 'cannon', level: 1, gx: 16, gy: 12 },
      { type: 'gold_mine', level: 2, gx: 9, gy: 10 },
      { type: 'elixir_collector', level: 2, gx: 9, gy: 14 },
      { type: 'gold_storage', level: 1, gx: 12, gy: 17 },
      ...wallLine(15, 11, 15, 15, 1),
    ],
  },
  {
    id: 2,
    name: '第2关 · 双炮峡谷',
    subtitle: '两座加农炮交叉火力封锁正面，尝试派巨人抗伤',
    recommendedTH: 2,
    rewardGold: 2200,
    rewardElixir: 2000,
    buildings: [
      { type: 'town_hall', level: 2, gx: 12, gy: 12 },
      { type: 'cannon', level: 2, gx: 9, gy: 12 },
      { type: 'cannon', level: 2, gx: 16, gy: 12 },
      { type: 'archer_tower', level: 1, gx: 12, gy: 8 },
      { type: 'gold_storage', level: 2, gx: 12, gy: 16 },
      { type: 'elixir_storage', level: 2, gx: 8, gy: 16 },
      { type: 'gold_mine', level: 2, gx: 17, gy: 16 },
      ...wallBox(8, 11, 12, 8, 1),
    ],
  },
  {
    id: 3,
    name: '第3关 · 石墙堡垒',
    subtitle: '严密城墙护卫着箭塔与资源库，炸弹人能快速打开缺口',
    recommendedTH: 3,
    rewardGold: 3600,
    rewardElixir: 3600,
    buildings: [
      { type: 'town_hall', level: 3, gx: 12, gy: 12 },
      { type: 'archer_tower', level: 2, gx: 9, gy: 12 },
      { type: 'archer_tower', level: 2, gx: 16, gy: 12 },
      { type: 'cannon', level: 3, gx: 12, gy: 9 },
      { type: 'cannon', level: 2, gx: 12, gy: 16 },
      { type: 'gold_storage', level: 2, gx: 9, gy: 9 },
      { type: 'elixir_storage', level: 2, gx: 16, gy: 9 },
      { type: 'gold_mine', level: 3, gx: 6, gy: 18 },
      { type: 'elixir_collector', level: 3, gx: 19, gy: 18 },
      ...wallBox(8, 8, 12, 12, 2),
    ],
  },
  {
    id: 4,
    name: '第4关 · 迫击炮高地',
    subtitle: '中央迫击炮轰击成群士兵，分散下兵或使用疗伤法术突围',
    recommendedTH: 4,
    rewardGold: 5500,
    rewardElixir: 5500,
    buildings: [
      { type: 'town_hall', level: 4, gx: 12, gy: 11 },
      { type: 'mortar', level: 2, gx: 12, gy: 15 },
      { type: 'air_defense', level: 1, gx: 9, gy: 12 },
      { type: 'archer_tower', level: 3, gx: 16, gy: 10 },
      { type: 'cannon', level: 3, gx: 16, gy: 15 },
      { type: 'cannon', level: 3, gx: 8, gy: 16 },
      { type: 'gold_storage', level: 3, gx: 9, gy: 8 },
      { type: 'elixir_storage', level: 3, gx: 16, gy: 6 },
      { type: 'gold_mine', level: 3, gx: 5, gy: 12 },
      { type: 'elixir_collector', level: 3, gx: 20, gy: 12 },
      ...wallBox(8, 10, 12, 9, 3),
    ],
  },
  {
    id: 5,
    name: '第5关 · 熔炉核心要塞',
    subtitle: '法师塔、迫击炮与防空火箭协同布防的终极哥布林王城',
    recommendedTH: 5,
    rewardGold: 9500,
    rewardElixir: 9500,
    buildings: [
      { type: 'town_hall', level: 5, gx: 12, gy: 12 },
      { type: 'mortar', level: 3, gx: 9, gy: 12 },
      { type: 'wizard_tower', level: 2, gx: 16, gy: 12 },
      { type: 'air_defense', level: 2, gx: 12, gy: 8 },
      { type: 'archer_tower', level: 4, gx: 12, gy: 17 },
      { type: 'archer_tower', level: 3, gx: 8, gy: 8 },
      { type: 'cannon', level: 4, gx: 17, gy: 8 },
      { type: 'cannon', level: 4, gx: 17, gy: 17 },
      { type: 'gold_storage', level: 4, gx: 8, gy: 17 },
      { type: 'elixir_storage', level: 4, gx: 5, gy: 12 },
      { type: 'gold_mine', level: 4, gx: 21, gy: 12 },
      { type: 'elixir_collector', level: 4, gx: 12, gy: 4 },
      ...wallBox(7, 7, 14, 14, 4),
    ],
  },
];

export function createInitialVillage(): VillageState {
  const now = Date.now();
  const rawBuildings: Array<Omit<PlacedBuilding, 'id'> & { id?: string }> = [
    { id: 'b_th', type: 'town_hall', level: 2, gx: 12, gy: 12 },
    { id: 'b_gm1', type: 'gold_mine', level: 2, gx: 7, gy: 11, storedResource: 220, lastCollectedAt: now },
    { id: 'b_ec1', type: 'elixir_collector', level: 2, gx: 7, gy: 15, storedResource: 220, lastCollectedAt: now },
    { id: 'b_gs1', type: 'gold_storage', level: 1, gx: 16, gy: 10 },
    { id: 'b_es1', type: 'elixir_storage', level: 1, gx: 16, gy: 14 },
    { id: 'b_bh1', type: 'builders_hut', level: 1, gx: 6, gy: 7 },
    { id: 'b_bh2', type: 'builders_hut', level: 1, gx: 20, gy: 7 },
    { id: 'b_ac1', type: 'army_camp', level: 2, gx: 11, gy: 18 },
    { id: 'b_bar1', type: 'barracks', level: 2, gx: 16, gy: 18 },
    { id: 'b_sf1', type: 'spell_factory', level: 1, gx: 7, gy: 19 },
    { id: 'b_cc1', type: 'clan_castle', level: 1, gx: 20, gy: 12 },
    { id: 'b_can1', type: 'cannon', level: 2, gx: 10, gy: 8 },
    { id: 'b_at1', type: 'archer_tower', level: 1, gx: 15, gy: 7 },
    // Protective corner walls
    ...wallLine(10, 11, 14, 11, 1).filter((_, idx) => idx !== 2),
    ...wallLine(11, 12, 11, 15, 1),
  ];

  // Deduplicate wall positions just in case
  const seen = new Set<string>();
  const uniqueBuildings: PlacedBuilding[] = [];
  let wallCounter = 1;
  for (const b of rawBuildings) {
    const def = BUILDING_CATALOG[b.type];
    let conflict = false;
    for (let dx = 0; dx < def.size; dx++) {
      for (let dy = 0; dy < def.size; dy++) {
        if (seen.has(`${b.gx + dx},${b.gy + dy}`)) conflict = true;
      }
    }
    if (conflict) continue;
    for (let dx = 0; dx < def.size; dx++) {
      for (let dy = 0; dy < def.size; dy++) {
        seen.add(`${b.gx + dx},${b.gy + dy}`);
      }
    }
    uniqueBuildings.push({
      ...b,
      id: b.id ?? `b_w_${wallCounter++}`,
    });
  }

  return {
    townHallLevel: 2,
    gold: 1800,
    elixir: 1800,
    darkElixir: 0,
    gems: 500,
    trophies: 120,
    xp: 45,
    buildersTotal: 2,
    buildings: uniqueBuildings,
    army: {
      barbarian: 8,
      archer: 6,
      giant: 2,
      goblin: 0,
      wall_breaker: 0,
      balloon: 0,
      minion: 0,
      hog_rider: 0,
      valkyrie: 0,
    },
    troopLevels: {
      barbarian: 1,
      archer: 1,
      giant: 1,
      goblin: 1,
      wall_breaker: 1,
      balloon: 1,
      minion: 1,
      hog_rider: 1,
      valkyrie: 1,
    },
    spells: {
      heal: 1,
      rage: 1,
      lightning: 0,
      jump: 0,
      freeze: 0,
    },
    spellLevels: {
      heal: 1,
      rage: 1,
      lightning: 1,
      jump: 1,
      freeze: 1,
    },
    clanName: '龙焰守护者',
    clanReinforcements: {},
    clearedCampaignStages: [],
    campaignStars: {},
    clearedNightRaidStages: [],
    nightRaidStars: {},
    nightRaidHighWave: 0,
    relicShards: 15,
    unlockedRelics: { vanguard_horn: 1 },
    equippedRelic: 'vanguard_horn',
    clearedTrialStages: [],
    trialStars: {},
    lastTickAt: now,
  };
}

const OPPONENT_NAMES = [
  '铁锤部落 · 格罗姆',
  '北境哨站 · 奥丁之盾',
  '翡翠矿区 · 维京商团',
  '炎爪要塞 · 狂战酋长',
  '星辉堡垒 · 凛冬守望',
  '黑岩氏族 · 碎骨者',
];

export function generateMultiplayerOpponent(playerTH: number, seedOffset = 0): {
  name: string;
  thLevel: number;
  rewardGold: number;
  rewardElixir: number;
  rewardDarkElixir: number;
  buildings: Array<{ type: BuildingType; level: number; gx: number; gy: number }>;
} {
  const thLevel = Math.max(1, Math.min(15, playerTH));
  const seed = Math.floor(Date.now() / 1000) + seedOffset * 73;
  const name = OPPONENT_NAMES[Math.abs(seed) % OPPONENT_NAMES.length];

  const buildings: Array<{ type: BuildingType; level: number; gx: number; gy: number }> = [
    { type: 'town_hall', level: thLevel, gx: 12, gy: 12 },
    { type: 'cannon', level: Math.min(15, thLevel), gx: 9, gy: 12 },
    { type: 'cannon', level: Math.min(15, thLevel), gx: 16, gy: 12 },
    { type: 'gold_storage', level: Math.min(15, thLevel), gx: 12, gy: 8 },
    { type: 'elixir_storage', level: Math.min(15, thLevel), gx: 12, gy: 16 },
    { type: 'gold_mine', level: Math.min(15, thLevel), gx: 6, gy: 10 },
    { type: 'elixir_collector', level: Math.min(15, thLevel), gx: 19, gy: 10 },
    { type: 'gold_mine', level: Math.min(15, thLevel), gx: 6, gy: 16 },
    { type: 'elixir_collector', level: Math.min(15, thLevel), gx: 19, gy: 16 },
  ];

  if (thLevel >= 2) {
    buildings.push({ type: 'archer_tower', level: Math.min(15, thLevel), gx: 9, gy: 9 });
    buildings.push({ type: 'archer_tower', level: Math.min(15, thLevel), gx: 16, gy: 16 });
    buildings.push({ type: 'bomb', level: Math.min(5, thLevel - 1), gx: 11, gy: 11 });
    buildings.push({ type: 'bomb', level: Math.min(5, thLevel - 1), gx: 16, gy: 11 });
  }
  if (thLevel >= 3) {
    buildings.push({ type: 'mortar', level: Math.min(12, thLevel - 1), gx: 16, gy: 9 });
    buildings.push({ type: 'air_defense', level: Math.min(12, thLevel - 1), gx: 9, gy: 16 });
    buildings.push({ type: 'spring_trap', level: Math.min(5, thLevel - 2), gx: 7, gy: 13 });
    buildings.push({ type: 'spring_trap', level: Math.min(5, thLevel - 2), gx: 20, gy: 13 });
  }
  if (thLevel >= 4) {
    buildings.push({ type: 'wizard_tower', level: Math.min(12, thLevel - 2), gx: 12, gy: 5 });
    buildings.push({ type: 'air_bomb', level: Math.min(4, thLevel - 3), gx: 11, gy: 15 });
  }
  if (thLevel >= 5) {
    buildings.push({ type: 'mortar', level: Math.min(12, thLevel - 1), gx: 12, gy: 20 });
    buildings.push({ type: 'dark_elixir_storage', level: Math.min(6, thLevel - 4), gx: 16, gy: 6 });
    buildings.push({ type: 'hidden_tesla', level: Math.min(6, thLevel - 4), gx: 14, gy: 16 });
    buildings.push({ type: 'giant_bomb', level: Math.min(4, thLevel - 4), gx: 10, gy: 19 });
  }

  // Add outer wall ring avoiding overlap
  const occupied = new Set<string>();
  for (const b of buildings) {
    const s = BUILDING_CATALOG[b.type].size;
    for (let dx = 0; dx < s; dx++) {
      for (let dy = 0; dy < s; dy++) {
        occupied.add(`${b.gx + dx},${b.gy + dy}`);
      }
    }
  }
  const ring = wallBox(8, 8, 12, 12, Math.min(4, thLevel));
  for (const w of ring) {
    const key = `${w.gx},${w.gy}`;
    if (!occupied.has(key)) {
      occupied.add(key);
      buildings.push(w);
    }
  }

  return {
    name,
    thLevel,
    rewardGold: 1600 + thLevel * 1200 + (Math.abs(seed * 17) % 600),
    rewardElixir: 1500 + thLevel * 1150 + (Math.abs(seed * 31) % 600),
    rewardDarkElixir: thLevel >= 5 ? 240 + (thLevel - 5) * 140 + (Math.abs(seed * 13) % 90) : 0,
    buildings,
  };
}

export interface HeroKingStats {
  level: number;
  hp: number;
  dps: number;
  damagePerHit: number;
  attackSpeed: number;
  moveSpeed: number;
  range: number;
  abilityLevel: number;
  abilityHealHp: number;
  abilityDamageBoost: number;
  abilitySpeedBoost: number;
  abilitySummonCount: number;
  abilityDurationSec: number;
  recoveryTimeSec: number;
}

export function getHeroKingStats(rawLevel = 1): HeroKingStats {
  const level = Math.max(1, Math.floor(rawLevel || 1));
  const hp = Math.round(1600 * Math.pow(1.11, level - 1));
  const dps = Math.round(120 * Math.pow(1.09, level - 1));
  const attackSpeed = 1.2;
  const damagePerHit = Math.round(dps * attackSpeed);
  const moveSpeed = 2.1;
  const range = 0.85;

  const abilityLevel = Math.floor((level - 1) / 5) + 1;
  const abilityHealPercent = 0.35 + (abilityLevel - 1) * 0.05;
  const abilityHealHp = Math.round(hp * abilityHealPercent);
  const abilityDamageBoost = 1.6 + (abilityLevel - 1) * 0.1;
  const abilitySpeedBoost = 1.45 + (abilityLevel - 1) * 0.05;
  const abilitySummonCount = 4 + (abilityLevel - 1) * 2;
  const abilityDurationSec = 8;
  const recoveryTimeSec = Math.min(360, 60 + (level - 1) * 15);

  return {
    level,
    hp,
    dps,
    damagePerHit,
    attackSpeed,
    moveSpeed,
    range,
    abilityLevel,
    abilityHealHp,
    abilityDamageBoost,
    abilitySpeedBoost,
    abilitySummonCount,
    abilityDurationSec,
    recoveryTimeSec,
  };
}

export interface HeroQueenStats {
  level: number;
  hp: number;
  dps: number;
  damagePerHit: number;
  attackSpeed: number;
  moveSpeed: number;
  range: number;
  abilityLevel: number;
  abilityHealHp: number;
  abilityDamageBoost: number;
  abilitySpeedBoost: number;
  abilitySummonCount: number;
  abilityDurationSec: number;
  abilityCloakDurationSec: number;
  recoveryTimeSec: number;
}

export function getHeroQueenStats(rawLevel = 1): HeroQueenStats {
  const level = Math.max(1, Math.floor(rawLevel || 1));
  const hp = Math.round(920 * Math.pow(1.1, level - 1));
  const dps = Math.round(165 * Math.pow(1.1, level - 1));
  const attackSpeed = 0.75;
  const damagePerHit = Math.round(dps * attackSpeed);
  const moveSpeed = 2.4;
  const range = 4.8;

  const abilityLevel = Math.floor((level - 1) / 5) + 1;
  const abilityHealHp = Math.round(hp * (0.3 + (abilityLevel - 1) * 0.05));
  const abilityDamageBoost = 1.85 + (abilityLevel - 1) * 0.12;
  const abilitySpeedBoost = 1.35 + (abilityLevel - 1) * 0.05;
  const abilitySummonCount = 5 + (abilityLevel - 1) * 2;
  const abilityDurationSec = 7.5;
  const abilityCloakDurationSec = 4.0 + (abilityLevel - 1) * 0.5;
  const recoveryTimeSec = Math.min(360, 60 + (level - 1) * 15);

  return {
    level,
    hp,
    dps,
    damagePerHit,
    attackSpeed,
    moveSpeed,
    range,
    abilityLevel,
    abilityHealHp,
    abilityDamageBoost,
    abilitySpeedBoost,
    abilitySummonCount,
    abilityDurationSec,
    abilityCloakDurationSec,
    recoveryTimeSec,
  };
}

export const TROOP_BATTLE_STAGES: TroopBattleStage[] = [
  {
    id: 1,
    name: '训练河谷 · 双桥初阵',
    subtitle: '仿皇室战争双路对决！左/右公主塔与国王塔镇守南北两岸，积攒圣水派出4张循环手牌破塔夺冠',
    recommendedTH: 2,
    rewardGold: 50000,
    rewardElixir: 50000,
    rewardRelicShards: 5,
    enemyArmy: [
      { type: 'barbarian', level: 1, count: 4 },
      { type: 'archer', level: 1, count: 3 },
      { type: 'giant', level: 1, count: 1 },
      { type: 'goblin', level: 1, count: 4 },
    ],
    defenses: [
      { type: 'archer_tower', level: 1, gx: 6, gy: 6 },
      { type: 'archer_tower', level: 1, gx: 19, gy: 6 },
      { type: 'cannon', level: 1, gx: 8, gy: 2 },
      { type: 'cannon', level: 1, gx: 17, gy: 2 },
    ],
  },
  {
    id: 2,
    name: '哥布林竞技场',
    subtitle: '双桥推进攻防！中路迫击炮压制桥头，女武神与巨人带队强冲敌方公主塔',
    recommendedTH: 4,
    rewardGold: 120000,
    rewardElixir: 120000,
    rewardRelicShards: 10,
    enemyArmy: [
      { type: 'barbarian', level: 2, count: 4 },
      { type: 'archer', level: 2, count: 3 },
      { type: 'giant', level: 2, count: 1 },
      { type: 'valkyrie', level: 1, count: 1 },
      { type: 'wall_breaker', level: 1, count: 2 },
    ],
    defenses: [
      { type: 'archer_tower', level: 2, gx: 6, gy: 6 },
      { type: 'archer_tower', level: 2, gx: 19, gy: 6 },
      { type: 'cannon', level: 2, gx: 8, gy: 2 },
      { type: 'mortar', level: 1, gx: 12, gy: 6 },
      { type: 'cannon', level: 2, gx: 17, gy: 2 },
    ],
  },
  {
    id: 3,
    name: '野猪双桥飞渡',
    subtitle: '河道突袭升级！野猪骑士无视河道直接跃桥，防空火箭与箭塔交叉拦截空中亡灵群',
    recommendedTH: 6,
    rewardGold: 220000,
    rewardElixir: 220000,
    rewardRelicShards: 16,
    enemyArmy: [
      { type: 'hog_rider', level: 2, count: 1 },
      { type: 'minion', level: 2, count: 3 },
      { type: 'valkyrie', level: 2, count: 1 },
      { type: 'archer', level: 3, count: 3 },
      { type: 'giant', level: 3, count: 1 },
      { type: 'barbarian', level: 3, count: 4 },
    ],
    defenses: [
      { type: 'archer_tower', level: 3, gx: 6, gy: 6 },
      { type: 'archer_tower', level: 3, gx: 19, gy: 6 },
      { type: 'air_defense', level: 2, gx: 2, gy: 4 },
      { type: 'cannon', level: 3, gx: 8, gy: 2 },
      { type: 'mortar', level: 2, gx: 12, gy: 6 },
      { type: 'cannon', level: 3, gx: 17, gy: 2 },
      { type: 'air_defense', level: 2, gx: 23, gy: 4 },
    ],
  },
  {
    id: 4,
    name: '皇家法术谷',
    subtitle: '双倍圣水高潮对推！敌方蛮王亲自压阵，法师塔溅射与气球空袭考验拉扯换路策略',
    recommendedTH: 7,
    rewardGold: 350000,
    rewardElixir: 350000,
    rewardRelicShards: 22,
    enemyHeroKingLevel: 5,
    enemyArmy: [
      { type: 'giant', level: 4, count: 1 },
      { type: 'balloon', level: 3, count: 1 },
      { type: 'valkyrie', level: 3, count: 1 },
      { type: 'hog_rider', level: 3, count: 1 },
      { type: 'minion', level: 3, count: 3 },
      { type: 'archer', level: 4, count: 3 },
    ],
    defenses: [
      { type: 'archer_tower', level: 4, gx: 6, gy: 6 },
      { type: 'archer_tower', level: 4, gx: 19, gy: 6 },
      { type: 'air_defense', level: 3, gx: 2, gy: 4 },
      { type: 'wizard_tower', level: 2, gx: 8, gy: 2 },
      { type: 'mortar', level: 3, gx: 12, gy: 6 },
      { type: 'wizard_tower', level: 2, gx: 17, gy: 2 },
      { type: 'air_defense', level: 3, gx: 23, gy: 4 },
    ],
  },
  {
    id: 5,
    name: '传奇皇室巅峰赛',
    subtitle: '终极三冠王座决战！敌方双英雄携手满编重装炮台出击，最后60秒双倍圣水与突然死亡加时分胜负',
    recommendedTH: 9,
    rewardGold: 600000,
    rewardElixir: 600000,
    rewardRelicShards: 35,
    enemyHeroKingLevel: 10,
    enemyHeroQueenLevel: 8,
    enemyArmy: [
      { type: 'giant', level: 5, count: 1 },
      { type: 'balloon', level: 4, count: 1 },
      { type: 'valkyrie', level: 4, count: 1 },
      { type: 'hog_rider', level: 4, count: 1 },
      { type: 'minion', level: 4, count: 3 },
      { type: 'barbarian', level: 5, count: 4 },
      { type: 'archer', level: 5, count: 3 },
    ],
    defenses: [
      { type: 'archer_tower', level: 5, gx: 6, gy: 6 },
      { type: 'archer_tower', level: 5, gx: 19, gy: 6 },
      { type: 'air_defense', level: 4, gx: 2, gy: 4 },
      { type: 'wizard_tower', level: 3, gx: 8, gy: 2 },
      { type: 'mortar', level: 4, gx: 12, gy: 6 },
      { type: 'wizard_tower', level: 3, gx: 17, gy: 2 },
      { type: 'air_defense', level: 4, gx: 23, gy: 4 },
    ],
  },
];




import type { FertilizerRuleSet } from '@/types';

export const DEMO_FERTILIZER_RULE_SET: FertilizerRuleSet = {
  id: 'demo-2026-01',
  name: 'GoviSaviyaAI demo (sample values)',
  isOfficial: false,
  stages: {
    landPreparation: {
      ratesKgPerHectare: { organic: 2500 },
      advice: ['organicFirst', 'mixSoil', 'applyEvenly'],
      notes: ['soilTest', 'protectiveGear'],
    },
    basal: {
      ratesKgPerHectare: { urea: 25, tsp: 62, mop: 30 },
      advice: ['mixSoil', 'applyEvenly', 'soilMoisture'],
      notes: ['soilTest', 'protectiveGear'],
    },
    tillering: {
      ratesKgPerHectare: { urea: 37, tsp: 25, mop: 25 },
      advice: ['topDressing', 'soilMoisture', 'timing'],
      notes: ['excessNitrogen', 'protectiveGear'],
    },
    panicleInitiation: {
      ratesKgPerHectare: { urea: 30, mop: 25 },
      advice: ['drainBefore', 'topDressing', 'avoidRain'],
      notes: ['excessNitrogen', 'protectiveGear'],
    },
    flowering: {
      ratesKgPerHectare: { mop: 12 },
      advice: ['applyEvenly', 'timing', 'avoidRain'],
      notes: ['floweringLimit', 'protectiveGear'],
    },
  },
};

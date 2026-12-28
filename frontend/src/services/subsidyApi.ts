export type SubsidyAreaUnit =
  | 'acres'
  | 'hectares';

export const FERTILIZER_SUBSIDY_SCHEME = {
  id: 'maha-2026-2027',

  season: '2026/27 Maha',

  ratePerHectare: 30000,

  maximumHectares: 2,

  currency: 'LKR',

  decisionDate: '2026-10-05',

  sourceUrl:
    'https://www.cabinetoffice.gov.lk/cab/index.php?Itemid=49&dID=14251&id=16&lang=en&option=com_content&view=article',
} as const;

export interface SubsidyEstimate {
  cultivationHectares: number;

  estimatedEligibleHectares: number;

  amount: number;

  capped: boolean;
}

export function calculateSubsidy(
  area: number,
  unit: SubsidyAreaUnit,
): SubsidyEstimate | null {
  if (!Number.isFinite(area) || area <= 0) {
    return null;
  }

  const cultivationHectares =
    unit === 'acres'
      ? area * 0.40468564224
      : area;

  const estimatedEligibleHectares =
    Math.min(
      cultivationHectares,
      FERTILIZER_SUBSIDY_SCHEME.maximumHectares,
    );

  const amount = Math.round(
    estimatedEligibleHectares *
      FERTILIZER_SUBSIDY_SCHEME.ratePerHectare,
  );

  return {
    cultivationHectares,

    estimatedEligibleHectares,

    amount,

    capped:
      cultivationHectares >
      FERTILIZER_SUBSIDY_SCHEME.maximumHectares,
  };
}

export function formatSubsidyAmount(
  amount: number,
): string {
  return `Rs. ${amount.toLocaleString('en-LK')}`;
}
import type { IconName } from '@/components/common/icons';
import { colors } from '@/theme';
import type { DiseaseSeverity } from '@/types';

export const SEVERITY_STYLES: Record<DiseaseSeverity, { color: string; icon: IconName }> = {
  low: { color: colors.success, icon: 'checkmark-circle' },
  moderate: { color: colors.warning, icon: 'warning' },
  high: { color: colors.error, icon: 'alert-circle' },
};

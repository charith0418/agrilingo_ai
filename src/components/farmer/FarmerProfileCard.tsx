import Ionicons from '@expo/vector-icons/Ionicons';
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppCard } from '@/components/common/AppCard';
import { AppText } from '@/components/common/AppText';
import { InfoRow } from '@/components/common/InfoRow';
import { getDistrictName } from '@/constants/districts';
import { useTranslation } from '@/context/LanguageContext';
import { colors, radius, spacing } from '@/theme';
import type { FarmerProfile } from '@/types';
import { formatDate, getInitials } from '@/utils/format';
import { formatNumber } from '@/utils/units';

interface FarmerProfileCardProps {
  profile: FarmerProfile;
}

const AVATAR_SIZE = 88;

export const FarmerProfileCard = memo(function FarmerProfileCard({ profile }: FarmerProfileCardProps) {
  const { t, language } = useTranslation();
  const district = getDistrictName(profile.district, language);
  const registered = profile.status === 'registered';

  return (
    <View style={styles.wrapper}>
      <AppCard variant="tinted" style={styles.identity}>
        <View style={styles.avatar} accessibilityLabel={profile.fullName}>
          <AppText variant="title" color={colors.surface}>
            {getInitials(profile.fullName)}
          </AppText>
        </View>
        <AppText variant="title" align="center">
          {profile.fullName}
        </AppText>
        <View style={styles.badge}>
          <Ionicons
            name={registered ? 'checkmark-circle' : 'time-outline'}
            size={16}
            color={registered ? colors.success : colors.warning}
          />
          <AppText variant="small" color={colors.text}>
            {registered ? t('profile.registeredFarmer') : t('profile.pendingFarmer')}
          </AppText>
        </View>
      </AppCard>

      <AppCard>
        <InfoRow icon="location-outline" label={t('profile.location')} value={`${profile.location}, ${district}`} />
        <InfoRow
          icon="resize-outline"
          label={t('profile.cultivationArea')}
          value={`${formatNumber(profile.cultivationArea)} ${t(`units.${profile.areaUnit}`)}`}
        />
        <InfoRow icon="leaf-outline" label={t('profile.variety')} value={profile.paddyVariety} />
        <InfoRow
          icon="partly-sunny-outline"
          label={t('profile.season')}
          value={`${t(`seasons.${profile.season}`)} · ${t(`irrigation.${profile.irrigation}`)}`}
        />
        <InfoRow icon="call-outline" label={t('profile.contact')} value={profile.contact} />
        <InfoRow icon="calendar-outline" label={t('profile.memberSince')} value={formatDate(profile.memberSince, language)} />
      </AppCard>
    </View>
  );
});

const styles = StyleSheet.create({
  wrapper: { gap: spacing.lg },
  identity: { alignItems: 'center', gap: spacing.sm },
  avatar: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
  },
});

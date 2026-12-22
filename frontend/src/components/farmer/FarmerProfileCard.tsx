import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppCard } from '@/components/common/AppCard';
import { AppText } from '@/components/common/AppText';
import { InfoRow } from '@/components/common/InfoRow';
import { getDistrictName } from '@/constants/districts';
import { images } from '@/constants/images';
import { useTranslation } from '@/context/LanguageContext';
import { colors, radius, spacing } from '@/theme';
import type { FarmerProfile } from '@/types';
import { formatDate } from '@/utils/format';
import { formatNumber } from '@/utils/units';

interface FarmerProfileCardProps {
  profile: FarmerProfile;
}

const AVATAR_SIZE = 112;

export const FarmerProfileCard = memo(function FarmerProfileCard({ profile }: FarmerProfileCardProps) {
  const { t, language } = useTranslation();
  const registered = profile.status === 'registered';

  return (
    <View style={styles.wrapper}>
      <View style={styles.identity}>
        <Ionicons name="leaf" size={64} color={colors.primaryLight} style={styles.leafTop} />
        <Ionicons name="leaf" size={44} color={colors.primaryLight} style={styles.leafBottom} />
        <Image source={images.farmerAvatar} style={styles.avatar} contentFit="cover" accessible={false} />
        <View style={styles.identityText}>
          <AppText variant="title">{profile.fullName}</AppText>
          <View style={styles.badge}>
            <Ionicons
              name={registered ? 'person' : 'time'}
              size={16}
              color={registered ? colors.secondary : colors.warning}
            />
            <AppText variant="small" style={styles.badgeText}>
              {registered ? t('profile.registeredFarmer') : t('profile.pendingFarmer')}
            </AppText>
          </View>
        </View>
      </View>

      <AppCard elevated style={styles.card}>
        <InfoRow icon="id-card" label={t('profile.farmerId')} value={profile.id} />
        <InfoRow icon="map" label={t('register.district')} value={getDistrictName(profile.district, language)} />
        <InfoRow icon="location" label={t('profile.location')} value={profile.location} />
        <InfoRow icon="leaf" label={t('profile.mainCrop')} value={`${t('common.paddy')} (${profile.paddyVariety})`} />
        <InfoRow
          icon="grid"
          label={t('profile.cultivationArea')}
          value={`${formatNumber(profile.cultivationArea)} ${t(`units.${profile.areaUnit}`)}`}
        />
        <InfoRow
          icon="partly-sunny"
          label={t('profile.season')}
          value={`${t(`seasons.${profile.season}`)} · ${t(`irrigation.${profile.irrigation}`)}`}
        />
        <InfoRow
          icon={profile.contact.includes('@') ? 'mail' : 'call'}
          label={t('profile.contact')}
          value={profile.contact}
        />
        <InfoRow
          icon="calendar"
          label={t('profile.memberSince')}
          value={formatDate(profile.memberSince, language)}
          last
        />
      </AppCard>
    </View>
  );
});

const styles = StyleSheet.create({
  wrapper: { gap: spacing.lg },
  identity: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, paddingVertical: spacing.sm },
  leafTop: { position: 'absolute', right: -spacing.sm, top: -spacing.md },
  leafBottom: { position: 'absolute', right: -spacing.md, bottom: -spacing.sm, transform: [{ rotate: '-50deg' }] },
  identityText: { flex: 1, gap: spacing.sm },
  avatar: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    borderWidth: 3,
    borderColor: colors.primaryLight,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.xs,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
  },
  badgeText: { flexShrink: 1 },
  card: { gap: 0, paddingVertical: spacing.xs },
});

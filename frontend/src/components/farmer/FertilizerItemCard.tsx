import {
  memo,
  useMemo,
} from 'react';

import {
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  useTranslation,
} from '@/context/LanguageContext';

import {
  useAppTheme,
  type ThemeColors,
} from '@/context/ThemeContext';

import type {
  FertilizerItem,
} from '@/types';

import {
  formatNumber,
} from '@/utils/units';

import {
  FERTILIZER_ART,
  FertilizerGlyph,
  useFertilizerCopy,
} from './FertilizerVisuals';

// ==========================================
// COMPONENT
// ==========================================

export const FertilizerItemCard = memo(

  function FertilizerItemCard({
    item,
  }: {
    item: FertilizerItem;
  }) {

    const { t } = useTranslation();

    const {
      colors: C,
    } = useAppTheme();

    const s = useMemo(
      () => styles(C),
      [C],
    );

    const tr = useFertilizerCopy();
    const name = item.type === 'zincSulphate'
      ? tr(['Zinc sulphate', 'සින්ක් සල්ෆේට්', 'துத்தநாக சல்பேட்'])
      : t(`fertilizer.types.${item.type}`);

    const quantity =
      `${formatNumber(item.quantityKg, 3)} ${t('units.kg')}`;

    return (

      <View
        style={s.row}
        accessible
        accessibilityLabel={
          `${name}: ${quantity}`
        }
      >

        {/* FERTILIZER GRAPHIC */}

        <FertilizerGlyph
          appearance={
            FERTILIZER_ART[item.type]
          }
          size={50}
        />

        {/* FERTILIZER DETAILS */}

        <View style={s.name}>

          <Text style={s.title}>
            {name}
          </Text>

          {item.type !== 'organic' && item.type !== 'zincSulphate' && (

            <Text style={s.caption}>

              {t('fertilizer.bags', {
                bags: formatNumber(
                  item.quantityKg / 50,
                  1,
                ),
              })}

            </Text>
          )}

        </View>

        {/* CALCULATED QUANTITY */}

        <Text style={s.quantity}>
          {quantity}
        </Text>

      </View>
    );
  },
);

// ==========================================
// STYLES
// ==========================================

const styles = (C: ThemeColors) =>
  StyleSheet.create({

    row: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 11,

      backgroundColor: C.surface,

      borderColor: C.border,
      borderWidth: 1,
      borderRadius: 15,

      padding: 12,
    },

    name: {
      flex: 1,
      minWidth: 75,
      gap: 4,
    },

    title: {
      color: C.text,
      fontSize: 15,
      fontWeight: '700',
    },

    caption: {
      color: C.textSecondary,
      fontSize: 12,
      lineHeight: 18,
    },

    quantity: {
      color: C.primary,
      fontSize: 20,
      fontWeight: '800',
      flexShrink: 1,
    },

  });
import React, {
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import Ionicons from '@expo/vector-icons/Ionicons';

import { useAppTheme } from '@/context/ThemeContext';

import {
  getFieldLocationSuggestions,
  searchTowns,
  type FieldLocation,
  type FieldPin,
} from '@/services/locationService';

import {
  useConsultationCopy,
} from './consultationCopy';

// ==========================================
// TYPES
// ==========================================

type LocationMethod =
  | 'gps'
  | 'search';

type Props = {
  value: FieldLocation;

  onChange: (
    value: FieldLocation
  ) => void;
};

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function BookingLocationPicker({
  value,
  onChange,
}: Props) {

  const { colors: C } =
    useAppTheme();

  const tr =
    useConsultationCopy();

  // ========================================
  // STATE
  // ========================================

  const [method, setMethod] =
    useState<LocationMethod | null>(
      value.pin
        ? 'gps'
        : value.town
          ? 'search'
          : null
    );

  const [query, setQuery] =
    useState('');

  const [loading, setLoading] =
    useState(false);

  const [detected, setDetected] =
    useState<string[]>([]);

  const [candidate, setCandidate] =
    useState<FieldPin | null>(null);

  const [gpsTown, setGpsTown] =
    useState('');

  const [error, setError] =
    useState<
      'denied' |
      'unavailable' |
      null
    >(null);

  const operation = useRef(0);

  const mounted = useRef(true);

  // ========================================
  // CLEANUP
  // ========================================

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;

      operation.current += 1;
    };
  }, []);

  // ========================================
  // FIND CURRENT GPS LOCATION
  // ========================================

  async function locate() {

    const currentOperation =
      ++operation.current;

    setMethod('gps');

    setLoading(true);

    setError(null);

    setCandidate(null);

    setDetected([]);

    setGpsTown('');

    setQuery('');

    try {

      const result =
        await getFieldLocationSuggestions();

      if (
        !mounted.current ||
        currentOperation !==
          operation.current
      ) {
        return;
      }

      if (result.status !== 'ok') {

        setError(result.status);

        return;
      }

      setCandidate(result.pin);

      setDetected(
        result.suggestions
      );

      setGpsTown(
        result.suggestions[0] ??
        ''
      );

    } catch {

      if (
        mounted.current &&
        currentOperation ===
          operation.current
      ) {
        setError('unavailable');
      }

    } finally {

      if (
        mounted.current &&
        currentOperation ===
          operation.current
      ) {
        setLoading(false);
      }
    }
  }

  // ========================================
  // USE TOWN SEARCH
  // ========================================

  function openSearch() {

    // Ignore an outdated GPS request.

    operation.current += 1;

    setMethod('search');

    setLoading(false);

    setError(null);

    setCandidate(null);

    setDetected([]);

    setGpsTown('');

    setQuery('');
  }

  // ========================================
  // LOCATION SUGGESTIONS
  // ========================================

  const options = searchTowns(
    query,

    method === 'gps'
      ? detected
      : []
  );

  const canUseCustom =
    query.trim().length > 0 &&

    !options.some(option =>
      option.label
        .trim()
        .toLowerCase() ===
      query
        .trim()
        .toLowerCase()
    );

  // ========================================
  // SELECT TOWN
  // ========================================

  function selectTown(
    town: string
  ) {

    const selected =
      town.trim();

    if (!selected) {
      return;
    }

    if (
      method === 'gps' &&
      candidate
    ) {

      // Confirm town separately before
      // saving the GPS coordinates.

      setGpsTown(selected);

    } else {

      // Town-only request.
      // This is not an exact field position.

      onChange({
        town: selected,
        pin: null,
      });
    }

    setQuery('');
  }

  // ========================================
  // CONFIRM GPS COORDINATES
  // ========================================

  function confirmGPS() {

    if (
      !candidate ||
      !gpsTown.trim()
    ) {
      return;
    }

    onChange({
      town: gpsTown.trim(),

      pin: candidate,
    });

    setCandidate(null);

    setDetected([]);

    setQuery('');
  }

  // ========================================
  // MAIN INTERFACE
  // ========================================

  return (

    <View style={styles.container}>

      {/* ==================================
          CURRENT GPS OPTION
      ================================== */}

      <Pressable

        accessibilityRole="radio"

        accessibilityState={{
          checked: method === 'gps',
          disabled: loading,
        }}

        disabled={loading}

        onPress={() => {
          if (
            method !== 'gps' ||
            !value.pin
          ) {
            void locate();
          }
        }}

        style={[
          styles.methodCard,
          {
            backgroundColor:
              method === 'gps'
                ? C.primaryLight
                : C.surface,

            borderColor:
              method === 'gps'
                ? C.primary
                : C.border,
          },
        ]}

      >

        <View
          style={[
            styles.methodIcon,
            {
              backgroundColor:
                C.primaryLight,
            },
          ]}
        >
          <Ionicons
            name="locate-outline"
            size={26}
            color={C.primary}
          />
        </View>

        <View style={styles.methodContent}>

          <Text
            style={[
              styles.methodTitle,
              {
                color: C.text,
              },
            ]}
          >
            {tr([
              "I'm at my field",

              'මම කුඹුරේ සිටිමි',

              'நான் வயலில் இருக்கிறேன்',
            ])}
          </Text>

          <Text
            style={[
              styles.description,
              {
                color:
                  C.textSecondary,
              },
            ]}
          >
            {tr([
              'Use my current GPS location',

              'දැනට සිටින ස්ථානය ලබාගන්න',

              'தற்போதைய GPS இடத்தைப் பயன்படுத்து',
            ])}
          </Text>

        </View>

        <Ionicons
          name={
            method === 'gps'
              ? 'radio-button-on'
              : 'radio-button-off'
          }

          size={22}

          color={C.primary}
        />

      </Pressable>

      {/* ==================================
          SEARCH OPTION
      ================================== */}

      <Pressable

        accessibilityRole="radio"

        accessibilityState={{
          checked:
            method === 'search',
        }}

        onPress={openSearch}

        style={[
          styles.methodCard,
          {
            backgroundColor:
              method === 'search'
                ? C.primaryLight
                : C.surface,

            borderColor:
              method === 'search'
                ? C.primary
                : C.border,
          },
        ]}

      >

        <View
          style={[
            styles.methodIcon,
            {
              backgroundColor:
                C.primaryLight,
            },
          ]}
        >

          <Ionicons
            name="location-outline"
            size={26}
            color={C.primary}
          />

        </View>

        <View style={styles.methodContent}>

          <Text
            style={[
              styles.methodTitle,
              {
                color: C.text,
              },
            ]}
          >
            {tr([
              "I'm somewhere else",

              'මම වෙනත් ස්ථානයක සිටිමි',

              'நான் வேறு இடத்தில் இருக்கிறேன்',
            ])}
          </Text>

          <Text
            style={[
              styles.description,
              {
                color:
                  C.textSecondary,
              },
            ]}
          >
            {tr([
              'Search my town or village',

              'මගේ නගරය හෝ ගම සොයන්න',

              'எனது ஊர் அல்லது கிராமத்தைத் தேடு',
            ])}
          </Text>

        </View>

        <Ionicons
          name={
            method === 'search'
              ? 'radio-button-on'
              : 'radio-button-off'
          }

          size={22}

          color={C.primary}
        />

      </Pressable>

      {/* ==================================
          GPS LOADING
      ================================== */}

      {loading && (

        <View style={styles.loading}>

          <ActivityIndicator
            size="small"
            color={C.primary}
          />

          <Text
            accessibilityLiveRegion="polite"
            style={{
              color: C.textSecondary,

              fontSize: 13,
            }}
          >
            {tr([
              'Finding your location...',

              'ඔබේ ස්ථානය සොයමින්...',

              'உங்கள் இடம் தேடப்படுகிறது...',
            ])}
          </Text>

        </View>

      )}

      {/* ==================================
          GPS ERRORS
      ================================== */}

      {error && (

        <View
          style={[
            styles.information,
            {
              backgroundColor:
                C.surface,

              borderColor:
                C.border,
            },
          ]}
        >

          <Text
            style={[
              styles.description,
              {
                color:
                  C.textSecondary,
              },
            ]}
          >
            {error === 'denied'

              ? tr([
                  'Location permission is required. You can search for your town instead.',

                  'ස්ථාන අවසරය ලබාදී නැත. ඒ වෙනුවට ඔබේ නගරය සොයන්න.',

                  'இட அனுமதி தேவை. அதற்கு பதிலாக உங்கள் ஊரைத் தேடலாம்.',
                ])

              : tr([
                  'GPS is unavailable. Try again or search for your town.',

                  'GPS ලබාගත නොහැක. නැවත උත්සාහ කරන්න හෝ නගරය සොයන්න.',

                  'GPS கிடைக்கவில்லை. மீண்டும் முயற்சிக்கவும் அல்லது ஊரைத் தேடவும்.',
                ])}

          </Text>

          <Pressable
            onPress={() => {
              void locate();
            }}
            accessibilityRole="button"
          >

            <Text
              style={[
                styles.link,
                {
                  color: C.primary,
                },
              ]}
            >
              {tr([
                'Try again',

                'නැවත උත්සාහ කරන්න',

                'மீண்டும் முயற்சிக்கவும்',
              ])}
            </Text>

          </Pressable>

        </View>

      )}

      {/* ==================================
          GPS RESULT
      ================================== */}

      {method === 'gps' &&
        candidate && (

          <View
            style={[
              styles.information,
              {
                backgroundColor:
                  C.primaryLight,

                borderColor:
                  C.border,
              },
            ]}
          >

            <Text
              style={[
                styles.methodTitle,
                {
                  color: C.primary,
                },
              ]}
            >
              {tr([
                'GPS location found',

                'GPS ස්ථානය හමු විය',

                'GPS இடம் கண்டறியப்பட்டது',
              ])}
            </Text>

            <Text
              style={[
                styles.description,
                {
                  color:
                    C.textSecondary,
                },
              ]}
            >
              {tr([
                'Check the town name below and confirm that you are at your paddy field.',

                'පහත නගරය පරීක්ෂා කර ඔබ කුඹුරේ සිටින බව තහවුරු කරන්න.',

                'கீழுள்ள ஊரைச் சரிபார்த்து நீங்கள் வயலில் இருப்பதை உறுதிப்படுத்துங்கள்.',
              ])}
            </Text>

            {gpsTown !== '' && (

              <Text
                style={[
                  styles.methodTitle,
                  {
                    color: C.text,
                  },
                ]}
              >
                {gpsTown}
              </Text>

            )}

            {candidate.accuracy !==
              null && (

              <Text
                style={[
                  styles.description,
                  {
                    color:
                      C.textSecondary,
                  },
                ]}
              >

                {tr([
                  'GPS accuracy estimate',

                  'GPS නිරවද්‍යතා ඇස්තමේන්තුව',

                  'GPS துல்லியக் கணிப்பு',
                ])}

                {': ±'}

                {Math.round(
                  candidate.accuracy
                )}

                {' m'}

              </Text>

            )}

          </View>

        )}

      {/* ==================================
          SEARCH INPUT
      ================================== */}

      {(method === 'search' ||
        (
          method === 'gps' &&
          candidate !== null
        )) && (

        <View
          style={[
            styles.searchContainer,
            {
              backgroundColor:
                C.background,

              borderColor:
                C.border,
            },
          ]}
        >

          <Ionicons
            name="search-outline"
            size={22}
            color={C.textSecondary}
          />

          <TextInput

            value={query}

            onChangeText={text => {
              setQuery(text);

              if (method === 'gps') {
                setGpsTown('');
              }
            }}

            placeholder={tr([
              'Type your town or village',

              'ඔබේ නගරය හෝ ගම ඇතුළත් කරන්න',

              'உங்கள் ஊர் அல்லது கிராமத்தை உள்ளிடுங்கள்',
            ])}

            placeholderTextColor={
              C.textSecondary
            }

            style={[
              styles.searchInput,
              {
                color: C.text,
              },
            ]}

            autoCorrect={false}

          />

          {query !== '' && (

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={tr([
                'Clear search',
                'සෙවීම ඉවත් කරන්න',
                'தேடலை அழி',
              ])}
              onPress={() => {
                setQuery('');

                if (method === 'gps') {
                  setGpsTown('');
                }
              }}
            >

              <Ionicons
                name="close-circle"
                size={20}
                color={
                  C.textSecondary
                }
              />

            </Pressable>

          )}

        </View>

      )}

      {/* ==================================
          TOWN SUGGESTIONS
      ================================== */}

      {options.length > 0 &&
        (
          method === 'search' ||
          (
            method === 'gps' &&
            candidate !== null
          )
        ) && (

          <View
            style={[
              styles.results,
              {
                backgroundColor:
                  C.surface,

                borderColor:
                  C.border,
              },
            ]}
          >

            {options.map(option => (

              <Pressable

                key={option.label}

                accessibilityRole="button"

                onPress={() =>
                  selectTown(
                    option.label
                  )
                }

                style={[
                  styles.resultRow,
                  {
                    borderBottomColor:
                      C.border,
                  },
                ]}

              >

                <Ionicons
                  name="location-outline"
                  size={22}
                  color={C.primary}
                />

                <Text
                  style={[
                    styles.resultName,
                    {
                      color: C.text,
                    },
                  ]}
                >
                  {option.label}
                </Text>

                <Ionicons
                  name="chevron-forward"
                  size={17}
                  color={
                    C.textSecondary
                  }
                />

              </Pressable>

            ))}

          </View>

        )}

      {/* ==================================
          USE MANUALLY ENTERED TOWN
      ================================== */}

      {canUseCustom && (
        <Pressable

          accessibilityRole="button"

          onPress={() =>
            selectTown(query)
          }

          style={[
            styles.customButton,
            {
              backgroundColor:
                C.primaryLight,
            },
          ]}

        >

          <Ionicons
            name="add-circle-outline"
            size={21}
            color={C.primary}
          />

          <Text
            style={[
              styles.resultName,
              {
                color: C.primary,
              },
            ]}
          >

            {tr([
              'Use',

              'භාවිත කරන්න',

              'பயன்படுத்து',
            ])}

            {': '}

            {query.trim()}

          </Text>

        </Pressable>
      )}

      {/* ==================================
          GPS CONFIRM BUTTON
      ================================== */}

      {method === 'gps' &&
        candidate && (

          <Pressable
            disabled={!gpsTown.trim()}

            accessibilityRole="button"

            accessibilityState={{
              disabled:
                !gpsTown.trim(),
            }}

            onPress={confirmGPS}

            style={[
              styles.confirmButton,
              {
                backgroundColor:
                  C.header,

                opacity:
                  gpsTown.trim()
                    ? 1
                    : 0.45,
              },
            ]}
          >

            <Ionicons
              name="checkmark-circle-outline"
              size={22}
              color={C.onHeader}
            />

            <Text
              style={[
                styles.confirmText,
                {
                  color: C.onHeader,
                },
              ]}
            >

              {tr([
                'Confirm my field location',

                'කුඹුරේ ස්ථානය තහවුරු කරන්න',

                'வயல் இடத்தை உறுதிப்படுத்தவும்',
              ])}

            </Text>

          </Pressable>

        )}

      {/* ==================================
          SAVED LOCATION
      ================================== */}

      {value.town.trim() !== '' && (

        <View
          style={[
            styles.savedCard,
            {
              backgroundColor:
                C.primaryLight,

              borderColor:
                C.border,
            },
          ]}
        >

          <Ionicons

            name={
              value.pin
                ? 'checkmark-circle'
                : 'location-outline'
            }

            size={26}

            color={C.primary}
          />

          <View style={styles.methodContent}>

            <Text
              style={[
                styles.description,
                {
                  color: C.primary,
                },
              ]}
            >

              {value.pin

                ? tr([
                    'Field location confirmed',

                    'කුඹුරේ ස්ථානය තහවුරු කර ඇත',

                    'வயல் இடம் உறுதிப்படுத்தப்பட்டது',
                  ])

                : tr([
                    'Town selected',

                    'නගරය තෝරා ඇත',

                    'ஊர் தேர்ந்தெடுக்கப்பட்டது',
                  ])}

            </Text>

            <Text
              style={[
                styles.savedTown,
                {
                  color: C.text,
                },
              ]}
            >
              {value.town}
            </Text>

            {!value.pin && (

              <Text
                style={[
                  styles.description,
                  {
                    color:
                      C.textSecondary,
                  },
                ]}
              >

                {tr([
                  'Exact field location must be confirmed before the visit.',

                  'පැමිණීමට පෙර කුඹුරේ නිවැරදි ස්ථානය තහවුරු කළ යුතුය.',

                  'வருகைக்கு முன் வயலின் சரியான இடத்தை உறுதிப்படுத்த வேண்டும்.',
                ])}

              </Text>

            )}

            {value.pin && (

              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  void locate();
                }}
                disabled={loading}
              >

                <Text
                  style={[
                    styles.link,
                    {
                      color: C.primary,
                    },
                  ]}
                >

                  {tr([
                    'Update GPS location',

                    'GPS ස්ථානය යාවත්කාලීන කරන්න',

                    'GPS இடத்தைப் புதுப்பிக்கவும்',
                  ])}

                </Text>

              </Pressable>

            )}

          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={tr([
              'Remove selected location',
              'තෝරාගත් ස්ථානය ඉවත් කරන්න',
              'தேர்ந்தெடுத்த இடத்தை அகற்று',
            ])}
            onPress={() => {

              operation.current += 1;

              setLoading(false);

              setCandidate(null);

              setDetected([]);

              setGpsTown('');

              setQuery('');

              setError(null);

              setMethod(null);

              onChange({
                town: '',

                pin: null,
              });

            }}
          >

            <Ionicons
              name="close-circle-outline"
              size={23}
              color={C.primary}
            />

          </Pressable>

        </View>

      )}

    </View>

  );
}

// ==========================================
// STYLES
// ==========================================

const styles = StyleSheet.create({

  container: {
    width: '100%',

    gap: 13,
  },

  methodCard: {
    flexDirection: 'row',

    alignItems: 'center',

    gap: 11,

    borderWidth: 1,

    borderRadius: 15,

    padding: 13,
  },

  methodIcon: {
    width: 48,

    height: 48,

    borderRadius: 13,

    alignItems: 'center',

    justifyContent: 'center',
  },

  methodContent: {
    flex: 1,

    gap: 5,
  },

  methodTitle: {
    fontSize: 15,

    fontWeight: '800',

    lineHeight: 23,
  },

  description: {
    fontSize: 12,

    lineHeight: 19,
  },

  loading: {
    alignItems: 'center',

    justifyContent: 'center',

    gap: 10,

    paddingVertical: 18,
  },

  information: {
    padding: 14,

    borderRadius: 13,

    borderWidth: 1,

    gap: 9,
  },

  searchContainer: {
    flexDirection: 'row',

    alignItems: 'center',

    minHeight: 52,

    paddingHorizontal: 12,

    borderWidth: 1,

    borderRadius: 13,

    gap: 9,
  },

  searchInput: {
    flex: 1,

    fontSize: 14,

    minHeight: 50,
  },

  results: {
    borderWidth: 1,

    borderRadius: 13,

    overflow: 'hidden',
  },

  resultRow: {
    minHeight: 50,

    flexDirection: 'row',

    alignItems: 'center',

    paddingHorizontal: 12,

    paddingVertical: 9,

    gap: 10,

    borderBottomWidth:
      StyleSheet.hairlineWidth,
  },

  resultName: {
    flex: 1,

    fontSize: 14,

    fontWeight: '600',

    lineHeight: 21,
  },

  customButton: {
    flexDirection: 'row',

    alignItems: 'center',

    padding: 13,

    gap: 9,

    borderRadius: 12,
  },

  confirmButton: {
    minHeight: 50,

    flexDirection: 'row',

    alignItems: 'center',

    justifyContent: 'center',

    padding: 13,

    gap: 8,

    borderRadius: 13,
  },

  confirmText: {
    flexShrink: 1,

    fontSize: 14,

    fontWeight: '700',

    textAlign: 'center',
  },

  savedCard: {
    flexDirection: 'row',

    alignItems: 'flex-start',

    padding: 15,

    borderRadius: 14,

    borderWidth: 1,

    gap: 11,
  },

  savedTown: {
    fontSize: 17,

    fontWeight: '800',
  },

  link: {
    fontSize: 13,

    fontWeight: '700',
  },

});

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ImageBackground,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';

// ඔයා දැනට එවපු HomeScreen code එක මෙතැන තියෙන්න ඕනේ

type IconName = keyof typeof Ionicons.glyphMap;

const options: {
  title: string;
  description: string;
  icon: IconName;
  public: boolean;
}[] = [
  {
    title: 'Field Assessment (AI)',
    description: 'Analyse crop problems (Public)',
    icon: 'camera-outline',
    public: true,
  },
  {
    title: 'Find Volunteer',
    description: 'Consult or get field support (Sign in required)',
    icon: 'people-outline',
    public: false,
  },
  {
    title: 'Book Field Visit',
    description: 'Schedule a volunteer field visit (Sign in required)',
    icon: 'calendar-outline',
    public: false,
  },
  {
    title: 'My Request',
    description: 'Track consultation, visits and case updates (Sign in required)',
    icon: 'document-text-outline',
    public: false,
  },
];

export default function HomeScreen() {
  const handlePress = (isPublic: boolean, title: string) => {
    if (isPublic) {
      router.push('/field-assessment');
    } else {
      Alert.alert(
        'Sign in Required',
        `Please sign in to access ${title}.`
      );
    }
  };

  return (
    <ImageBackground
      source={require('../assets/paddy-field.jpg')}
      style={styles.background}
      resizeMode="cover"
    >
      <View style={styles.overlay}>
        <ScrollView contentContainerStyle={styles.container}>

          {/* Header */}
          <View style={styles.header}>
            <View style={styles.logoSection}>
              <View style={styles.logo}>
                <Ionicons name="leaf" size={30} color="#FFFFFF" />
              </View>

              <View>
                <Text style={styles.appTitle}>GOVI SAVIYA AI</Text>
                <Text style={styles.appSubtitle}>SMART AGRICULTURE</Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.bellButton}
              onPress={() => Alert.alert('Notifications', 'No new notifications.')}
            >
              <Ionicons name="notifications-outline" size={26} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          {/* Section title */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              Field Assessment and Volunteers
            </Text>
            <Text style={styles.sectionSubtitle}>
              Choose a service to get started
            </Text>
          </View>

          {/* Four square cards */}
          <View style={styles.cardContainer}>
            {options.map((item, index) => (
              <TouchableOpacity
                key={index}
                style={styles.card}
                activeOpacity={0.85}
                onPress={() => handlePress(item.public, item.title)}
              >
                <View style={styles.iconCircle}>
                  <Ionicons
                    name={item.icon}
                    size={36}
                    color="#247A35"
                  />
                </View>

                <Text style={styles.cardTitle}>{item.title}</Text>

                <Text style={styles.cardDescription}>
                  {item.description}
                </Text>

                <View style={styles.arrow}>
                  <Ionicons
                    name="arrow-forward-circle"
                    size={24}
                    color="#247A35"
                  />
                </View>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.footer}>
            Empowering Farmers with AI Technology
          </Text>

        </ScrollView>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 30, 10, 0.55)',
  },
  container: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 25,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 35,
  },
  logoSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  logo: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: '#27843A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  appTitle: {
    color: '#FFFFFF',
    fontSize: 23,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  appSubtitle: {
    color: '#D8F2D5',
    fontSize: 10,
    letterSpacing: 2,
    marginTop: 4,
  },
  bellButton: {
    width: 45,
    height: 45,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 23,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  sectionSubtitle: {
    color: '#E0F0DC',
    fontSize: 13,
    marginTop: 7,
  },
  cardContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 16,
  },
  card: {
    width: '47%',
    aspectRatio: 0.88,
    backgroundColor: '#F7FFF3',
    borderRadius: 20,
    padding: 14,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
  },
  iconCircle: {
    width: 65,
    height: 65,
    borderRadius: 33,
    backgroundColor: '#DDF2D8',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  cardTitle: {
    color: '#205E2C',
    fontSize: 15,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
  },
  cardDescription: {
    color: '#536653',
    fontSize: 11,
    lineHeight: 16,
    textAlign: 'center',
  },
  arrow: {
    marginTop: 10,
  },
  footer: {
    color: '#FFFFFF',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 28,
  },
});


import {
    Alert,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const features = [
  {
    icon: '🌾',
    title: 'Field Assessment',
    subtitle: 'Multi-photo field checking',
    color: '#397C36',
  },
  {
    icon: '👨‍🌾',
    title: 'Volunteer Directory',
    subtitle: 'Find agricultural volunteers',
    color: '#527C35',
  },
  {
    icon: '💬',
    title: 'Consultation',
    subtitle: 'Get expert agricultural advice',
    color: '#397B64',
  },
  {
    icon: '📍',
    title: 'Field Visit',
    subtitle: 'Request a field visit',
    color: '#718C32',
  },
  {
    icon: '📋',
    title: 'My Requests',
    subtitle: 'Check request status',
    color: '#347C54',
  },
  {
    icon: '📊',
    title: 'Case Review',
    subtitle: 'Review volunteer cases',
    color: '#497A3B',
  },
];

const responsibilities = [
  'Field Assessment (Multi-photo)',
  'Volunteer Directory & Profiles',
  'Consultation & Visit Requests',
  'Volunteer Case Review Dashboard',
];

export default function VolunteerDashboardScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar
        barStyle="light-content"
        backgroundColor="#062F20"
      />

      <ScrollView showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.appName}>🌿 Govi Saviya AI</Text>
            <Text style={styles.appSubtitle}>
              Smart Paddy Assistant
            </Text>
          </View>

          <TouchableOpacity
            style={styles.notification}
            onPress={() =>
              Alert.alert('Notifications', 'No new notifications')
            }
          >
            <Text style={{ fontSize: 23 }}>🔔</Text>
          </TouchableOpacity>
        </View>

        {/* Profile Banner */}
        <View style={styles.banner}>
          <Text style={styles.bannerSmall}>FIELD & VOLUNTEER SUPPORT</Text>
          <Text style={styles.bannerTitle}>
            Welcome, DINITHI!
          </Text>
          <Text style={styles.bannerDescription}>
            Supporting farmers through field assessments
            and agricultural volunteer services.
          </Text>
          <Text style={styles.bannerIcon}>🌾🌱</Text>
        </View>

        {/* Profile */}
        <View style={styles.profileCard}>
          <View style={styles.profileIcon}>
            <Text style={{ fontSize: 35 }}>👩‍🌾</Text>
          </View>

          <View style={{ flex: 1 }}>
            <Text style={styles.profileName}>DINITHI</Text>
            <Text style={styles.profileRole}>
              Field & Volunteer Support
            </Text>
            <Text style={styles.activeText}>
              ● Active Team Member
            </Text>
          </View>
        </View>

        {/* Features */}
        <Text style={styles.sectionTitle}>
          Field & Volunteer Services
        </Text>

        <View style={styles.grid}>
          {features.map((item, index) => (
            <TouchableOpacity
              key={index}
              activeOpacity={0.8}
              style={[
                styles.featureCard,
                { backgroundColor: item.color },
              ]}
              onPress={() =>
                Alert.alert(
                  item.title,
                  'This feature will be developed in the next step.'
                )
              }
            >
              <Text style={styles.featureIcon}>
                {item.icon}
              </Text>

              <Text style={styles.featureTitle}>
                {item.title}
              </Text>

              <Text style={styles.featureSubtitle}>
                {item.subtitle}
              </Text>

              <Text style={styles.arrow}>→</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Responsibilities */}
        <View style={styles.responsibilityCard}>
          <Text style={styles.responsibilityTitle}>
            💻 My Responsibilities
          </Text>

          {responsibilities.map((item, index) => (
            <View key={index} style={styles.responsibilityRow}>
              <Text style={styles.check}>✓</Text>
              <Text style={styles.responsibilityText}>
                {item}
              </Text>
            </View>
          ))}
        </View>

        {/* Footer */}
        <Text style={styles.footer}>
          Govi Saviya AI • Smart Paddy Assistant
        </Text>

      </ScrollView>

      {/* Bottom Navigation */}
      <View style={styles.bottomNav}>
        {[
          ['🏠', 'Home'],
          ['🌱', 'Assessment'],
          ['👨‍🌾', 'Volunteers'],
          ['👤', 'Profile'],
        ].map(([icon, title]) => (
          <TouchableOpacity
            key={title}
            style={styles.navItem}
            onPress={() =>
              Alert.alert(title, 'Navigation will be connected soon.')
            }
          >
            <Text style={{ fontSize: 21 }}>{icon}</Text>
            <Text style={styles.navText}>{title}</Text>
          </TouchableOpacity>
        ))}
      </View>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#062F20',
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 18,
  },

  appName: {
    color: '#B9FF38',
    fontSize: 23,
    fontWeight: 'bold',
    fontFamily: 'serif',
  },

  appSubtitle: {
    color: '#C5D9C9',
    fontSize: 12,
    fontFamily: 'serif',
  },

  notification: {
    backgroundColor: '#174A32',
    padding: 10,
    borderRadius: 15,
  },

  banner: {
    marginHorizontal: 16,
    backgroundColor: '#145438',
    borderRadius: 22,
    padding: 22,
    minHeight: 175,
    borderWidth: 1,
    borderColor: '#5B9A45',
  },

  bannerSmall: {
    color: '#C6FF54',
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 1.5,
  },

  bannerTitle: {
    color: '#FFFFFF',
    fontSize: 27,
    fontWeight: 'bold',
    fontFamily: 'serif',
    marginTop: 13,
  },

  bannerDescription: {
    color: '#D8E9D8',
    fontSize: 13,
    lineHeight: 20,
    marginTop: 8,
    maxWidth: '85%',
    fontFamily: 'serif',
  },

  bannerIcon: {
    position: 'absolute',
    right: 15,
    bottom: 15,
    fontSize: 35,
  },

  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: 16,
    padding: 15,
    borderRadius: 18,
    backgroundColor: '#10442D',
    borderWidth: 1,
    borderColor: '#477D3C',
  },

  profileIcon: {
    width: 65,
    height: 65,
    borderRadius: 35,
    backgroundColor: '#B8F33D',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },

  profileName: {
    color: '#FFFFFF',
    fontSize: 21,
    fontWeight: 'bold',
    fontFamily: 'serif',
  },

  profileRole: {
    color: '#D0E7D0',
    fontSize: 13,
    marginTop: 3,
  },

  activeText: {
    color: '#B9FF38',
    fontSize: 11,
    marginTop: 7,
  },

  sectionTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
    fontFamily: 'serif',
    marginHorizontal: 18,
    marginBottom: 13,
  },

  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },

  featureCard: {
    width: '48%',
    minHeight: 155,
    borderRadius: 18,
    padding: 14,
    marginBottom: 13,
    borderWidth: 1,
    borderColor: '#86B957',
  },

  featureIcon: {
    fontSize: 30,
    marginBottom: 10,
  },

  featureTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
    fontFamily: 'serif',
  },

  featureSubtitle: {
    color: '#E0EEDB',
    fontSize: 11,
    marginTop: 6,
    lineHeight: 16,
  },

  arrow: {
    color: '#C6FF48',
    fontSize: 20,
    textAlign: 'right',
    marginTop: 4,
  },

  responsibilityCard: {
    margin: 16,
    padding: 18,
    borderRadius: 18,
    backgroundColor: '#10442D',
    borderWidth: 1,
    borderColor: '#79A84B',
  },

  responsibilityTitle: {
    color: '#C5FF48',
    fontSize: 19,
    fontWeight: 'bold',
    fontFamily: 'serif',
    marginBottom: 15,
  },

  responsibilityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 13,
  },

  check: {
    color: '#B9FF38',
    fontSize: 21,
    fontWeight: 'bold',
    marginRight: 12,
  },

  responsibilityText: {
    color: '#FFFFFF',
    fontSize: 14,
    flex: 1,
    fontFamily: 'serif',
  },

  footer: {
    textAlign: 'center',
    color: '#AFC9B3',
    fontSize: 11,
    marginVertical: 20,
  },

  bottomNav: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: '#0D422B',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#477D3C',
  },

  navItem: {
    alignItems: 'center',
    gap: 3,
  },

  navText: {
    color: '#FFFFFF',
    fontSize: 10,
  },
});

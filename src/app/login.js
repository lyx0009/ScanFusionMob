import { router } from 'expo-router';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function Login() {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.brand}>ScanFusion</Text>
        <Text style={styles.title}>Welcome</Text>
        <Text style={styles.description}>
          The login form can be added here. For now, open the existing
          superadmin screen to preview the app.
        </Text>
        <TouchableOpacity
          accessibilityRole="button"
          style={styles.button}
          onPress={() => router.navigate('/superadmin/archive_superadmin')}
        >
          <Text style={styles.buttonText}>Open student archive</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F1F5FA',
    justifyContent: 'center',
    padding: 24,
  },
  content: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
  },
  brand: {
    color: '#2463EB',
    fontSize: 14,
    fontWeight: '700',
  },
  title: {
    color: '#172B49',
    fontSize: 28,
    fontWeight: '800',
    marginTop: 16,
  },
  description: {
    color: '#647A99',
    fontSize: 15,
    lineHeight: 22,
    marginTop: 8,
  },
  button: {
    alignItems: 'center',
    backgroundColor: '#2862E9',
    borderRadius: 12,
    marginTop: 24,
    padding: 14,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
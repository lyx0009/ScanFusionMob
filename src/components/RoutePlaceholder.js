import { router } from 'expo-router';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function RoutePlaceholder({ title, message }) {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.message}>{message}</Text>
        <TouchableOpacity
          accessibilityRole="button"
          style={styles.button}
          onPress={() => router.navigate('/superadmin/archive_superadmin')}
        >
          <Text style={styles.buttonText}>Back to student archive</Text>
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
    borderColor: '#DCE5EF',
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
  },
  title: {
    color: '#172B49',
    fontSize: 22,
    fontWeight: '800',
  },
  message: {
    color: '#647A99',
    fontSize: 15,
    lineHeight: 22,
    marginTop: 8,
  },
  button: {
    alignItems: 'center',
    backgroundColor: '#E8F0FF',
    borderRadius: 10,
    marginTop: 20,
    padding: 13,
  },
  buttonText: {
    color: '#2463EB',
    fontSize: 14,
    fontWeight: '700',
  },
});

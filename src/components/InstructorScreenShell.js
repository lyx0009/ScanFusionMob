import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from './InstructorUI';

/**
 * Screen title block for every instructor screen that is NOT the dashboard.
 *
 * Per the instructor Figma layout the branded ScanFusion top bar only belongs
 * to the dashboard (Home). The other panels use this title block (white header
 * sheet, eyebrow / title / subtitle) right below the status bar safe area,
 * followed by the tab switcher where the design has one.
 *
 * `onBack` adds a 48px back button for pushed screens (subject workspace,
 * notifications, profile, settings, archived syllabi).
 */
export function PageIntro({ eyebrow, title, subtitle, onBack, rightAction }) {
  const goBack = () => {
    if (onBack) {
      onBack();
      return;
    }
    if (router.canGoBack()) router.back();
  };
  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <View style={styles.bar}>
        {onBack ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={8}
            onPress={goBack}
            style={({ pressed }) => [styles.back, pressed && styles.pressed]}
          >
            <Ionicons name="chevron-back" size={22} color={colors.blue} />
          </Pressable>
        ) : null}
        <View style={styles.copy}>
          {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
          <Text style={styles.title} numberOfLines={2}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={styles.subtitle} numberOfLines={2}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {rightAction ? <View style={styles.rightAction}>{rightAction}</View> : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.78 },
  safeArea: { backgroundColor: colors.surface },
  bar: {
    minHeight: 80,
    paddingHorizontal: 20,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  back: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: colors.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  copy: { flex: 1, justifyContent: 'center', gap: 2 },
  eyebrow: {
    color: colors.blueDark,
    fontSize: 10,
    fontWeight: '700',
    lineHeight: 13,
    letterSpacing: 0.4,
  },
  title: { color: colors.text, fontSize: 27, fontWeight: '700', lineHeight: 35 },
  subtitle: { color: colors.muted, fontSize: 12, lineHeight: 16 },
  rightAction: { marginLeft: 8, alignSelf: 'center' },
});

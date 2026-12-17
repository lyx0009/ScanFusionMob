import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export const colors = {
  background: '#F1F5F9',
  surface: '#FFFFFF',
  text: '#1E293B',
  muted: '#475569',
  mutedStrong: '#64748B',
  border: '#E2E8F0',
  blue: '#2563EB',
  blueDark: '#1D4ED8',
  navy: '#142D60',
  blueSoft: '#EFF6FF',
  bluePlate: '#DBEAFE',
  gradientStart: '#17366F',
  gradientEnd: '#1D4ED8',
  purpleSoft: '#F3E8FF',
  purple: '#7E22CE',
  greenSoft: '#DCFCE7',
  green: '#166534',
  orangeSoft: '#FFEDD5',
  orange: '#9A3412',
  redSoft: '#FEE2E2',
  red: '#B91C1C',
  overlay: 'rgba(15, 23, 42, 0.45)',
};

export const radii = {
  card: 16,
  plate: 10,
  button: 12,
  input: 10,
  pill: 14,
  sheet: 20,
};

/* ------------------------------------------------------------------ */
/* Buttons                                                             */
/* ------------------------------------------------------------------ */

const BUTTON_STYLES = {
  primary: { bg: colors.blue, border: null, text: '#FFFFFF' },
  secondary: { bg: colors.blueSoft, border: null, text: colors.blueDark },
  text: { bg: 'transparent', border: null, text: colors.blueDark },
  destructive: { bg: colors.redSoft, border: null, text: colors.red },
  outline: { bg: colors.surface, border: colors.border, text: colors.text },
};

export function AppButton({
  label,
  onPress,
  variant = 'primary',
  icon,
  disabled = false,
  loading = false,
  fullWidth = false,
  compact = false,
  style,
  textStyle,
  accessibilityLabel,
}) {
  const palette = BUTTON_STYLES[variant] ?? BUTTON_STYLES.primary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: disabled || loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        compact && styles.buttonCompact,
        fullWidth && styles.buttonFullWidth,
        { backgroundColor: palette.bg },
        palette.border ? { borderWidth: 1, borderColor: palette.border } : null,
        (pressed || disabled) && styles.pressed,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={palette.text} />
      ) : (
        <>
          {icon ? (
            <Ionicons name={icon} size={16} color={palette.text} style={styles.buttonIcon} />
          ) : null}
          <Text style={[styles.buttonLabel, { color: palette.text }, textStyle]}>{label}</Text>
        </>
      )}
    </Pressable>
  );
}

/* ------------------------------------------------------------------ */
/* Surfaces                                                            */
/* ------------------------------------------------------------------ */

export function Card({ children, style, padded = true }) {
  return <View style={[styles.card, padded && styles.cardPadded, style]}>{children}</View>;
}

export function SectionHeader({ title, actionLabel, onAction, style }) {
  return (
    <View style={[styles.sectionHeader, style]}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {actionLabel ? (
        <AppButton label={actionLabel} variant="text" onPress={onAction} compact />
      ) : null}
    </View>
  );
}

export function IconPlate({ name, size = 36, tone = 'blue', radius = radii.plate, style }) {
  const tones = {
    blue: { bg: colors.blueSoft, color: colors.blue },
    purple: { bg: colors.purpleSoft, color: colors.purple },
    green: { bg: colors.greenSoft, color: colors.green },
    orange: { bg: colors.orangeSoft, color: colors.orange },
    red: { bg: colors.redSoft, color: colors.red },
    navy: { bg: colors.navy, color: '#FFFFFF' },
  };
  const palette = tones[tone] ?? tones.blue;
  return (
    <View
      style={[
        styles.iconPlate,
        { width: size, height: size, borderRadius: radius, backgroundColor: palette.bg },
        style,
      ]}
    >
      <Ionicons name={name} size={Math.round(size * 0.56)} color={palette.color} />
    </View>
  );
}

export function StatusBadge({ label, tone = 'blue', icon, style }) {
  const tones = {
    blue: { bg: colors.bluePlate, color: colors.blueDark },
    green: { bg: colors.greenSoft, color: colors.green },
    orange: { bg: colors.orangeSoft, color: colors.orange },
    red: { bg: colors.redSoft, color: colors.red },
    purple: { bg: colors.purpleSoft, color: colors.purple },
    neutral: { bg: '#E2E8F0', color: colors.muted },
  };
  const palette = tones[tone] ?? tones.blue;
  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }, style]}>
      {icon ? <Ionicons name={icon} size={13} color={palette.color} style={{ marginRight: 4 }} /> : null}
      <Text style={[styles.badgeText, { color: palette.color }]}>{label}</Text>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* App bar + status header                                             */
/* ------------------------------------------------------------------ */

export function BrandBar({ onNotifications }) {
  return (
    <SafeAreaView edges={['top']} style={styles.appBarSafeArea}>
      <View style={styles.brandBar}>
        <View style={styles.markPlate}>
          <Ionicons name="scan-outline" size={20} color="#FFFFFF" />
        </View>
        <View style={styles.wordmark}>
          <Text style={styles.wordmarkTitle}>ScanFusion</Text>
          <Text style={styles.wordmarkRole}>INSTRUCTOR</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Notifications"
          onPress={onNotifications}
          style={({ pressed }) => [styles.notificationButton, pressed && styles.pressed]}
        >
          <Ionicons name="notifications-outline" size={20} color={colors.blue} />
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

export function ScreenHeader({ eyebrow, title, subtitle, onBack, rightAccessory }) {
  return (
    <SafeAreaView edges={['top']} style={styles.appBarSafeArea}>
      <View style={styles.titleBar}>
        {onBack ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={onBack}
            style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
          >
            <Ionicons name="chevron-back" size={20} color={colors.blue} />
          </Pressable>
        ) : null}
        <View style={styles.titleBarCopy}>
          {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
          <Text style={styles.titleBarTitle} numberOfLines={2}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={styles.titleBarSubtitle} numberOfLines={2}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {rightAccessory ? <View style={styles.titleBarRight}>{rightAccessory}</View> : null}
      </View>
    </SafeAreaView>
  );
}

export function FormHeader({ eyebrow, title, subtitle }) {
  return (
    <SafeAreaView edges={['top']} style={styles.appBarSafeArea}>
      <View style={styles.formBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/instructor/instructorDashboard'))}
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
        >
          <Ionicons name="chevron-back" size={20} color={colors.blue} />
        </Pressable>
        <View style={styles.formTitleCopy}>
          {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
          <Text style={styles.formTitle} numberOfLines={2}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={styles.formSubtitle} numberOfLines={2}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>
    </SafeAreaView>
  );
}

/* ------------------------------------------------------------------ */
/* Bottom navigation                                                   */
/* ------------------------------------------------------------------ */

export const INSTRUCTOR_TABS = [
  { key: 'home', label: 'Home', icon: 'home-outline', iconActive: 'home', route: '/instructor/instructorDashboard' },
  { key: 'subjects', label: 'Subjects', icon: 'book-outline', iconActive: 'book', route: '/instructor/mySubjects' },
  { key: 'consult', label: 'Consult', icon: 'calendar-outline', iconActive: 'calendar', route: '/instructor/consultations' },
  { key: 'analytics', label: 'Analytics', icon: 'stats-chart-outline', iconActive: 'stats-chart', route: '/instructor/analytics' },
  { key: 'more', label: 'More', icon: 'ellipsis-horizontal', iconActive: 'ellipsis-horizontal', route: '/instructor/more' },
];

export function InstructorTabBar({ activeKey }) {
  return (
    <SafeAreaView edges={['bottom']} style={styles.tabBarSafeArea}>
      <View style={styles.tabBar}>
        {INSTRUCTOR_TABS.map((tab) => {
          const active = tab.key === activeKey;
          return (
            <Pressable
              key={tab.key}
              accessibilityRole="tab"
              accessibilityLabel={tab.label}
              accessibilityState={{ selected: active }}
              onPress={() => {
                if (!active) router.replace(tab.route);
              }}
              style={({ pressed }) => [styles.tabItem, pressed && styles.pressed]}
            >
              <View style={[styles.tabPlate, active && styles.tabPlateActive]}>
                <Ionicons
                  name={active ? tab.iconActive : tab.icon}
                  size={21}
                  color={active ? colors.blueDark : colors.muted}
                />
              </View>
              <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{tab.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

/* ------------------------------------------------------------------ */
/* States: empty, loading, error                                       */
/* ------------------------------------------------------------------ */

export function EmptyState({ icon = 'book-outline', tone = 'blue', title, description, actionLabel, onAction }) {
  const tones = {
    blue: { bg: colors.blueSoft, color: colors.blue },
    green: { bg: colors.greenSoft, color: colors.green },
    red: { bg: colors.redSoft, color: colors.red },
    orange: { bg: colors.orangeSoft, color: colors.orange },
  };
  const palette = tones[tone] ?? tones.blue;
  return (
    <Card>
      <View style={[styles.emptyIllustration, { backgroundColor: palette.bg }]}>
        <Ionicons name={icon} size={24} color={palette.color} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      {description ? <Text style={styles.emptyDescription}>{description}</Text> : null}
      {actionLabel ? (
        <AppButton label={actionLabel} variant="secondary" onPress={onAction} style={styles.emptyAction} />
      ) : null}
    </Card>
  );
}

export function LoadingCard({ lines = 3 }) {
  const widths = ['60%', '40%', '75%'];
  return (
    <Card>
      {Array.from({ length: lines }).map((_, index) => (
        <View
          key={index}
          style={[styles.skeletonLine, { width: widths[index % widths.length] }]}
        />
      ))}
    </Card>
  );
}

export function NoticeBanner({ tone = 'blue', message, actionLabel, onAction, style }) {
  const tones = {
    blue: { bg: colors.blueSoft, color: colors.blueDark, icon: 'information-circle-outline' },
    green: { bg: colors.greenSoft, color: colors.green, icon: 'checkmark-circle-outline' },
    red: { bg: colors.redSoft, color: colors.red, icon: 'alert-circle-outline' },
    orange: { bg: colors.orangeSoft, color: colors.orange, icon: 'alert-circle-outline' },
  };
  const palette = tones[tone] ?? tones.blue;
  return (
    <View style={[styles.notice, { backgroundColor: palette.bg }, style]}>
      <Ionicons name={palette.icon} size={18} color={palette.color} style={{ marginRight: 8, marginTop: 1 }} />
      <View style={{ flex: 1 }}>
        <Text style={[styles.noticeText, { color: palette.color }]}>{message}</Text>
        {actionLabel ? (
          <Pressable accessibilityRole="button" onPress={onAction} style={styles.noticeAction}>
            <Text style={[styles.noticeActionText, { color: palette.color }]}>{actionLabel}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

export function DetailRow({ label, value, isLast }) {
  return (
    <View style={[styles.detailRow, !isLast && styles.detailRowBorder]}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue} numberOfLines={3}>
        {value}
      </Text>
    </View>
  );
}

export const styles = StyleSheet.create({
  pressed: { opacity: 0.78 },

  /* Buttons */
  button: {
    minHeight: 48,
    paddingHorizontal: 16,
    borderRadius: radii.button,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  buttonCompact: { minHeight: 40, paddingHorizontal: 12 },
  buttonFullWidth: { alignSelf: 'stretch' },
  buttonIcon: { marginRight: 6 },
  buttonLabel: { fontSize: 13, fontWeight: '600', lineHeight: 17 },

  /* Cards */
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardPadded: { paddingVertical: 14, paddingHorizontal: 16 },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 48,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
    lineHeight: 23,
    flex: 1,
  },

  iconPlate: { alignItems: 'center', justifyContent: 'center' },

  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  badgeText: { fontSize: 11, fontWeight: '600' },

  /* App bars */
  appBarSafeArea: { backgroundColor: colors.surface },
  brandBar: {
    minHeight: 54,
    paddingHorizontal: 20,
    paddingVertical: 3,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
  },
  markPlate: {
    width: 34,
    height: 34,
    borderRadius: radii.plate,
    backgroundColor: colors.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordmark: { flex: 1, marginLeft: 8, justifyContent: 'center' },
  wordmarkTitle: { color: colors.text, fontSize: 18, fontWeight: '700', lineHeight: 23 },
  wordmarkRole: { color: colors.blueDark, fontSize: 9, fontWeight: '700', lineHeight: 12, letterSpacing: 0.3 },
  notificationButton: {
    width: 48,
    height: 48,
    borderRadius: radii.button,
    backgroundColor: colors.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },

  titleBar: {
    minHeight: 80,
    paddingHorizontal: 20,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
  },
  titleBarCopy: { flex: 1, justifyContent: 'center', gap: 2 },
  titleBarTitle: { color: colors.text, fontSize: 27, fontWeight: '700', lineHeight: 35 },
  titleBarSubtitle: { color: colors.muted, fontSize: 12, lineHeight: 16 },
  titleBarRight: { marginLeft: 8 },
  eyebrow: { color: colors.blueDark, fontSize: 10, fontWeight: '700', lineHeight: 13, letterSpacing: 0.4 },

  formBar: {
    minHeight: 75,
    paddingHorizontal: 20,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
  },
  backButton: {
    width: 48,
    height: 48,
    borderRadius: radii.button,
    backgroundColor: colors.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  formTitleCopy: { flex: 1, justifyContent: 'center', gap: 2 },
  formTitle: { color: colors.text, fontSize: 23, fontWeight: '700', lineHeight: 30 },
  formSubtitle: { color: colors.muted, fontSize: 12, lineHeight: 16 },

  /* Tab bar */
  tabBarSafeArea: { backgroundColor: colors.surface },
  tabBar: {
    minHeight: 65,
    paddingHorizontal: 4,
    paddingVertical: 4,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  tabItem: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 4, gap: 2 },
  tabPlate: {
    width: 44,
    height: 27,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabPlateActive: { backgroundColor: colors.bluePlate },
  tabLabel: { color: colors.muted, fontSize: 10, fontWeight: '500', lineHeight: 13 },
  tabLabelActive: { color: colors.blueDark, fontWeight: '700' },

  /* States */
  emptyIllustration: {
    width: 48,
    height: 48,
    borderRadius: radii.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: { color: colors.text, fontSize: 20, fontWeight: '700', lineHeight: 26, marginTop: 10 },
  emptyDescription: { color: colors.muted, fontSize: 14, lineHeight: 18, marginTop: 10 },
  emptyAction: { alignSelf: 'flex-start', marginTop: 10 },

  skeletonLine: {
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.border,
    marginVertical: 6,
  },

  notice: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: radii.button,
  },
  noticeText: { fontSize: 12, lineHeight: 17 },
  noticeAction: { marginTop: 6, alignSelf: 'flex-start' },
  noticeActionText: { fontSize: 12, fontWeight: '700' },

  detailRow: { paddingVertical: 12 },
  detailRowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  detailLabel: { color: colors.muted, fontSize: 12, lineHeight: 16 },
  detailValue: { color: colors.text, fontSize: 15, fontWeight: '600', lineHeight: 20, marginTop: 4 },
});

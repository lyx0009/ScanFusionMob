import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  StatusBar,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';

const STUDENT_INFO = {
  initials: 'IM',
  firstName: 'Isabella',
};

const CONTINUE_ITEM = {
  title: 'Interpreting confidence intervals',
  meta: 'STAT 204  •  Week 4',
};

const STATS_GRID = [
  {
    id: 'subjects',
    value: '3',
    label: 'Enrolled Subjects',
    icon: 'book-outline',
    iconColor: '#3B82F6',
    iconBg: '#EEF2FF',
  },
  {
    id: 'viewed',
    value: '12',
    label: 'Topics Viewed',
    icon: 'time-outline',
    iconColor: '#9333EA',
    iconBg: '#F3E8FF',
  },
  {
    id: 'completed',
    value: '8',
    label: 'Topics Completed',
    icon: 'checkmark',
    iconColor: '#16A34A',
    iconBg: '#DCFCE7',
  },
  {
    id: 'score',
    value: '78%',
    label: 'Average Quiz Score',
    icon: 'radio-button-on-outline',
    iconColor: '#D97706',
    iconBg: '#FEF3C7',
  },
];

const RECOMMENDED_ITEMS = [
  {
    id: 'rec-1',
    title: 'Interpreting confidence intervals',
    meta: 'Continue Learning  ·  Resume',
    icon: 'play',
    badgeText: null,
  },
  {
    id: 'rec-2',
    title: 'Hypothesis testing with one sample',
    meta: 'Up Next  ·  Start',
    icon: 'flash-outline',
    badgeText: null,
  },
  {
    id: 'rec-3',
    title: 'Sampling distributions',
    meta: 'Needs Review  ·  Review',
    icon: 'radio-button-on-outline',
    badgeText: '54% quiz score',
  },
];

const RECENT_ACTIVITY = [
  {
    id: 'act-1',
    title: 'Interpreting confidence intervals',
    meta: 'Applied Statistics · Viewed · Today, 9:14 AM',
    icon: 'time-outline',
  },
  {
    id: 'act-2',
    title: 'Reading a research abstract',
    meta: 'Research Methods · Completed · 80%\nDec 4, 2:25 PM',
    icon: 'checkmark',
  },
];

export default function DashboardStudent() {
  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.brandGroup}>
          <View style={styles.logoBox}>
            <MaterialCommunityIcons name="qrcode-scan" size={20} color="#FFFFFF" />
          </View>
          <Text style={styles.brandName}>ScanFusion</Text>
        </View>

        <TouchableOpacity
          style={styles.avatarBtn}
          activeOpacity={0.75}
          onPress={() => router.navigate('/student/profile_student')}
        >
          <Text style={styles.avatarText}>{STUDENT_INFO.initials}</Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.eyebrow}>STUDENT DASHBOARD</Text>
        <Text style={styles.title}>Welcome back, {STUDENT_INFO.firstName}</Text>
        <Text style={styles.subtitle}>Here’s where you left off in your learning.</Text>

        {/* Continue Learning Card */}
        <View style={styles.heroCard}>
          <View style={styles.heroTopRow}>
            <Text style={styles.heroEyebrow}>CONTINUE LEARNING</Text>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => router.replace('/student/scan_student')}
            >
              <MaterialCommunityIcons name="qrcode-scan" size={22} color="#CBD5E1" />
            </TouchableOpacity>
          </View>

          <Text style={styles.heroTitle}>{CONTINUE_ITEM.title}</Text>
          <Text style={styles.heroMeta}>{CONTINUE_ITEM.meta}</Text>

          <TouchableOpacity
            style={styles.heroBtn}
            activeOpacity={0.85}
            onPress={() => router.replace('/student/learn_student')}
          >
            <Ionicons name="play" size={16} color="#FFFFFF" />
            <Text style={styles.heroBtnText}>Resume learning</Text>
          </TouchableOpacity>
        </View>

        {/* Learning at a Glance */}
        <Text style={styles.sectionTitle}>Learning at a glance</Text>
        <View style={styles.statsGrid}>
          {STATS_GRID.map((item) => (
            <View style={styles.statCard} key={item.id}>
              <View style={styles.statTop}>
                <Text style={styles.statValue}>{item.value}</Text>
                <View style={[styles.statIconBox, { backgroundColor: item.iconBg }]}>
                  <Ionicons name={item.icon} size={18} color={item.iconColor} />
                </View>
              </View>
              <Text style={styles.statLabel}>{item.label}</Text>
            </View>
          ))}
        </View>

        {/* Recommended for You */}
        <Text style={styles.sectionTitle}>Recommended for you</Text>
        <View style={styles.cardList}>
          {RECOMMENDED_ITEMS.map((rec) => (
            <TouchableOpacity
              key={rec.id}
              style={styles.recCard}
              activeOpacity={0.85}
              onPress={() => router.replace('/student/learn_student')}
            >
              <View style={styles.recIconBox}>
                <Ionicons name={rec.icon} size={19} color="#2563EB" />
              </View>
              <View style={styles.recTextWrap}>
                <Text style={styles.recTitle}>{rec.title}</Text>
                <Text style={styles.recMeta}>{rec.meta}</Text>
                {rec.badgeText ? (
                  <View style={styles.scoreBadge}>
                    <Text style={styles.scoreBadgeText}>{rec.badgeText}</Text>
                  </View>
                ) : null}
              </View>
              <Ionicons name="chevron-forward" size={20} color="#2563EB" />
            </TouchableOpacity>
          ))}
        </View>

        {/* Recent Activity */}
        <Text style={[styles.sectionTitle, { marginTop: 22 }]}>Recent Activity</Text>
        <View style={styles.cardList}>
          {RECENT_ACTIVITY.map((act) => (
            <TouchableOpacity
              key={act.id}
              style={styles.activityCard}
              activeOpacity={0.85}
              onPress={() => router.replace('/student/progress_student')}
            >
              <View style={styles.recIconBox}>
                <Ionicons name={act.icon} size={20} color="#2563EB" />
              </View>
              <View style={styles.recTextWrap}>
                <Text style={styles.recTitle}>{act.title}</Text>
                <Text style={styles.recMeta}>{act.meta}</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#2563EB" />
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      {/* Bottom Navigation */}
      <View style={styles.bottomBar}>
        <TouchableOpacity style={styles.tabItem} activeOpacity={1}>
          <View style={styles.activePill}>
            <Ionicons name="home" size={20} color="#1D5CE5" />
          </View>
          <Text style={styles.activeTabText}>Home</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.tabItem}
          activeOpacity={0.75}
          onPress={() => router.replace('/student/learn_student')}
        >
          <Ionicons name="book-outline" size={20} color="#475569" />
          <Text style={styles.tabText}>Learn</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.tabItem}
          activeOpacity={0.75}
          onPress={() => router.replace('/student/scan_student')}
        >
          <View style={styles.scanTabBox}>
            <Ionicons name="scan" size={20} color="#FFFFFF" />
          </View>
          <Text style={styles.tabText}>Scan</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.tabItem}
          activeOpacity={0.75}
          onPress={() => router.replace('/student/progress_student')}
        >
          <Ionicons name="bar-chart-outline" size={20} color="#475569" />
          <Text style={styles.tabText}>Progress</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.tabItem}
          activeOpacity={0.75}
          onPress={() => router.replace('/student/consult_student')}
        >
          <Ionicons name="chatbox-outline" size={20} color="#475569" />
          <Text style={styles.tabText}>Consult</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F3F7FC',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  brandGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoBox: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0F172A',
  },
  avatarBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#EBF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#2563EB',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 18,
    paddingBottom: 28,
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: '#2563EB',
    marginBottom: 4,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#0F172A',
    lineHeight: 34,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 15,
    color: '#64748B',
    marginBottom: 18,
  },
  heroCard: {
    backgroundColor: '#0F2557',
    borderRadius: 20,
    padding: 20,
    marginBottom: 22,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  heroEyebrow: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: '#93C5FD',
  },
  heroTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFFFFF',
    lineHeight: 30,
    marginBottom: 8,
  },
  heroMeta: {
    fontSize: 14,
    color: '#CBD5E1',
    marginBottom: 18,
  },
  heroBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#25437A',
    paddingVertical: 14,
    borderRadius: 12,
  },
  heroBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 12,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
    marginBottom: 22,
  },
  statCard: {
    width: '48.3%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  statTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  statValue: {
    fontSize: 26,
    fontWeight: '800',
    color: '#0F172A',
  },
  statIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: '#64748B',
  },
  cardList: {
    gap: 12,
  },
  recCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 12,
  },
  activityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 12,
  },
  recIconBox: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: '#EBF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  recTextWrap: {
    flex: 1,
  },
  recTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 3,
  },
  recMeta: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 18,
  },
  scoreBadge: {
    alignSelf: 'flex-start',
    marginTop: 8,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  scoreBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#B45309',
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingTop: 8,
    paddingBottom: 12,
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 58,
  },
  activePill: {
    backgroundColor: '#EBF2FF',
    paddingHorizontal: 18,
    paddingVertical: 6,
    borderRadius: 16,
    marginBottom: 2,
  },
  scanTabBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#475569',
  },
  activeTabText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1D5CE5',
  },
});
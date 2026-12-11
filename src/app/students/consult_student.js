import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';

const STUDENT_INITIALS = 'IM';
const SELECTED_INSTRUCTOR = 'Dr. Amara Villanueva-Reyes';

const SCHEDULE_GROUPS = [
  {
    id: 'g-1',
    day: 'Tue, Dec 8',
    slots: [
      {
        id: 's-1',
        time: '10:00–11:30 AM',
        audience: 'All students',
        note: 'Room B214 · Bring your questions or draft work.',
      },
    ],
  },
  {
    id: 'g-2',
    day: 'Thu, Dec 10',
    slots: [
      {
        id: 's-2',
        time: '2:00–3:00 PM',
        audience: 'STAT 204 students',
        note: 'Room B214 · Quiz review and study support.',
      },
    ],
  },
  {
    id: 'g-3',
    day: 'Mon, Dec 14',
    slots: [
      {
        id: 's-3',
        time: '1:00–2:30 PM',
        audience: 'All students',
        note: 'Room B214 · Open consultation hours.',
      },
    ],
  },
];

export default function ConsultStudent() {
  const [viewMode, setViewMode] = useState('List');

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Consult</Text>

        <TouchableOpacity
          style={styles.avatarBtn}
          activeOpacity={0.75}
          onPress={() => router.navigate('/students/profile_student')}
        >
          <Text style={styles.avatarText}>{STUDENT_INITIALS}</Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.eyebrow}>INSTRUCTOR SUPPORT</Text>
        <Text style={styles.title}>Consultation</Text>
        <Text style={styles.subtitle}>Find a time to speak with your instructor.</Text>

        {/* Instructor Selector */}
        <TouchableOpacity
          style={styles.selectorCard}
          activeOpacity={0.85}
          onPress={() => {}}
        >
          <View style={styles.selectorIconBox}>
            <Ionicons name="chatbox-outline" size={20} color="#2563EB" />
          </View>
          <View style={styles.selectorBody}>
            <Text style={styles.instructorName}>{SELECTED_INSTRUCTOR}</Text>
            <Text style={styles.selectHint}>SELECT INSTRUCTOR</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#2563EB" />
        </TouchableOpacity>

        {/* Walk-in Notice */}
        <View style={styles.walkInCard}>
          <Text style={styles.walkInTitle}>Walk-in consultation</Text>
          <Text style={styles.walkInDesc}>
            No appointment needed. Visit the instructor during these available hours.
          </Text>
        </View>

        {/* List / Calendar Toggle */}
        <View style={styles.toggleRow}>
          <TouchableOpacity
            style={[
              styles.toggleBtn,
              viewMode === 'List' ? styles.toggleActive : styles.toggleInactive,
            ]}
            activeOpacity={0.85}
            onPress={() => setViewMode('List')}
          >
            <Text
              style={[
                styles.toggleText,
                viewMode === 'List' ? styles.toggleTextActive : styles.toggleTextInactive,
              ]}
            >
              List
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.toggleBtn,
              viewMode === 'Calendar' ? styles.toggleActive : styles.toggleInactive,
            ]}
            activeOpacity={0.85}
            onPress={() => setViewMode('Calendar')}
          >
            <Text
              style={[
                styles.toggleText,
                viewMode === 'Calendar'
                  ? styles.toggleTextActive
                  : styles.toggleTextInactive,
              ]}
            >
              Calendar
            </Text>
          </TouchableOpacity>
        </View>

        {viewMode === 'List' ? (
          <View style={styles.groupsWrap}>
            {SCHEDULE_GROUPS.map((group) => (
              <View key={group.id} style={styles.dayBlock}>
                <Text style={styles.dayLabel}>{group.day}</Text>
                {group.slots.map((slot) => (
                  <View key={slot.id} style={styles.slotCard}>
                    <View style={styles.clockBox}>
                      <Ionicons name="time-outline" size={22} color="#2563EB" />
                    </View>
                    <View style={styles.slotBody}>
                      <Text style={styles.slotTime}>{slot.time}</Text>
                      <Text style={styles.slotAudience}>{slot.audience}</Text>
                      <Text style={styles.slotNote}>{slot.note}</Text>
                    </View>
                  </View>
                ))}
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.calendarCard}>
            <Ionicons name="calendar-outline" size={28} color="#2563EB" />
            <Text style={styles.calendarTitle}>December 2026 Schedule</Text>
            <Text style={styles.calendarSub}>
              Tue, Dec 8 · Thu, Dec 10 · Mon, Dec 14 — Room B214
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Bottom Navigation */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={styles.tabItem}
          activeOpacity={0.75}
          onPress={() => router.replace('/students/dashboard_student')}
        >
          <Ionicons name="home-outline" size={20} color="#475569" />
          <Text style={styles.tabText}>Home</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.tabItem}
          activeOpacity={0.75}
          onPress={() => router.replace('/students/learn_student')}
        >
          <Ionicons name="book-outline" size={20} color="#475569" />
          <Text style={styles.tabText}>Learn</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.tabItem}
          activeOpacity={0.75}
          onPress={() => router.replace('/students/scan_student')}
        >
          <View style={styles.scanTabBox}>
            <Ionicons name="scan" size={20} color="#FFFFFF" />
          </View>
          <Text style={styles.tabText}>Scan</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.tabItem}
          activeOpacity={0.75}
          onPress={() => router.replace('/students/progress_student')}
        >
          <Ionicons name="bar-chart-outline" size={20} color="#475569" />
          <Text style={styles.tabText}>Progress</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.tabItem} activeOpacity={1}>
          <View style={styles.activePill}>
            <Ionicons name="chatbox" size={20} color="#1D5CE5" />
          </View>
          <Text style={styles.activeTabText}>Consult</Text>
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
  headerTitle: {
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
  selectorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 12,
    marginBottom: 14,
  },
  selectorIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#EBF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectorBody: {
    flex: 1,
  },
  instructorName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 2,
  },
  selectHint: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    color: '#64748B',
  },
  walkInCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 16,
  },
  walkInTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#2563EB',
    marginBottom: 6,
  },
  walkInDesc: {
    fontSize: 15,
    color: '#1E293B',
    lineHeight: 22,
  },
  toggleRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleActive: {
    backgroundColor: '#2563EB',
  },
  toggleInactive: {
    backgroundColor: '#EBF2FF',
  },
  toggleText: {
    fontSize: 15,
    fontWeight: '700',
  },
  toggleTextActive: {
    color: '#FFFFFF',
  },
  toggleTextInactive: {
    color: '#2563EB',
  },
  groupsWrap: {
    gap: 18,
  },
  dayBlock: {
    gap: 10,
  },
  dayLabel: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  slotCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 12,
  },
  clockBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#EBF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotBody: {
    flex: 1,
  },
  slotTime: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 2,
  },
  slotAudience: {
    fontSize: 13,
    color: '#64748B',
    marginBottom: 2,
  },
  slotNote: {
    fontSize: 13,
    color: '#64748B',
  },
  calendarCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    gap: 8,
  },
  calendarTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  calendarSub: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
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
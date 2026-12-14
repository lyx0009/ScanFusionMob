import React, { useState } from 'react';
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

const STUDENT_INITIALS = 'IM';

const LEARN_ENTRIES = [
  {
    type: 'instructor',
    id: 'inst-1',
    initials: 'AV',
    name: 'Dr. Amara Villanueva-Reyes',
    email: 'amara.reyes@northbridge.edu',
    phone: '+1 (617) 555-0142',
  },
  {
    type: 'subject',
    id: 'sub-1',
    code: 'STAT 204',
    title: 'Applied Statistics for Health and Social Sciences',
    meta: '6 unlocked  ·  3 completed  ·  38%',
    progress: 38,
  },
  {
    type: 'instructor',
    id: 'inst-2',
    initials: 'MS',
    name: 'Prof. Mateo Santiago',
    email: 'mateo.santiago@northbridge.edu',
    phone: null,
  },
  {
    type: 'subject',
    id: 'sub-2',
    code: 'RES 210',
    title: 'Research Methods and Academic Writing',
    meta: '6 unlocked  ·  4 completed  ·  50%',
    progress: 50,
  },
];

const SYLLABUS_DATA = {
  'sub-1': {
    code: 'STAT 204',
    title: 'Applied Statistics for Health and Social Sciences',
    instructor: 'Dr. Amara Villanueva-Reyes',
    department: 'Department of Quantitative Studies',
    units: '3 units',
    progressPercent: 38,
    summaryText: '3 of 8 topics completed',
    weeks: [
      {
        id: 'wk-4',
        eyebrow: 'CURRENT WEEK',
        heading: 'Week 4 · Estimation',
        topics: [
          {
            id: 't-1',
            title: 'Interpreting confidence intervals',
            status: 'Viewed  ·  80% quiz score',
            icon: 'time-outline',
            locked: false,
          },
          {
            id: 't-2',
            title: 'Sampling distributions',
            status: 'Viewed  ·  Needs review',
            icon: 'radio-button-on-outline',
            locked: false,
          },
        ],
      },
      {
        id: 'wk-5',
        eyebrow: null,
        heading: 'Week 5 · Hypothesis testing',
        topics: [
          {
            id: 't-3',
            title: 'Hypothesis testing with one sample',
            status: 'Not started',
            icon: 'book-outline',
            locked: false,
          },
          {
            id: 't-4',
            title: 'Comparing two population means',
            status: 'Locked  ·  Opens Dec 14',
            icon: 'lock-closed-outline',
            locked: true,
          },
        ],
      },
      {
        id: 'wk-3',
        eyebrow: null,
        heading: 'Week 3 · Sampling',
        topics: [
          {
            id: 't-5',
            title: 'Standard errors and sample size',
            status: 'Completed',
            icon: 'checkmark',
            locked: false,
          },
        ],
      },
      {
        id: 'wk-2',
        eyebrow: null,
        heading: 'Week 2 · Foundations',
        topics: [
          {
            id: 't-6',
            title: 'Descriptive statistics for health data',
            status: 'Completed',
            icon: 'checkmark',
            locked: false,
          },
          {
            id: 't-7',
            title: 'Reading frequency distributions',
            status: 'Completed',
            icon: 'checkmark',
            locked: false,
          },
        ],
      },
      {
        id: 'wk-6',
        eyebrow: null,
        heading: 'Week 6 · Comparing groups',
        topics: [
          {
            id: 't-8',
            title: 'Choosing a test for two independent samples',
            status: 'Locked  ·  Opens Dec 21',
            icon: 'lock-closed-outline',
            locked: true,
          },
        ],
      },
    ],
  },
};

export default function LearnStudent() {
  const [selectedSubjectId, setSelectedSubjectId] = useState(null);
  const activeSyllabus = selectedSubjectId ? SYLLABUS_DATA[selectedSubjectId] : null;

  const handleSubjectPress = (subjectId) => {
    if (SYLLABUS_DATA[subjectId]) {
      setSelectedSubjectId(subjectId);
    } else {
      router.navigate('/students/progress_student');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Header */}
      {activeSyllabus ? (
        <View style={styles.syllabusHeader}>
          <TouchableOpacity
            style={styles.backBtn}
            activeOpacity={0.75}
            onPress={() => setSelectedSubjectId(null)}
          >
            <Ionicons name="chevron-back" size={20} color="#0F172A" />
          </TouchableOpacity>

          <View style={styles.syllabusHeaderTitleWrap}>
            <Text style={styles.syllabusHeaderTitle}>Subject syllabus</Text>
            <Text style={styles.syllabusHeaderBrand}>SCANFUSION</Text>
          </View>

          <TouchableOpacity
            style={styles.avatarBtn}
            activeOpacity={0.75}
            onPress={() => router.navigate('/students/profile_student')}
          >
            <Text style={styles.avatarText}>{STUDENT_INITIALS}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Learn</Text>

          <TouchableOpacity
            style={styles.avatarBtn}
            activeOpacity={0.75}
            onPress={() => router.navigate('/students/profile_student')}
          >
            <Text style={styles.avatarText}>{STUDENT_INITIALS}</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Content */}
      {activeSyllabus ? (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.syllabusScrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.syllabusHeroCard}>
            <View style={styles.syllabusHeroTop}>
              <Text style={styles.syllabusHeroKicker}>
                {activeSyllabus.code} / SYLLABUS
              </Text>
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => router.replace('/students/scan_student')}
              >
                <MaterialCommunityIcons name="qrcode-scan" size={22} color="#CBD5E1" />
              </TouchableOpacity>
            </View>

            <Text style={styles.syllabusHeroTitle}>{activeSyllabus.title}</Text>
            <Text style={styles.syllabusHeroInstructor}>
              {activeSyllabus.instructor}
            </Text>
            <Text style={styles.syllabusHeroMeta}>
              {activeSyllabus.department}  •  {activeSyllabus.units}
            </Text>
          </View>

          <View style={styles.syllabusProgressCard}>
            <View style={styles.syllabusProgressTop}>
              <Text style={styles.syllabusProgressLabel}>Subject progress</Text>
              <View style={styles.percentPill}>
                <Text style={styles.percentPillText}>
                  {activeSyllabus.progressPercent}%
                </Text>
              </View>
            </View>

            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${activeSyllabus.progressPercent}%` },
                ]}
              />
            </View>

            <Text style={styles.syllabusProgressSub}>
              {activeSyllabus.summaryText}
            </Text>
          </View>

          {activeSyllabus.weeks.map((week) => (
            <View key={week.id} style={styles.weekSection}>
              {week.eyebrow ? (
                <Text style={styles.weekEyebrow}>{week.eyebrow}</Text>
              ) : null}
              <Text style={styles.weekHeading}>{week.heading}</Text>

              <View style={styles.topicList}>
                {week.topics.map((topic) => (
                  <TouchableOpacity
                    key={topic.id}
                    style={[
                      styles.topicCard,
                      topic.locked && styles.topicCardLocked,
                    ]}
                    activeOpacity={topic.locked ? 0.95 : 0.85}
                    onPress={() => {}}
                  >
                    <View style={styles.topicIconBox}>
                      <Ionicons name={topic.icon} size={22} color="#2563EB" />
                    </View>

                    <View style={styles.topicBody}>
                      <Text style={styles.topicTitle}>{topic.title}</Text>
                      <Text style={styles.topicStatus}>{topic.status}</Text>
                    </View>

                    <Ionicons name="chevron-forward" size={20} color="#2563EB" />
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ))}
        </ScrollView>
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.eyebrow}>LEARN</Text>
          <Text style={styles.title}>My Instructors &amp; Subjects</Text>
          <Text style={styles.subtitle}>
            Browse your subjects by instructor and pick up where you left off.
          </Text>

          {LEARN_ENTRIES.map((item) => {
            if (item.type === 'instructor') {
              return (
                <TouchableOpacity
                  key={item.id}
                  style={styles.instructorCard}
                  activeOpacity={0.85}
                  onPress={() => router.navigate('/students/consult_student')}
                >
                  <View style={styles.initialsBox}>
                    <Text style={styles.initialsText}>{item.initials}</Text>
                  </View>
                  <View style={styles.instructorBody}>
                    <Text style={styles.instructorName}>{item.name}</Text>
                    <Text style={styles.instructorEmail}>{item.email}</Text>
                    {item.phone ? (
                      <Text style={styles.instructorPhone}>{item.phone}</Text>
                    ) : null}
                  </View>
                </TouchableOpacity>
              );
            }

            return (
              <TouchableOpacity
                key={item.id}
                style={styles.subjectCard}
                activeOpacity={0.85}
                onPress={() => handleSubjectPress(item.id)}
              >
                <View style={styles.subjectTop}>
                  <Text style={styles.subjectCode}>{item.code}</Text>
                  <Ionicons name="chevron-forward" size={18} color="#2563EB" />
                </View>
                <Text style={styles.subjectTitle}>{item.title}</Text>
                <Text style={styles.subjectMeta}>{item.meta}</Text>
                <View style={styles.progressTrack}>
                  <View style={[styles.progressFill, { width: `${item.progress}%` }]} />
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}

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

        <TouchableOpacity style={styles.tabItem} activeOpacity={1}>
          <View style={styles.activePill}>
            <Ionicons name="book" size={20} color="#1D5CE5" />
          </View>
          <Text style={styles.activeTabText}>Learn</Text>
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

        <TouchableOpacity
          style={styles.tabItem}
          activeOpacity={0.75}
          onPress={() => router.replace('/students/consult_student')}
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
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0F172A',
  },
  syllabusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    gap: 12,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  syllabusHeaderTitleWrap: {
    flex: 1,
  },
  syllabusHeaderTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
  },
  syllabusHeaderBrand: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.7,
    color: '#2563EB',
    marginTop: 1,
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
    gap: 14,
  },
  syllabusScrollContent: {
    padding: 18,
    paddingBottom: 30,
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: '#2563EB',
    marginBottom: -8,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#0F172A',
    lineHeight: 34,
  },
  subtitle: {
    fontSize: 15,
    color: '#64748B',
    marginBottom: 4,
  },
  instructorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 14,
  },
  initialsBox: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#EDE9FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  initialsText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#6D28D9',
  },
  instructorBody: {
    flex: 1,
  },
  instructorName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 2,
  },
  instructorEmail: {
    fontSize: 14,
    color: '#64748B',
  },
  instructorPhone: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 2,
  },
  subjectCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  subjectTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  subjectCode: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    color: '#2563EB',
  },
  subjectTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
    lineHeight: 23,
    marginBottom: 10,
  },
  subjectMeta: {
    fontSize: 13,
    color: '#64748B',
    marginBottom: 10,
  },
  syllabusHeroCard: {
    backgroundColor: '#0F2557',
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
  },
  syllabusHeroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  syllabusHeroKicker: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: '#93C5FD',
  },
  syllabusHeroTitle: {
    fontSize: 25,
    fontWeight: '800',
    color: '#FFFFFF',
    lineHeight: 32,
    marginBottom: 12,
  },
  syllabusHeroInstructor: {
    fontSize: 15,
    fontWeight: '500',
    color: '#E2E8F0',
    marginBottom: 4,
  },
  syllabusHeroMeta: {
    fontSize: 14,
    color: '#CBD5E1',
  },
  syllabusProgressCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 22,
  },
  syllabusProgressTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  syllabusProgressLabel: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
  },
  percentPill: {
    backgroundColor: '#EBF2FF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  percentPillText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#2563EB',
  },
  syllabusProgressSub: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 12,
  },
  weekSection: {
    marginBottom: 20,
  },
  weekEyebrow: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: '#2563EB',
    marginBottom: 4,
  },
  weekHeading: {
    fontSize: 19,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 12,
  },
  topicList: {
    gap: 12,
  },
  topicCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 12,
  },
  topicCardLocked: {
    backgroundColor: '#F8FAFC',
  },
  topicIconBox: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: '#EBF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topicBody: {
    flex: 1,
  },
  topicTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    lineHeight: 22,
    marginBottom: 3,
  },
  topicStatus: {
    fontSize: 13,
    color: '#64748B',
  },
  progressTrack: {
    height: 6,
    borderRadius: 999,
    backgroundColor: '#E2E8F0',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#2563EB',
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
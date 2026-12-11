import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';

const STUDENT_INITIALS = 'IM';
const GRID_LINES = [0, 1, 2, 3, 4];

export default function ScanStudent() {
  const [scannerActive, setScannerActive] = useState(false);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Scan QR</Text>

        <TouchableOpacity
          style={styles.avatarBtn}
          activeOpacity={0.75}
          onPress={() => router.navigate('/students/profile_student')}
        >
          <Text style={styles.avatarText}>{STUDENT_INITIALS}</Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      <View style={styles.content}>
        <Text style={styles.eyebrow}>QUICK ACCESS</Text>
        <Text style={styles.title}>Scan a topic QR</Text>
        <Text style={styles.subtitle}>Point your camera at a topic QR code</Text>

        {/* Scanner Viewport */}
        <View style={styles.viewportCard}>
          <View style={styles.reticleBox}>
            <View style={styles.gridOverlay} pointerEvents="none">
              <View style={styles.gridCols}>
                {GRID_LINES.map((c) => (
                  <View key={`c-${c}`} style={styles.vLine} />
                ))}
              </View>
              <View style={styles.gridRows}>
                {GRID_LINES.map((r) => (
                  <View key={`r-${r}`} style={styles.hLine} />
                ))}
              </View>
            </View>

            <View style={[styles.corner, styles.topLeft]} />
            <View style={[styles.corner, styles.topRight]} />
            <View style={[styles.corner, styles.bottomLeft]} />
            <View style={[styles.corner, styles.bottomRight]} />
          </View>

          <Text style={styles.cameraStatus}>
            {scannerActive ? 'Scanner ready' : 'Camera is off'}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.primaryBtn}
          activeOpacity={0.85}
          onPress={() => setScannerActive((prev) => !prev)}
        >
          <Ionicons name="scan-outline" size={20} color="#FFFFFF" />
          <Text style={styles.primaryBtnText}>
            {scannerActive ? 'Stop scanner' : 'Start scanner'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryBtn}
          activeOpacity={0.85}
          onPress={() => {}}
        >
          <Ionicons name="document-text-outline" size={20} color="#2563EB" />
          <Text style={styles.secondaryBtnText}>Upload QR image</Text>
        </TouchableOpacity>
      </View>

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

        <TouchableOpacity style={styles.tabItem} activeOpacity={1}>
          <View style={styles.scanActiveWrap}>
            <View style={styles.scanTabBox}>
              <Ionicons name="scan" size={20} color="#FFFFFF" />
            </View>
          </View>
          <Text style={styles.activeTabText}>Scan</Text>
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
  content: {
    flex: 1,
    padding: 18,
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
  viewportCard: {
    backgroundColor: '#0A1326',
    borderRadius: 22,
    paddingVertical: 30,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  reticleBox: {
    width: 210,
    height: 210,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  gridOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  gridCols: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: 'row',
    justifyContent: 'space-evenly',
  },
  vLine: {
    width: 1,
    height: '100%',
    backgroundColor: 'rgba(148, 163, 184, 0.14)',
  },
  gridRows: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'space-evenly',
  },
  hLine: {
    height: 1,
    width: '100%',
    backgroundColor: 'rgba(148, 163, 184, 0.14)',
  },
  corner: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderColor: '#93C5FD',
  },
  topLeft: {
    top: 12,
    left: 12,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderTopLeftRadius: 4,
  },
  topRight: {
    top: 12,
    right: 12,
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderTopRightRadius: 4,
  },
  bottomLeft: {
    bottom: 12,
    left: 12,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderBottomLeftRadius: 4,
  },
  bottomRight: {
    bottom: 12,
    right: 12,
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderBottomRightRadius: 4,
  },
  cameraStatus: {
    fontSize: 15,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#2563EB',
    paddingVertical: 15,
    borderRadius: 14,
    marginBottom: 12,
  },
  primaryBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#EBF2FF',
    paddingVertical: 15,
    borderRadius: 14,
  },
  secondaryBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2563EB',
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
  scanActiveWrap: {
    backgroundColor: '#EBF2FF',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 14,
    marginBottom: 2,
  },
  scanTabBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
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
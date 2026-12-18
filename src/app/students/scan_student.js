import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CameraView, scanFromURLAsync, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import axiosInstance from '../../helpers/axiosInstance';

const colors = {
  navy: '#1C3A60',
  text: '#172A45',
  secondary: '#586F8C',
  blue: '#2D63FF',
  border: '#DCE6F2',
  lightBlue: '#E8F0FF',
  softGreenBg: '#E6F5EC',
  green: '#16A34A',
  white: '#FFFFFF',
  background: '#F7F9FC',
  overlay: 'rgba(15, 23, 42, 0.42)',
};

const GRID_LINES = [0, 1, 2, 3, 4];

function normalizeScanResult(rawData, responsePayload) {
  const data = responsePayload?.data ?? responsePayload ?? {};
  const topic = data?.topic ?? data;

  return {
    rawValue: String(rawData || ''),
    topicId: topic?.id ?? topic?.topic_id ?? data?.topic_id ?? null,
    subjectId:
      topic?.subject_id ?? topic?.subject?.id ?? data?.subject_id ?? data?.subject?.id ?? null,
    title:
      topic?.topic_title ||
      topic?.title ||
      data?.title ||
      'Scanned QR Code',
    subject:
      topic?.subject_name ||
      topic?.subject_title ||
      data?.subject_name ||
      '',
    weekLabel:
      topic?.week_number != null ? `Week ${topic.week_number}` : '',
    message: data?.message || '',
  };
}

export default function ScanStudent() {
  const [scannerActive, setScannerActive] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();

  const [scanningBusy, setScanningBusy] = useState(false);
  const [readingQrImage, setReadingQrImage] = useState(false);
  const [scanError, setScanError] = useState('');
  const [scannedTopic, setScannedTopic] = useState(null);
  const scanLockRef = useRef(false);

  const [accountInfo, setAccountInfo] = useState({
    fullName: 'Student User',
    email: 'student@scanfusion.edu',
  });

  const [accountSheetOpen, setAccountSheetOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [signedOut, setSignedOut] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const loadStudentProfile = async () => {
      try {
        const storedUser = await AsyncStorage.getItem('user');
        if (!storedUser) return;

        const user = JSON.parse(storedUser);
        const fullName =
          typeof user?.name === 'string' && user.name.trim()
            ? user.name.trim()
            : [user?.first_name ?? user?.firstName, user?.last_name ?? user?.lastName]
                .filter((v) => typeof v === 'string' && v.trim())
                .join(' ')
                .trim();

        const resolvedFirst =
          user?.first_name ??
          user?.firstName ??
          (fullName ? fullName.split(/\s+/)[0] : '');

        if (!isMounted) return;

        setAccountInfo({
          fullName: fullName || resolvedFirst || 'Student User',
          email:
            typeof user?.email === 'string' && user.email.trim()
              ? user.email.trim()
              : 'student@scanfusion.edu',
        });
      } catch (error) {
        console.error('Could not load student profile:', error);
      }
    };

    loadStudentProfile();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleToggleScanner = async () => {
    setScanError('');

    if (scannerActive) {
      scanLockRef.current = false;
      setCameraReady(false);
      setScannerActive(false);
      return;
    }

    if (!permission?.granted) {
      const result = await requestPermission();
      if (!result.granted) {
        setScanError(
          'Camera permission is required to scan QR codes. Enable it in your device settings to continue.',
        );
        return;
      }
    }

    scanLockRef.current = false;
    setScannedTopic(null);
    setCameraReady(false);
    setScannerActive(true);
  };

  const processScannedCode = async (rawValue) => {
    const trimmed = String(rawValue || '').trim();
    if (!trimmed) return;

    setScanningBusy(true);
    setScanError('');
    setCameraReady(false);
    setScannerActive(false);

    try {
      const response = await axiosInstance.post('/student/scan', {
        token: trimmed,
      });
      const topic = normalizeScanResult(trimmed, response.data);
      if (!topic.topicId) {
        scanLockRef.current = false;
        setScanError('Invalid QR code.');
        return;
      }
      setScannedTopic(topic);
    } catch (error) {
      const responseData = error?.response?.data;
      const responseMessage =
        typeof responseData?.message === 'string'
          ? responseData.message.trim()
          : '';
      const messageForMatching = responseMessage.toLowerCase();
      const status = error?.response?.status;
      const enrollmentDenied =
        status === 403 ||
        messageForMatching.includes('not enrolled') ||
        messageForMatching.includes('enrollment required');
      const invalidCode =
        status === 400 ||
        status === 404 ||
        status === 422 ||
        messageForMatching.includes('invalid qr') ||
        messageForMatching.includes('invalid token') ||
        messageForMatching.includes('invalid code');

      console.error('QR scan lookup failed:', {
        status,
        message: responseData?.message,
        errors: responseData?.errors,
      });
      setScannedTopic(null);
      setScanError(
        enrollmentDenied
          ? 'You are not currently enrolled in this subject.'
          : invalidCode
            ? 'Invalid QR code.'
            : error?.response
              ? 'The QR code could not be verified right now. Please try again later.'
              : 'Could not verify this QR code. Check your connection and try again.',
      );
      scanLockRef.current = false;
      setCameraReady(false);
      setScannerActive(false);
      return;
    } finally {
      setScanningBusy(false);
    }
  };

  const handleUploadQrImage = async () => {
    if (scanningBusy || readingQrImage) return;

    setScanError('');
    setReadingQrImage(true);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 1,
      });
      if (result.canceled) return;

      const imageUri = result.assets?.[0]?.uri;
      if (!imageUri) {
        throw new Error('The selected image could not be opened.');
      }

      setScannedTopic(null);
      const barcodes = await scanFromURLAsync(imageUri, ['qr']);
      const token = barcodes.find(
        (barcode) => typeof barcode.data === 'string' && barcode.data.trim(),
      )?.data;

      if (!token) {
        setScanError(
          'No QR code was found in that image. Choose a clear image showing the full QR code.',
        );
        return;
      }

      scanLockRef.current = true;
      await processScannedCode(token);
    } catch (error) {
      console.error('Could not read uploaded QR image:', error);
      setScanError(
        error?.message ||
          'Could not read that image. Choose a different QR code image and try again.',
      );
    } finally {
      setReadingQrImage(false);
    }
  };

  const handleBarcodeScanned = ({ data }) => {
    if (scanLockRef.current || scanningBusy) return;
    scanLockRef.current = true;
    processScannedCode(data);
  };

  const handleOpenScannedTopic = () => {
    const topicId = scannedTopic?.topicId;
    if (!topicId) return;
    router.push({
      pathname: '/students/learn_student',
      params: {
        topicId: String(topicId),
        ...(scannedTopic?.subjectId != null
          ? { subjectId: String(scannedTopic.subjectId) }
          : {}),
      },
    });
  };

  const handleScanAgain = async () => {
    setScannedTopic(null);
    setScanError('');
    scanLockRef.current = false;
    setCameraReady(false);
    if (!permission?.granted) {
      const res = await requestPermission();
      if (!res.granted) return;
    }
    setScannerActive(true);
  };

  const openAccountSheet = () => {
    setLogoutConfirmOpen(false);
    setAccountSheetOpen(true);
  };

  const closeAccountFlow = () => {
    setAccountSheetOpen(false);
    setLogoutConfirmOpen(false);
  };

  const handleOpenLogoutConfirm = () => {
    setAccountSheetOpen(false);
    setLogoutConfirmOpen(true);
  };

  const handleStaySignedIn = () => {
    setLogoutConfirmOpen(false);
  };

  const handleConfirmLogout = async () => {
    try {
      setLoggingOut(true);
      await AsyncStorage.multiRemove(['user', 'token', 'auth_token']);
      setLogoutConfirmOpen(false);
      setAccountSheetOpen(false);
      setSignedOut(true);
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setLoggingOut(false);
    }
  };

  const handleSignInAgain = () => {
    setSignedOut(false);
    router.replace('/login');
  };

  if (signedOut) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <StatusBar barStyle="dark-content" backgroundColor={colors.white} />

        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.brandMark}>
              <Ionicons name="scan-outline" size={20} color={colors.white} />
            </View>
            <View style={styles.brandCopy}>
              <Text style={styles.brandName}>ScanFusion</Text>
              <Text style={styles.brandRole}>STUDENT</Text>
            </View>
          </View>
        </View>

        <ScrollView
          style={styles.signedOutScroll}
          contentContainerStyle={styles.signedOutContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.eyebrow}>SCANFUSION</Text>
          <Text style={styles.title}>You&apos;re signed out</Text>
          <Text style={styles.subtitle}>Your learning progress is saved.</Text>

          <View style={styles.signedOutCard}>
            <View style={styles.checkCircle}>
              <Ionicons name="checkmark" size={21} color={colors.green} />
            </View>
            <Text style={styles.signedOutTitle}>See you soon</Text>
            <Text style={styles.signedOutText}>
              Sign in again to explore the student experience again.
            </Text>

            <Pressable
              accessibilityRole="button"
              onPress={handleSignInAgain}
              style={({ pressed }) => [
                styles.primaryButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.primaryButtonText}>Sign in again</Text>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  const statusLabel = readingQrImage
    ? 'Reading QR image…'
    : scanningBusy
      ? 'Checking QR code…'
      : scannerActive
        ? cameraReady
          ? 'Point camera at a QR code'
          : 'Starting camera…'
        : 'Camera is off';

  if (scannerActive && permission?.granted) {
    return (
      <View style={styles.cameraOnlyScreen}>
        <StatusBar barStyle="light-content" backgroundColor="#000000" />
        <CameraView
          style={styles.cameraOnlyPreview}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={handleBarcodeScanned}
          onCameraReady={() => setCameraReady(true)}
          onMountError={({ message }) => {
            console.error('Camera preview failed to start:', message);
            setCameraReady(false);
            setScannerActive(false);
            setScanError(`Camera failed to start: ${message}`);
          }}
        />
        <View pointerEvents="box-none" style={styles.cameraOnlyControls}>
          <Text style={styles.cameraOnlyStatus}>{statusLabel}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Stop camera scanner"
            onPress={() => {
              scanLockRef.current = false;
              setCameraReady(false);
              setScannerActive(false);
            }}
            style={({ pressed }) => [
              styles.cameraOnlyStopButton,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.cameraOnlyStopText}>Stop scanner</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.white} />

      {null}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.brandMark}>
            <Ionicons name="scan-outline" size={20} color={colors.white} />
          </View>
          <View style={styles.brandCopy}>
            <Text style={styles.brandName}>ScanFusion</Text>
            <Text style={styles.brandRole}>STUDENT</Text>
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open account menu"
          onPress={openAccountSheet}
          hitSlop={8}
          style={({ pressed }) => [
            styles.profileButton,
            pressed && styles.pressed,
          ]}
        >
          <Ionicons name="person-outline" size={20} color={colors.text} />
        </Pressable>
      </View>

      {null}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.eyebrow}>QUICK ACCESS</Text>
        <Text style={styles.title}>Scan a topic QR</Text>
        <Text style={styles.subtitle}>Point your camera at a topic QR code</Text>

        {scanError ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>{scanError}</Text>
          </View>
        ) : null}

        {null}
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

          <View style={styles.statusPill}>
            <Text style={styles.cameraStatus}>{statusLabel}</Text>
          </View>
        </View>

        {scannedTopic ? (
          <View style={styles.resultCard}>
            <Text style={styles.resultKicker}>SCANNED RESULT</Text>
            <Text style={styles.resultTitle}>{scannedTopic.title}</Text>
            {scannedTopic.subject || scannedTopic.weekLabel ? (
              <Text style={styles.resultMeta}>
                {[scannedTopic.subject, scannedTopic.weekLabel]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
            ) : null}
            <Text style={styles.resultRaw} numberOfLines={2}>
              Code: {scannedTopic.rawValue}
            </Text>

            <View style={styles.resultActions}>
              <TouchableOpacity
                style={styles.resultPrimaryBtn}
                activeOpacity={0.85}
                onPress={handleOpenScannedTopic}
              >
                <Text style={styles.primaryBtnText}>Open Topic</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.resultSecondaryBtn}
                activeOpacity={0.85}
                onPress={handleScanAgain}
              >
                <Text style={styles.secondaryBtnText}>Scan again</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}

        <TouchableOpacity
          style={[
            styles.primaryBtn,
            (scanningBusy || readingQrImage) && styles.disabledButton,
          ]}
          activeOpacity={0.85}
          disabled={scanningBusy || readingQrImage}
          onPress={handleToggleScanner}
        >
          <Ionicons name="scan-outline" size={18} color={colors.white} />
          <Text style={styles.primaryBtnText}>
            {scannerActive ? 'Stop scanner' : 'Start scanner'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.secondaryBtn,
            (scanningBusy || readingQrImage) && styles.disabledButton,
          ]}
          activeOpacity={0.85}
          disabled={scanningBusy || readingQrImage}
          onPress={handleUploadQrImage}
        >
          <Ionicons name="image-outline" size={18} color={colors.blue} />
          <Text style={styles.secondaryBtnText}>
            {readingQrImage ? 'Reading QR image…' : 'Upload QR image'}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {null}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={styles.tabItem}
          activeOpacity={0.75}
          onPress={() => router.replace('/students/dashboard_student')}
        >
          <Ionicons name="home-outline" size={20} color={colors.secondary} />
          <Text style={styles.tabText}>Home</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.tabItem}
          activeOpacity={0.75}
          onPress={() => router.replace('/students/learn_student')}
        >
          <Ionicons name="book-outline" size={20} color={colors.secondary} />
          <Text style={styles.tabText}>Learn</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.tabItem} activeOpacity={1}>
          <View style={styles.scanActiveWrap}>
            <View style={styles.scanTabBox}>
              <Ionicons name="scan" size={20} color={colors.white} />
            </View>
          </View>
          <Text style={styles.activeTabText}>Scan</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.tabItem}
          activeOpacity={0.75}
          onPress={() => router.replace('/students/progress_student')}
        >
          <Ionicons name="bar-chart-outline" size={20} color={colors.secondary} />
          <Text style={styles.tabText}>Progress</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.tabItem}
          activeOpacity={0.75}
          onPress={() => router.replace('/students/consult_student')}
        >
          <Ionicons name="chatbox-outline" size={20} color={colors.secondary} />
          <Text style={styles.tabText}>Consult</Text>
        </TouchableOpacity>
      </View>

      {null}
      <Modal
        visible={accountSheetOpen}
        transparent
        animationType="fade"
        onRequestClose={closeAccountFlow}
      >
        <View style={styles.modalBackdrop}>
          <Pressable style={styles.modalDismiss} onPress={closeAccountFlow} />
          <View style={styles.sheetContainer}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Your account</Text>

            <View style={styles.profileCard}>
              <Text style={styles.profileName}>{accountInfo.fullName}</Text>
              <Text style={styles.profileEmail}>{accountInfo.email}</Text>
            </View>

            <Pressable
              accessibilityRole="button"
              onPress={handleOpenLogoutConfirm}
              style={({ pressed }) => [
                styles.secondaryButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.secondaryButtonText}>Logout</Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={closeAccountFlow}
              style={({ pressed }) => [
                styles.secondaryButton,
                styles.buttonSpacing,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.secondaryButtonText}>Close</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {null}
      <Modal
        visible={logoutConfirmOpen}
        transparent
        animationType="fade"
        onRequestClose={handleStaySignedIn}
      >
        <View style={styles.modalBackdrop}>
          <Pressable style={styles.modalDismiss} onPress={handleStaySignedIn} />
          <View style={styles.sheetContainer}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Log out of ScanFusion?</Text>
            <Text style={styles.sheetSubtitle}>
              Your learning progress will be here when you return.
            </Text>

            <Pressable
              accessibilityRole="button"
              disabled={loggingOut}
              onPress={handleConfirmLogout}
              style={({ pressed }) => [
                styles.primaryButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.primaryButtonText}>
                {loggingOut ? 'Logging out...' : 'Log out'}
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              disabled={loggingOut}
              onPress={handleStaySignedIn}
              style={({ pressed }) => [
                styles.secondaryButton,
                styles.buttonSpacing,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.secondaryButtonText}>Stay signed in</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

/*
    setReadingQrImage(true);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 1,
      });
      if (result.canceled) return;

      const imageUri = result.assets?.[0]?.uri;
      if (!imageUri) {
        throw new Error('The selected image could not be opened.');
      }

      setScannedTopic(null);
      const barcodes = await scanFromURLAsync(imageUri, ['qr']);
      const token = barcodes.find(
        (barcode) => typeof barcode.data === 'string' && barcode.data.trim(),
      )?.data;

      if (!token) {
        setScanError(
          'No QR code was found in that image. Choose a clear image showing the full QR code.',
        );
        return;
      }

      scanLockRef.current = true;
      await processScannedCode(token);
    } catch (error) {
      console.error('Could not read uploaded QR image:', error);
      setScanError(
        error?.message ||
          'Could not read that image. Choose a different QR code image and try again.',
      );
    } finally {
      setReadingQrImage(false);
    }
  };

  const handleBarcodeScanned = ({ data }) => {
    if (scanLockRef.current || scanningBusy) return;
    scanLockRef.current = true;
    processScannedCode(data);
  };

  const handleOpenScannedTopic = () => {
    const topicId = scannedTopic?.topicId;
    if (topicId) {
      router.push({
        pathname: '/students/learn_student',
        params: { topicId: String(topicId) },
      });
      return;
    }
    router.push('/students/learn_student');
  };

  const handleScanAgain = async () => {
    setScannedTopic(null);
    setScanError('');
    scanLockRef.current = false;
    setCameraReady(false);
    if (!permission?.granted) {
      const res = await requestPermission();
      if (!res.granted) return;
    }
    setScannerActive(true);
  };

  const openAccountSheet = () => {
    setLogoutConfirmOpen(false);
    setAccountSheetOpen(true);
  };

  const closeAccountFlow = () => {
    setAccountSheetOpen(false);
    setLogoutConfirmOpen(false);
  };

  const handleOpenLogoutConfirm = () => {
    setAccountSheetOpen(false);
    setLogoutConfirmOpen(true);
  };

  const handleStaySignedIn = () => {
    setLogoutConfirmOpen(false);
  };

  const handleConfirmLogout = async () => {
    try {
      setLoggingOut(true);
      await AsyncStorage.multiRemove(['user', 'token', 'auth_token']);
      setLogoutConfirmOpen(false);
      setAccountSheetOpen(false);
      setSignedOut(true);
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setLoggingOut(false);
    }
  };

  const handleSignInAgain = () => {
    setSignedOut(false);
    router.replace('/login');
  };

  if (signedOut) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <StatusBar barStyle="dark-content" backgroundColor={colors.white} />

        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.brandMark}>
              <Ionicons name="scan-outline" size={20} color={colors.white} />
            </View>
            <View style={styles.brandCopy}>
              <Text style={styles.brandName}>ScanFusion</Text>
              <Text style={styles.brandRole}>STUDENT</Text>
            </View>
          </View>
        </View>

        <ScrollView
          style={styles.signedOutScroll}
          contentContainerStyle={styles.signedOutContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.eyebrow}>SCANFUSION</Text>
          <Text style={styles.title}>You&apos;re signed out</Text>
          <Text style={styles.subtitle}>Your learning progress is saved.</Text>

          <View style={styles.signedOutCard}>
            <View style={styles.checkCircle}>
              <Ionicons name="checkmark" size={21} color={colors.green} />
            </View>
            <Text style={styles.signedOutTitle}>See you soon</Text>
            <Text style={styles.signedOutText}>
              Sign in again to explore the student experience again.
            </Text>

            <Pressable
              accessibilityRole="button"
              onPress={handleSignInAgain}
              style={({ pressed }) => [
                styles.primaryButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.primaryButtonText}>Sign in again</Text>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  const statusLabel = readingQrImage
    ? 'Reading QR image…'
    : scanningBusy
      ? 'Checking QR code…'
      : scannerActive
        ? cameraReady
          ? 'Point camera at a QR code'
          : 'Starting camera…'
        : 'Camera is off';

  if (scannerActive && permission?.granted) {
    return (
      <View style={styles.cameraOnlyScreen}>
        <StatusBar barStyle="light-content" backgroundColor="#000000" />
        <CameraView
          style={styles.cameraOnlyPreview}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={handleBarcodeScanned}
          onCameraReady={() => setCameraReady(true)}
          onMountError={({ message }) => {
            console.error('Camera preview failed to start:', message);
            setCameraReady(false);
            setScannerActive(false);
            setScanError(`Camera failed to start: ${message}`);
          }}
        />
        <View pointerEvents="box-none" style={styles.cameraOnlyControls}>
          <Text style={styles.cameraOnlyStatus}>{statusLabel}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Stop camera scanner"
            onPress={() => {
              scanLockRef.current = false;
              setCameraReady(false);
              setScannerActive(false);
            }}
            style={({ pressed }) => [
              styles.cameraOnlyStopButton,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.cameraOnlyStopText}>Stop scanner</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.white} />

      {null}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.brandMark}>
            <Ionicons name="scan-outline" size={20} color={colors.white} />
          </View>
          <View style={styles.brandCopy}>
            <Text style={styles.brandName}>ScanFusion</Text>
            <Text style={styles.brandRole}>STUDENT</Text>
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open account menu"
          onPress={openAccountSheet}
          hitSlop={8}
          style={({ pressed }) => [
            styles.profileButton,
            pressed && styles.pressed,
          ]}
        >
          <Ionicons name="person-outline" size={20} color={colors.text} />
        </Pressable>
      </View>

      {null}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.eyebrow}>QUICK ACCESS</Text>
        <Text style={styles.title}>Scan a topic QR</Text>
        <Text style={styles.subtitle}>Point your camera at a topic QR code</Text>

        {scanError ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>{scanError}</Text>
          </View>
        ) : null}

        {null}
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

          <View style={styles.statusPill}>
            <Text style={styles.cameraStatus}>{statusLabel}</Text>
          </View>
        </View>

        {scannedTopic ? (
          <View style={styles.resultCard}>
            <Text style={styles.resultKicker}>SCANNED RESULT</Text>
            <Text style={styles.resultTitle}>{scannedTopic.title}</Text>
            {scannedTopic.subject || scannedTopic.weekLabel ? (
              <Text style={styles.resultMeta}>
                {[scannedTopic.subject, scannedTopic.weekLabel]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
            ) : null}
            <Text style={styles.resultRaw} numberOfLines={2}>
              Code: {scannedTopic.rawValue}
            </Text>

            <View style={styles.resultActions}>
              <TouchableOpacity
                style={styles.resultPrimaryBtn}
                activeOpacity={0.85}
                onPress={handleOpenScannedTopic}
              >
                <Text style={styles.primaryBtnText}>Open Topic</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.resultSecondaryBtn}
                activeOpacity={0.85}
                onPress={handleScanAgain}
              >
                <Text style={styles.secondaryBtnText}>Scan again</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}

        <TouchableOpacity
          style={[
            styles.primaryBtn,
            (scanningBusy || readingQrImage) && styles.disabledButton,
          ]}
          activeOpacity={0.85}
          disabled={scanningBusy || readingQrImage}
          onPress={handleToggleScanner}
        >
          <Ionicons name="scan-outline" size={18} color={colors.white} />
          <Text style={styles.primaryBtnText}>
            {scannerActive ? 'Stop scanner' : 'Start scanner'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.secondaryBtn,
            (scanningBusy || readingQrImage) && styles.disabledButton,
          ]}
          activeOpacity={0.85}
          disabled={scanningBusy || readingQrImage}
          onPress={handleUploadQrImage}
        >
          <Ionicons name="image-outline" size={18} color={colors.blue} />
          <Text style={styles.secondaryBtnText}>
            {readingQrImage ? 'Reading QR image…' : 'Upload QR image'}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {null}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={styles.tabItem}
          activeOpacity={0.75}
          onPress={() => router.replace('/students/dashboard_student')}
        >
          <Ionicons name="home-outline" size={20} color={colors.secondary} />
          <Text style={styles.tabText}>Home</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.tabItem}
          activeOpacity={0.75}
          onPress={() => router.replace('/students/learn_student')}
        >
          <Ionicons name="book-outline" size={20} color={colors.secondary} />
          <Text style={styles.tabText}>Learn</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.tabItem} activeOpacity={1}>
          <View style={styles.scanActiveWrap}>
            <View style={styles.scanTabBox}>
              <Ionicons name="scan" size={20} color={colors.white} />
            </View>
          </View>
          <Text style={styles.activeTabText}>Scan</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.tabItem}
          activeOpacity={0.75}
          onPress={() => router.replace('/students/progress_student')}
        >
          <Ionicons name="bar-chart-outline" size={20} color={colors.secondary} />
          <Text style={styles.tabText}>Progress</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.tabItem}
          activeOpacity={0.75}
          onPress={() => router.replace('/students/consult_student')}
        >
          <Ionicons name="chatbox-outline" size={20} color={colors.secondary} />
          <Text style={styles.tabText}>Consult</Text>
        </TouchableOpacity>
      </View>

      {null}
      <Modal
        visible={accountSheetOpen}
        transparent
        animationType="fade"
        onRequestClose={closeAccountFlow}
      >
        <View style={styles.modalBackdrop}>
          <Pressable style={styles.modalDismiss} onPress={closeAccountFlow} />
          <View style={styles.sheetContainer}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Your account</Text>

            <View style={styles.profileCard}>
              <Text style={styles.profileName}>{accountInfo.fullName}</Text>
              <Text style={styles.profileEmail}>{accountInfo.email}</Text>
            </View>

            <Pressable
              accessibilityRole="button"
              onPress={handleOpenLogoutConfirm}
              style={({ pressed }) => [
                styles.secondaryButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.secondaryButtonText}>Logout</Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={closeAccountFlow}
              style={({ pressed }) => [
                styles.secondaryButton,
                styles.buttonSpacing,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.secondaryButtonText}>Close</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {null}
      <Modal
        visible={logoutConfirmOpen}
        transparent
        animationType="fade"
        onRequestClose={handleStaySignedIn}
      >
        <View style={styles.modalBackdrop}>
          <Pressable style={styles.modalDismiss} onPress={handleStaySignedIn} />
          <View style={styles.sheetContainer}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Log out of ScanFusion?</Text>
            <Text style={styles.sheetSubtitle}>
              Your learning progress will be here when you return.
            </Text>

            <Pressable
              accessibilityRole="button"
              disabled={loggingOut}
              onPress={handleConfirmLogout}
              style={({ pressed }) => [
                styles.primaryButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.primaryButtonText}>
                {loggingOut ? 'Logging out...' : 'Log out'}
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              disabled={loggingOut}
              onPress={handleStaySignedIn}
              style={({ pressed }) => [
                styles.secondaryButton,
                styles.buttonSpacing,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.secondaryButtonText}>Stay signed in</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}*/

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.white,
    paddingHorizontal: 19,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  brandMark: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
    backgroundColor: colors.navy,
    marginRight: 12,
  },
  brandCopy: {
    flex: 1,
  },
  brandName: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '800',
    lineHeight: 21,
  },
  brandRole: {
    color: colors.secondary,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
    marginTop: 2,
  },
  profileButton: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.lightBlue,
    marginLeft: 12,
  },
  pressed: {
    opacity: 0.78,
  },
  disabledButton: {
    opacity: 0.6,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 19,
    paddingTop: 20,
    paddingBottom: 24,
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.3,
    color: colors.blue,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: colors.text,
    lineHeight: 38,
    marginTop: 5,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.secondary,
    marginTop: 4,
    marginBottom: 16,
  },
  errorCard: {
    backgroundColor: '#FEF2F2',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#FECACA',
    padding: 12,
    marginBottom: 14,
  },
  errorText: {
    color: '#991B1B',
    fontSize: 13,
    lineHeight: 18,
  },
  cameraOnlyScreen: {
    flex: 1,
    backgroundColor: '#000000',
  },
  cameraOnlyPreview: {
    flex: 1,
  },
  cameraOnlyControls: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 56,
    paddingBottom: 36,
  },
  cameraOnlyStatus: {
    overflow: 'hidden',
    borderRadius: 999,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    color: colors.white,
    fontSize: 14,
    fontWeight: '700',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  cameraOnlyStopButton: {
    borderRadius: 999,
    backgroundColor: colors.blue,
    paddingHorizontal: 24,
    paddingVertical: 14,
  },
  cameraOnlyStopText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '700',
  },
  viewportCard: {
    position: 'relative',
    backgroundColor: '#0A1326',
    borderRadius: 17,
    paddingVertical: 24,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    minHeight: 274,
  },
  reticleBox: {
    width: 196,
    height: 196,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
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
    backgroundColor: 'rgba(148, 163, 184, 0.18)',
  },
  gridRows: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'space-evenly',
  },
  hLine: {
    height: 1,
    width: '100%',
    backgroundColor: 'rgba(148, 163, 184, 0.18)',
  },
  corner: {
    position: 'absolute',
    width: 40,
    height: 40,
    borderColor: '#93C5FD',
  },
  topLeft: {
    top: 10,
    left: 10,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderTopLeftRadius: 4,
  },
  topRight: {
    top: 10,
    right: 10,
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderTopRightRadius: 4,
  },
  bottomLeft: {
    bottom: 10,
    left: 10,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderBottomLeftRadius: 4,
  },
  bottomRight: {
    bottom: 10,
    right: 10,
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderBottomRightRadius: 4,
  },
  statusPill: {
    backgroundColor: 'rgba(10, 19, 38, 0.72)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  cameraStatus: {
    fontSize: 13,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  resultCard: {
    backgroundColor: colors.white,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 15,
    marginBottom: 14,
  },
  resultKicker: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.4,
    color: colors.blue,
  },
  resultTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
    marginTop: 4,
  },
  resultMeta: {
    fontSize: 12,
    color: colors.secondary,
    marginTop: 2,
  },
  resultRaw: {
    fontSize: 12,
    color: colors.secondary,
    marginTop: 6,
  },
  resultActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  resultPrimaryBtn: {
    flex: 1,
    backgroundColor: colors.blue,
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultSecondaryBtn: {
    flex: 1,
    backgroundColor: colors.lightBlue,
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.blue,
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 14,
    marginBottom: 10,
  },
  primaryBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.white,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.lightBlue,
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 14,
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.blue,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 8,
    paddingBottom: 12,
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 58,
  },
  scanActiveWrap: {
    backgroundColor: colors.lightBlue,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 14,
    marginBottom: 2,
  },
  scanTabBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.secondary,
  },
  activeTabText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.blue,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  modalDismiss: {
    flex: 1,
  },
  sheetContainer: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 19,
    paddingTop: 10,
    paddingBottom: 22,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  sheetHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetTitle: {
    color: colors.text,
    fontSize: 19,
    fontWeight: '800',
    lineHeight: 24,
  },
  sheetSubtitle: {
    marginTop: 4,
    color: colors.secondary,
    fontSize: 13,
    lineHeight: 18,
  },
  profileCard: {
    marginTop: 12,
    marginBottom: 12,
    paddingHorizontal: 13,
    paddingVertical: 13,
    borderRadius: 17,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  profileName: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  profileEmail: {
    marginTop: 2,
    color: colors.secondary,
    fontSize: 12,
  },
  primaryButton: {
    alignSelf: 'stretch',
    marginTop: 14,
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '700',
  },
  secondaryButton: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: colors.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonSpacing: {
    marginTop: 8,
  },
  secondaryButtonText: {
    color: colors.blue,
    fontSize: 13,
    fontWeight: '700',
  },
  signedOutScroll: {
    flex: 1,
  },
  signedOutContent: {
    paddingHorizontal: 19,
    paddingTop: 20,
    paddingBottom: 24,
  },
  signedOutCard: {
    paddingHorizontal: 15,
    paddingVertical: 18,
    borderRadius: 17,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  checkCircle: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.softGreenBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signedOutTitle: {
    marginTop: 12,
    color: colors.text,
    fontSize: 19,
    fontWeight: '800',
  },
  signedOutText: {
    marginTop: 4,
    color: colors.secondary,
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
});

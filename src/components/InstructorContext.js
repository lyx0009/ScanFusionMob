import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createInstructorConsultation,
  deleteInstructorConsultation,
  fetchAcademicSettings,
  fetchInstructorConsultations,
  fetchInstructorDashboard,
  fetchInstructorIdentity,
  fetchInstructorSubjects,
  normalizeConsultation,
  updateInstructorConsultation,
} from '../api/Instructor/instructor_api';

const InstructorContext = createContext(null);

const DEFAULT_PROFILE = {
  fullName: '',
  displayName: 'Instructor',
  firstName: '',
  email: '',
  departmentName: '',
  roleLabel: 'Instructor',
  institution: '',
};

export function formatTermLabel(semester, schoolYear, fallback = '') {
  const sem = String(semester ?? '').trim().toLowerCase();
  const sy = String(schoolYear ?? '').trim().replace(/[-–—]/g, '–');
  let semLabel = '';
  if (sem.includes('2nd')) semLabel = '2nd semester';
  else if (sem.includes('summer')) semLabel = 'Summer semester';
  else if (sem.includes('1st')) semLabel = '1st semester';
  else if (sem) semLabel = `${sem.charAt(0).toUpperCase()}${sem.slice(1)}`;
  if (!semLabel && !sy) return fallback;
  return [semLabel, sy ? `/ ${sy}` : ''].filter(Boolean).join(' ').replace(' / ', ' · ');
}

function computeFullName(me) {
  if (!me) return '';
  if (me.full_name) return String(me.full_name).trim();
  if (me.name) return String(me.name).trim();
  return [me.first_name, me.middle_name, me.last_name].filter(Boolean).join(' ').trim();
}

function computeDisplayName(fullName) {
  const trimmed = String(fullName ?? '').trim();
  if (!trimmed) return DEFAULT_PROFILE.displayName;
  const parts = trimmed.split(/\s+/);
  const salutation = /^(dr|prof|mr|mrs|ms|engr)\.?$/i.test(parts[0]) ? parts[0].replace(/\.?$/, '.') : null;
  if (salutation) {
    const surname = parts.length > 1 ? parts[parts.length - 1] : '';
    return `${salutation} ${surname}`.trim();
  }
  return `Prof. ${parts[parts.length - 1]}`;
}

function computeDepartmentName(me) {
  if (!me) return '';
  const dept = me.department;
  if (dept && typeof dept === 'object') return dept.department_name ?? dept.name ?? '';
  if (typeof dept === 'string') return dept;
  if (Array.isArray(me.departments) && me.departments.length > 0) {
    return me.departments
      .map((item) => item?.department_name ?? item?.name ?? '')
      .filter(Boolean)
      .join(', ');
  }
  return me.department_name ?? '';
}

function computeInstitution(me) {
  if (!me) return '';
  const raw = me.institution ?? me.campus ?? me.school ?? me.organization;
  if (raw && typeof raw === 'object') return raw.name ?? '';
  return raw ? String(raw) : '';
}

function sortSlots(list) {
  return [...list].sort(
    (a, b) =>
      String(a.date ?? '').localeCompare(String(b.date ?? '')) ||
      String(a.startTime ?? '').localeCompare(String(b.startTime ?? '')),
  );
}

function applyList(nextList) {
  const sorted = sortSlots(nextList);
  return { list: sorted, next: sorted[0] ?? null, weekCount: sorted.length };
}

export function InstructorProvider({ children }) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const [profile, setProfile] = useState(DEFAULT_PROFILE);
  const [termLabel, setTermLabel] = useState('');
  const [subjects, setSubjects] = useState([]);
  const [consultations, setConsultations] = useState({ next: null, weekCount: 0, list: [], upcoming: [], past: [] });
  const [activity, setActivity] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [dashboardStats, setDashboardStats] = useState({ subjects: 0, topics: 0, materials: 0 });

  const mountedRef = useRef(true);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    setErrorMessage('');

    try {
      const cachedUserRaw = AsyncStorage.getItem('user').catch(() => null);

      const [me, settings, cachedUser] = await Promise.all([
        fetchInstructorIdentity(),
        fetchAcademicSettings().catch(() => ({})),
        cachedUserRaw,
      ]);

      let cached = null;
      try {
        cached = cachedUser ? JSON.parse(cachedUser) : null;
      } catch {
        cached = null;
      }
      const identity = me ?? cached;

      const fullName = computeFullName(identity);
      setProfile({
        fullName,
        displayName: computeDisplayName(fullName),
        firstName: identity?.first_name ?? '',
        email: identity?.email ?? '',
        departmentName: computeDepartmentName(identity),
        roleLabel: identity?.role ? String(identity.role).replace(/_/g, ' ') : 'Instructor',
        institution: computeInstitution(identity),
      });
      setTermLabel(formatTermLabel(settings?.defaultSemester, settings?.defaultSchoolYear, ''));

      const [subjectRows, consultData, dashboardData] = await Promise.all([
        fetchInstructorSubjects().catch(() => null),
        fetchInstructorConsultations().catch(() => null),
        fetchInstructorDashboard().catch(() => null),
      ]);
      if (!mountedRef.current) return;

      if (Array.isArray(subjectRows)) setSubjects(subjectRows);
      if (consultData) setConsultations(consultData);
      if (dashboardData) {
        setActivity(dashboardData.recentActivity ?? []);
        setDashboardStats(dashboardData.stats ?? { subjects: 0, topics: 0, materials: 0 });
      }
      setNotifications([]);

      if (subjectRows === null) {
        setErrorMessage(
          'Could not load your subjects from the server. Pull down to refresh, or check your connection.',
        );
      }
    } catch (error) {
      if (!mountedRef.current) return;
      setErrorMessage(
        error?.response?.data?.message ||
        error?.message ||
        'Could not sync your dashboard from the server.',
      );
    } finally {
      if (mountedRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    // Defer the first fetch so state is never set synchronously inside the
    // effect body (avoids cascading renders on mount).
    const timer = setTimeout(() => load(false), 0);
    return () => {
      mountedRef.current = false;
      clearTimeout(timer);
    };
  }, [load]);

  const metrics = useMemo(() => {
    const subjectCount = subjects.length;
    const studentTotal = subjects.reduce((sum, s) => sum + (Number(s.students) || 0), 0);
    const topicTotal = subjects.reduce((sum, s) => sum + (Number(s.topics) || 0), 0);
    const materialTotal = subjects.reduce((sum, s) => sum + (Number(s.materials) || 0), 0);
    return {
      subjects: Math.max(subjectCount, Number(dashboardStats.subjects) || 0),
      students: studentTotal,
      topics: Math.max(topicTotal, Number(dashboardStats.topics) || 0),
      materials: Math.max(materialTotal, Number(dashboardStats.materials) || 0),
    };
  }, [subjects, dashboardStats]);

  const unreadNotifications = useMemo(
    () => notifications.filter((item) => !item.read).length,
    [notifications],
  );

  /* -------------------------- consultation actions -------------------------- */

  const addConsultation = useCallback(async (slot) => {
    const created = await createInstructorConsultation(slot);
    let normalized = created;
    if (normalized && normalized.id != null) {
      setConsultations((prev) => {
        const merged = [...(prev.list ?? []).filter((item) => item.id !== normalized.id), normalized];
        return { ...prev, ...applyList(merged) };
      });
      return normalized;
    }
    // Backend reply lacked the created row — reload the availability list.
    const fresh = await fetchInstructorConsultations();
    if (fresh) {
      setConsultations(fresh);
      return fresh.list[fresh.list.length - 1] ?? null;
    }
    return normalized;
  }, []);

  const updateConsultation = useCallback(async (id, slot) => {
    const updated = await updateInstructorConsultation(id, slot);
    if (updated && updated.id != null) {
      setConsultations((prev) => {
        const nextList = (prev.list ?? []).map((item) => (item.id === id ? updated : item));
        return { ...prev, ...applyList(nextList) };
      });
    } else {
      const fresh = await fetchInstructorConsultations();
      if (fresh) setConsultations(fresh);
    }
    return updated;
  }, []);

  const removeConsultation = useCallback(async (id) => {
    await deleteInstructorConsultation(id);
    setConsultations((prev) => {
      const nextList = (prev.list ?? []).filter((item) => item.id !== id);
      return { ...prev, ...applyList(nextList) };
    });
  }, []);

  /* --------------------------------- value --------------------------------- */

  const value = useMemo(
    () => ({
      loading,
      refreshing,
      errorMessage,
      profile,
      termLabel,
      subjects,
      metrics,
      consultations,
      activity,
      notifications,
      unreadNotifications,
      refresh: () => load(true),
      reload: () => load(false),
      addConsultation,
      updateConsultation,
      removeConsultation,
    }),
    [
      loading,
      refreshing,
      errorMessage,
      profile,
      termLabel,
      subjects,
      metrics,
      consultations,
      activity,
      notifications,
      unreadNotifications,
      load,
      addConsultation,
      updateConsultation,
      removeConsultation,
    ],
  );

  return <InstructorContext.Provider value={value}>{children}</InstructorContext.Provider>;
}

export function useInstructor() {
  const ctx = useContext(InstructorContext);
  if (!ctx) {
    throw new Error('useInstructor must be used inside an InstructorProvider');
  }
  return ctx;
}

export function greetingForNow(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function dateLabelForNow(date = new Date()) {
  try {
    return date
      .toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
      .toUpperCase();
  } catch {
    return '';
  }
}

export { normalizeConsultation };

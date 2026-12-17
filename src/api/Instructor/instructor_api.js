import axiosInstance from '../../helpers/axiosInstance';
import {
  getMeAPI,
  getSettingsAPI,
  getAllPages,
  normalizePcSubject,
  personName,
  toList,
  getApiErrorMessage,
} from '../ProgramChair/programchair_api';

export { getMeAPI, getSettingsAPI, personName, getApiErrorMessage };

/* ------------------------------------------------------------------ */
/* Lookup constants                                                    */
/* ------------------------------------------------------------------ */

export const INSTRUCTOR_YEAR_LEVELS = ['1st Year', '2nd Year', '3rd Year', '4th Year'];
export const INSTRUCTOR_SEMESTERS = ['1st Semester', '2nd Semester', 'Summer'];
export const MATERIAL_TYPES = ['pdf', 'ppt', 'video'];

/* ------------------------------------------------------------------ */
/* Normalizers                                                         */
/* ------------------------------------------------------------------ */

/** Normalize an instructor subject row (matches GET /instructor/subjects). */
export function normalizeInstructorSubject(item, index) {
  const base = normalizePcSubject(item, index);
  return {
    ...base,
    code: String(item?.subject_code ?? base.code ?? ''),
    title: String(item?.subject_name ?? base.title ?? ''),
    students: Number(item?.students ?? item?.students_count ?? base.enrollmentCount ?? 0),
    topics: Number(item?.topics ?? item?.topics_count ?? item?.topic_count ?? 0),
    materials: Number(item?.materials ?? item?.materials_count ?? item?.material_count ?? 0),
    semester: String(item?.semester ?? ''),
    schoolYear: String(item?.school_year ?? ''),
    semesterLabel: String(item?.semester ?? ''),
  };
}

/** Convert a backend availability row into the slot shape used by the UI. */
export function normalizeConsultation(item) {
  if (!item) return null;
  const dateRaw = item?.date ?? item?.consultation_date ?? item?.scheduled_date ?? null;
  const start = item?.start_time ?? item?.start ?? '';
  const end = item?.end_time ?? item?.end ?? '';
  const date = dateRaw ? new Date(dateRaw) : null;
  const valid = date && !Number.isNaN(date.getTime());
  const isForAll = item?.is_for_all === undefined ? true : Boolean(item.is_for_all);
  const yearLevel = item?.year_level ?? item?.subject_year_level ?? '';
  const section = item?.section ?? item?.subject_section ?? '';
  const subjectCode = item?.subject_code ?? item?.subject?.subject_code ?? '';
  const subjectName = item?.subject_name ?? item?.subject?.subject_name ?? '';
  const departmentCode = item?.department_code ?? item?.department?.department_code ?? '';
  let audience = item?.audience ?? '';
  if (!audience) {
    if (isForAll) {
      audience = 'All students';
    } else if (subjectCode || subjectName) {
      audience = subjectCode ? `Subject ${subjectCode}` : String(subjectName);
    } else {
      const parts = [yearLevel, section ? `Section ${section}` : ''].filter(Boolean);
      audience = parts.length > 0 ? parts.join(' · ') : 'Selected students';
    }
  }
  return {
    id: item?.id ?? null,
    date: valid ? formatISODate(date) : String(dateRaw ?? '').slice(0, 10),
    startTime: String(start).slice(0, 5),
    endTime: String(end).slice(0, 5),
    dateLabel: item?.date_label ?? item?.day ?? (valid ? formatMediumDate(date) : ''),
    shortDateLabel: valid ? formatShortDate(date) : item?.date_label ?? '',
    timeLabel: item?.time_label ?? formatTimeRange(start, end),
    note: item?.note ?? '',
    audience,
    isForAll,
    departmentId: item?.department_id ?? null,
    departmentCode,
    yearLevel,
    section,
    subjectId: item?.subject_id ?? item?.subject?.id ?? null,
    subjectCode,
    subjectName,
  };
}

function normalizeRecentActivity(item, index) {
  const rawStatus = String(item?.status ?? item?.action ?? item?.type ?? 'viewed').toLowerCase();
  const isCompleted = rawStatus.includes('complete');
  const updatedAt = item?.updated_at ?? item?.created_at ?? null;
  const parsedDate = updatedAt ? new Date(updatedAt) : null;
  return {
    id: item?.id ?? `activity-${index}`,
    studentName: personName(item) || personName(item?.student) || 'Student',
    action: isCompleted ? 'Completed' : 'Viewed',
    status: isCompleted ? 'completed' : 'viewed',
    topicTitle: item?.topic_title ?? item?.topic_name ?? '',
    subjectName: item?.subject_name ?? '',
    subjectCode: item?.subject_code ?? '',
    score: item?.score != null ? Number(item.score) : null,
    timeLabel: item?.time_label ?? (parsedDate && !Number.isNaN(parsedDate.getTime()) ? formatShortDate(parsedDate) : ''),
    createdAt: updatedAt,
  };
}



export function normalizeSyllabusTopic(item, index) {
  return {
    id: item?.id ?? `topic-${index}`,
    subjectId: item?.subject_id ?? null,
    week: Number(item?.week_number ?? item?.week ?? index + 1),
    weekLabel: item?.week_label ?? '',
    title: item?.topic_title ?? item?.title ?? item?.name ?? 'Untitled topic',
    summary: item?.summary ?? item?.description ?? '',
    objectives: item?.objectives ?? '',
    instructorSummary: item?.instructor_summary ?? '',
    studyInstructions: item?.study_instructions ?? '',
    keyConcepts: item?.key_concepts ?? '',
    locked: Boolean(item?.is_locked ?? item?.locked ?? false),
    token: item?.token ?? item?.qr_code ?? '',
  };
}

export function normalizeMaterial(item, index) {
  const rawType = String(item?.type ?? item?.material_type ?? 'pdf').toLowerCase();
  const type = rawType === 'presentation' ? 'ppt' : rawType;
  return {
    id: item?.id ?? `material-${index}`,
    topicId: item?.topic_id ?? null,
    type,
    title: item?.label ?? item?.title ?? item?.name ?? 'Untitled material',
    caption: item?.caption ?? item?.description ?? '',
    filePath: item?.file_path ?? '',
    originalName: item?.original_name ?? '',
    sizeBytes: item?.size_bytes != null ? Number(item.size_bytes) : null,
    sizeLabel: formatFileSize(item?.size_bytes),
  };
}

/* ------------------------------------------------------------------ */
/* Date/time + formatting helpers                                      */
/* ------------------------------------------------------------------ */

export function formatISODate(date) {
  if (!date || Number.isNaN(date.getTime())) return '';
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatMediumDate(date) {
  if (!date || Number.isNaN(date.getTime())) return '';
  try {
    return date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  } catch {
    return '';
  }
}

export function formatShortDate(date) {
  if (!date || Number.isNaN(date.getTime())) return '';
  try {
    return date.toLocaleDateString('en-US', { weekday: 'short', month: 'long', day: 'numeric' });
  } catch {
    return '';
  }
}

export function formatTimeValue(value) {
  if (!value) return '';
  const str = String(value).trim();
  if (/am|pm/i.test(str)) return str.toUpperCase();
  const match = str.match(/^(\d{1,2}):(\d{2})/);
  if (!match) return str;
  let hours = Number(match[1]);
  const minutes = match[2];
  const suffix = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  return `${hours}:${minutes} ${suffix}`;
}

export function formatTimeRange(start, end) {
  const a = formatTimeValue(start);
  const b = formatTimeValue(end);
  if (!a && !b) return '';
  if (a && b) return `${a}–${b}`;
  return a || b;
}

export function formatFileSize(bytes) {
  const n = Number(bytes);
  if (!Number.isFinite(n) || n <= 0) return '';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

/* ------------------------------------------------------------------ */
/* Identity + settings                                                 */
/* ------------------------------------------------------------------ */

/** Resolve the current user; falls back to the user cached at login. */
export async function fetchInstructorIdentity() {
  try {
    const me = await getMeAPI();
    if (me && (me.id || me.first_name || me.last_name || me.name || me.full_name)) return me;
  } catch {
    // fall through to cached identity
  }
  return null;
}

export async function fetchAcademicSettings() {
  return getSettingsAPI();
}

/* ------------------------------------------------------------------ */
/* Dashboard + subjects                                                */
/* ------------------------------------------------------------------ */

/** Dashboard endpoint: stats, upcoming availability and recent activity. */
export async function fetchInstructorDashboard() {
  try {
    const response = await axiosInstance.get('/instructor/dashboard');
    const data = response.data?.data ?? response.data ?? {};
    return {
      stats: {
        subjects: Number(data?.stats?.total_subjects ?? data?.stats?.subjects ?? 0),
        topics: Number(data?.stats?.total_topics ?? data?.stats?.topics ?? 0),
        materials: Number(data?.stats?.total_materials ?? data?.stats?.materials ?? 0),
      },
      upcomingAvailability: toList(data?.upcoming_availability)
        .map(normalizeConsultation)
        .filter(Boolean),
      recentActivity: toList(data?.recent_activity).map(normalizeRecentActivity),
    };
  } catch {
    return null;
  }
}

/** All subjects assigned to this instructor (paginated, normalized). */
export async function fetchInstructorSubjects() {
  try {
    const rows = await getAllPages('instructor/subjects');
    return rows.map(normalizeInstructorSubject);
  } catch {
    return null;
  }
}

/** Fetch one subject (with topic_count / material_count). */
export async function fetchInstructorSubject(subjectId) {
  if (!subjectId) return null;
  try {
    const response = await axiosInstance.get(`/instructor/subjects/${encodeURIComponent(subjectId)}`);
    return normalizeInstructorSubject(response.data?.data ?? response.data);
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ */
/* Availability (consultations) CRUD — /instructor/availability        */
/* ------------------------------------------------------------------ */

/** List availability: backend returns { data: { upcoming: [], past: [] } }. */
export async function fetchInstructorConsultations() {
  try {
    const response = await axiosInstance.get('/instructor/availability', { params: { per_page: 100 } });
    const payload = response.data?.data ?? response.data ?? {};
    const upcoming = toList(payload?.upcoming ?? payload?.data ?? payload);
    const past = toList(payload?.past);
    const list = [...upcoming, ...past].map(normalizeConsultation).filter(Boolean);
    return {
      list,
      upcoming: upcoming.map(normalizeConsultation).filter(Boolean),
      past: past.map(normalizeConsultation).filter(Boolean),
      next: upcoming.length > 0 ? normalizeConsultation(upcoming[0]) : null,
      weekCount: upcoming.length,
    };
  } catch {
    return null;
  }
}

/** Translate a UI slot into the backend availability payload. */
export function availabilityPayload(slot) {
  const audience = String(slot?.audience ?? '').toLowerCase();
  const isForAll =
    slot?.isForAll !== undefined
      ? Boolean(slot.isForAll)
      : audience.includes('subject') || audience.includes('section')
        ? false
        : true;
  const payload = {
    date: slot.date,
    start_time: slot.startTime,
    end_time: slot.endTime,
    note: slot.note ? String(slot.note).trim() : null,
    is_for_all: isForAll,
  };
  if (!isForAll) {
    if (slot.departmentId) payload.department_id = Number(slot.departmentId);
    if (slot.yearLevel) payload.year_level = slot.yearLevel;
    if (slot.section) payload.section = String(slot.section).toUpperCase();
    if (slot.subjectId) payload.subject_id = Number(slot.subjectId);
  } else {
    // Explicitly clear the audience columns when switching back to "all students".
    payload.department_id = null;
    payload.year_level = null;
    payload.section = null;
    payload.subject_id = null;
  }
  return payload;
}

export async function createInstructorConsultation(slot) {
  const response = await axiosInstance.post('/instructor/availability', availabilityPayload(slot));
  return normalizeConsultation(response.data?.data ?? response.data);
}

export async function updateInstructorConsultation(id, slot) {
  const response = await axiosInstance.patch(
    `/instructor/availability/${encodeURIComponent(id)}`,
    availabilityPayload(slot),
  );
  return normalizeConsultation(response.data?.data ?? response.data);
}

export async function deleteInstructorConsultation(id) {
  const response = await axiosInstance.delete(`/instructor/availability/${encodeURIComponent(id)}`);
  return response.data;
}

/* ------------------------------------------------------------------ */
/* Syllabus topics — /instructor/subjects/{subject}/topics             */
/* ------------------------------------------------------------------ */

/** List syllabus topics for a subject. */
export async function fetchInstructorTopics(subjectId) {
  if (!subjectId) return null;
  try {
    const response = await axiosInstance.get(
      `/instructor/subjects/${encodeURIComponent(subjectId)}/topics`,
    );
    return toList(response.data?.data ?? response.data).map(normalizeSyllabusTopic);
  } catch {
    return null;
  }
}

function topicPayload(topic) {
  const payload = {
    week_number: Number(topic?.weekNumber ?? topic?.week) || 1,
    topic_title: String(topic?.title ?? '').trim(),
  };
  if (topic?.summary !== undefined) payload.summary = String(topic.summary ?? '').trim() || null;
  if (topic?.objectives !== undefined) payload.objectives = String(topic.objectives ?? '').trim() || null;
  if (topic?.instructorSummary !== undefined) {
    payload.instructor_summary = String(topic.instructorSummary ?? '').trim() || null;
  }
  if (topic?.studyInstructions !== undefined) {
    payload.study_instructions = String(topic.studyInstructions ?? '').trim() || null;
  }
  if (topic?.keyConcepts !== undefined) payload.key_concepts = String(topic.keyConcepts ?? '').trim() || null;
  return payload;
}

export async function createInstructorTopic(subjectId, topic) {
  const response = await axiosInstance.post(
    `/instructor/subjects/${encodeURIComponent(subjectId)}/topics`,
    topicPayload(topic),
  );
  return normalizeSyllabusTopic(response.data?.data ?? response.data);
}

export async function updateInstructorTopic(subjectId, topicId, topic) {
  const response = await axiosInstance.patch(
    `/instructor/subjects/${encodeURIComponent(subjectId)}/topics/${encodeURIComponent(topicId)}`,
    topicPayload(topic),
  );
  return normalizeSyllabusTopic(response.data?.data ?? response.data);
}

export async function deleteInstructorTopic(subjectId, topicId) {
  const response = await axiosInstance.delete(
    `/instructor/subjects/${encodeURIComponent(subjectId)}/topics/${encodeURIComponent(topicId)}`,
  );
  return response.data;
}

export async function toggleInstructorTopicLock(subjectId, topicId, isLocked) {
  const response = await axiosInstance.patch(
    `/instructor/subjects/${encodeURIComponent(subjectId)}/topics/${encodeURIComponent(topicId)}/lock`,
    { is_locked: Boolean(isLocked) },
  );
  return response.data?.data ?? response.data;
}

/** Upload a syllabus PDF and let the backend AI extract + optionally save topics. */
export async function parseInstructorSyllabus(subjectId, file, save = true) {
  const form = new FormData();
  form.append('save', save ? '1' : '0');
  form.append('file', {
    uri: file.uri,
    name: file.name ?? 'syllabus.pdf',
    type: file.mimeType ?? 'application/pdf',
  });
  const response = await axiosInstance.post(
    `/instructor/subjects/${encodeURIComponent(subjectId)}/syllabus/parse`,
    form,
    { headers: { 'Content-Type': 'multipart/form-data' } },
  );
  const payload = response.data?.data ?? response.data ?? {};
  return {
    saved: Boolean(payload.saved),
    topics: toList(payload.topics).map(normalizeSyllabusTopic),
  };
}

export async function lockInstructorWeek(subjectId, weekNumber, isLocked) {
  const response = await axiosInstance.patch(
    `/instructor/subjects/${encodeURIComponent(subjectId)}/topics/week/lock`,
    { week_number: Number(weekNumber), is_locked: Boolean(isLocked) },
  );
  return response.data;
}

/* ------------------------------------------------------------------ */
/* Learning materials — /instructor/subjects/{subject}/topics/{topic}   */
/* ------------------------------------------------------------------ */

/** Materials for one topic. */
export async function fetchInstructorTopicMaterials(subjectId, topicId) {
  if (!subjectId || !topicId) return null;
  try {
    const response = await axiosInstance.get(
      `/instructor/subjects/${encodeURIComponent(subjectId)}/topics/${encodeURIComponent(topicId)}/materials`,
    );
    return toList(response.data?.data ?? response.data).map(normalizeMaterial);
  } catch {
    return null;
  }
}

/**
 * Materials across every topic of a subject. The backend only exposes a
 * per-topic list, so we fetch topics first and fan out the material calls.
 */
export async function fetchInstructorMaterials(subjectId) {
  if (!subjectId) return null;
  const topics = await fetchInstructorTopics(subjectId);
  if (topics === null) return null;
  if (topics.length === 0) return [];
  const perTopic = await Promise.all(
    topics.map(async (topic) => {
      const rows = await fetchInstructorTopicMaterials(subjectId, topic.id);
      return (rows ?? []).map((material) => ({
        ...material,
        topicId: topic.id,
        topicTitle: topic.title,
      }));
    }),
  );
  return perTopic.flat();
}

/** Create a material record referencing an existing file path. */
export async function createInstructorMaterial(subjectId, topicId, draft) {
  const response = await axiosInstance.post(
    `/instructor/subjects/${encodeURIComponent(subjectId)}/topics/${encodeURIComponent(topicId)}/materials`,
    {
      type: draft.type,
      label: String(draft.title ?? '').trim(),
      file_path: draft.filePath ?? '',
    },
  );
  return normalizeMaterial(response.data?.data ?? response.data);
}

/** Upload a material file (multipart) to a topic. */
export async function uploadInstructorMaterial(subjectId, topicId, draft) {
  const form = new FormData();
  form.append('type', draft.type);
  form.append('label', String(draft.title ?? '').trim());
  form.append('file', {
    uri: draft.file.uri,
    name: draft.file.name ?? 'material',
    type: draft.file.mimeType ?? 'application/octet-stream',
  });
  const response = await axiosInstance.post(
    `/instructor/subjects/${encodeURIComponent(subjectId)}/topics/${encodeURIComponent(topicId)}/materials/upload`,
    form,
    { headers: { 'Content-Type': 'multipart/form-data' } },
  );
  return normalizeMaterial(response.data?.data ?? response.data);
}

export async function deleteInstructorMaterial(subjectId, topicId, materialId) {
  const response = await axiosInstance.delete(
    `/instructor/subjects/${encodeURIComponent(subjectId)}/topics/${encodeURIComponent(topicId)}/materials/${encodeURIComponent(materialId)}`,
  );
  return response.data;
}

/* ------------------------------------------------------------------ */
/* Analytics (derived client-side from real endpoints)                 */
/* ------------------------------------------------------------------ */

function normalizeQuizAttempt(item, index) {
  const date = item?.taken_at ?? item?.created_at ?? item?.date ?? null;
  const rawScore = Number(item?.score ?? item?.percentage ?? 0);
  const total = Number(item?.total ?? 0);
  // Backend stores percentage in `score` when submitted; guard for raw counts.
  const score = total > 0 && rawScore <= total ? Math.round((rawScore / total) * 100) : rawScore;
  return {
    id: item?.id ?? `quiz-${index}`,
    studentName: personName(item?.student ?? item?.student_name?.student ?? item?.student_name) || 'Student',
    topicTitle: item?.topic_title ?? item?.topic_name ?? item?.title ?? '',
    dateLabel: date ? formatShortDate(new Date(date)) : item?.date_label ?? '',
    score: Number.isFinite(score) ? Math.round(score) : 0,
  };
}

/** Per-subject analytics assembled from /subjects/{id}, /topics and progress data. */
export async function fetchInstructorSubjectAnalytics(subjectId) {
  if (!subjectId) return null;
  try {
    const [subjectRes, topicsRes] = await Promise.all([
      axiosInstance.get(`/instructor/subjects/${encodeURIComponent(subjectId)}`).catch(() => null),
      axiosInstance.get(`/instructor/subjects/${encodeURIComponent(subjectId)}/topics`).catch(() => null),
    ]);
    const subject = subjectRes?.data?.data ?? subjectRes?.data ?? {};
    const topics = toList(topicsRes?.data?.data ?? topicsRes?.data);
    const totalStudents = Number(subject?.students ?? subject?.students_count ?? subject?.enrollments_count ?? 0);
    const totalTopics = Number(subject?.topic_count ?? topics.length ?? 0);
    const totalMaterials = Number(subject?.material_count ?? 0);
    return {
      totalStudents,
      activeStudents: 0,
      topics: totalTopics,
      materials: totalMaterials,
      classAverage: 0,
      weekly: [],
      students: [],
      quizAttempts: [],
      topicList: topics.map(normalizeSyllabusTopic),
    };
  } catch {
    return null;
  }
}

/** Quiz attempts per subject are not exposed to instructors yet. */
export async function fetchInstructorQuizAttempts() {
  return [];
}

/* ------------------------------------------------------------------ */
/* Archived syllabi / notifications (not exposed on the backend yet)   */
/* ------------------------------------------------------------------ */

export async function fetchInstructorArchivedSyllabi() {
  return [];
}

export async function fetchInstructorNotifications() {
  return [];
}

export { normalizeQuizAttempt };

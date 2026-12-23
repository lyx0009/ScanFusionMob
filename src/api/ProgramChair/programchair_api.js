import axiosInstance from '../../helpers/axiosInstance';

const YEAR_LEVELS = ['1st Year', '2nd Year', '3rd Year', '4th Year'];
const SEMESTERS = ['1st Semester', '2nd Semester', 'Summer'];
const SCHOOL_YEARS = ['2024-2025', '2025-2026', '2026-2027', '2027-2028'];

/** Pull the first human-readable error message out of a Laravel/axios error. */
export function getApiErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  const data = error?.response?.data;
  const errors = data?.errors;
  if (errors && typeof errors === 'object') {
    const first = Object.values(errors).flat().find(Boolean);
    if (first) return String(first);
  }
  if (error?.code === 'ECONNABORTED' || /timeout/i.test(String(error?.message ?? ''))) {
    return 'The server took too long to respond. Check your connection and try again.';
  }
  if (!error?.response && error?.message === 'Network Error') {
    return 'Cannot reach the server. Check your connection and try again.';
  }
  return data?.message || error?.message || fallback;
}

/** The API returns paginators either flat or wrapped in `data`. */
export function toList(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

export function toPagination(payload) {
  return {
    current: Number(payload?.current_page ?? payload?.meta?.current_page ?? 1),
    last: Number(payload?.last_page ?? payload?.meta?.last_page ?? 1),
    total: Number(payload?.total ?? payload?.meta?.total ?? 0),
  };
}

/** Hard stop so a misbehaving paginator can never loop forever. */
const MAX_PAGES = 50;

/** Fetch every page of a paginated resource. `path` is relative to the base URL (no leading /). */
export async function getAllPages(path, params = {}) {
  const first = await axiosInstance.get(path, { params: { ...params, per_page: 100 } });
  const rows = [...toList(first.data)];
  const { last } = toPagination(first.data);
  const lastPage = Number.isFinite(last) && last > 0 ? Math.min(last, MAX_PAGES) : 1;
  for (let page = 2; page <= lastPage; page += 1) {
    const res = await axiosInstance.get(path, { params: { ...params, per_page: 100, page } });
    const pageRows = toList(res.data);
    // A backend that ignores the page param would keep returning the same rows.
    if (pageRows.length === 0) break;
    rows.push(...pageRows);
  }
  return rows;
}

/* ------------------------------------------------------------------ */
/* Lookups: current user, department, academic settings               */
/* ------------------------------------------------------------------ */

export const getMeAPI = async () => {
  const response = await axiosInstance.get('/me');
  return response.data?.user ?? response.data?.data ?? response.data;
};

/**
 * Academic settings live behind the superadmin-only `/admin/settings` endpoint.
 * Program chairs and instructors calling it just get a 403 on every screen load,
 * so only fetch when the signed-in account can actually access it.
 */
export const getSettingsAPI = async () => {
  const emptySettings = { defaultSchoolYear: '', defaultSemester: '', maxUnits: null };
  let role = '';
  try {
    const me = await getMeAPI();
    role = String(me?.role ?? '').toLowerCase();
  } catch {
    return emptySettings;
  }
  if (role !== 'superadmin' && role !== 'super_admin' && role !== 'admin') {
    return emptySettings;
  }
  const response = await axiosInstance.get('/admin/settings').catch(() => null);
  if (response?.data) {
    const payload = response.data?.data ?? response.data;
    return {
      defaultSchoolYear: payload?.default_school_year ?? '',
      defaultSemester: payload?.default_semester ?? '',
      maxUnits: payload?.max_units ?? null,
    };
  }
  return emptySettings;
};

export function personName(person) {
  if (!person) return '';
  if (typeof person === 'string') return person;
  const direct = person.full_name ?? person.name;
  if (direct) return String(direct).trim();
  return [person.first_name, person.middle_name, person.last_name]
    .filter(Boolean)
    .join(' ')
    .trim();
}

export { YEAR_LEVELS, SEMESTERS, SCHOOL_YEARS };

/* ------------------------------------------------------------------ */
/* Program Chair: Students                                            */
/* ------------------------------------------------------------------ */

export function normalizePcStudent(item, index) {
  const department =
    item?.department && typeof item.department === 'object' ? item.department : {};
  const yearLevel = String(item?.year_level ?? '');
  const statusRaw = String(item?.status ?? 'active').toLowerCase();

  return {
    id: item?.id ?? null,
    recordKey: item?.id ?? `student-${index}`,
    studentId: String(item?.student_id ?? item?.studentId ?? ''),
    name: personName(item) || 'Unnamed student',
    firstName: item?.first_name ?? '',
    middleName: item?.middle_name ?? '',
    lastName: item?.last_name ?? '',
    email: item?.email ?? '',
    yearLevel,
    section: String(item?.section ?? ''),
    schoolYear: String(item?.school_year ?? ''),
    department: department.department_name ?? item?.department_name ?? 'Information Technology',
    departmentId: item?.department_id ?? department?.id ?? null,
    status: statusRaw === 'inactive' ? 'Inactive' : 'Active',
  };
}

export const getPcStudentsAPI = async (params = {}) => {
  const response = await axiosInstance.get('/program-chair/students', { params });
  return response.data;
};

export const getAllPcStudentsAPI = async (params = {}) => {
  const rows = await getAllPages('program-chair/students', params);
  return rows.map(normalizePcStudent);
};

export const getPcStudentAPI = async (id) => {
  const response = await axiosInstance.get(`/program-chair/students/${encodeURIComponent(id)}`);
  return normalizePcStudent(response.data?.data ?? response.data);
};

export const createPcStudentAPI = async (student) => {
  const payload = {
    student_id: String(student.studentId ?? '').trim(),
    first_name: String(student.firstName ?? '').trim(),
    middle_name: String(student.middleName ?? '').trim() || null,
    last_name: String(student.lastName ?? '').trim(),
    email: String(student.email ?? '').trim(),
    year_level: student.yearLevel,
    section: String(student.section ?? '').trim().toUpperCase(),
  };
  const response = await axiosInstance.post('/program-chair/students', payload);
  return normalizePcStudent(response.data?.data ?? response.data);
};

export const updatePcStudentAPI = async (id, changes) => {
  const payload = {};
  if (changes.student_id !== undefined) payload.student_id = String(changes.student_id).trim();
  if (changes.first_name !== undefined) payload.first_name = String(changes.first_name).trim();
  if (changes.middle_name !== undefined)
    payload.middle_name = String(changes.middle_name ?? '').trim() || null;
  if (changes.last_name !== undefined) payload.last_name = String(changes.last_name).trim();
  if (changes.email !== undefined) payload.email = String(changes.email).trim();
  if (changes.year_level !== undefined) payload.year_level = changes.year_level;
  if (changes.section !== undefined)
    payload.section = String(changes.section).trim().toUpperCase();
  if (changes.status !== undefined) payload.status = String(changes.status).toLowerCase();
  const response = await axiosInstance.patch(
    `/program-chair/students/${encodeURIComponent(id)}`,
    payload,
  );
  return normalizePcStudent(response.data?.data ?? response.data);
};

/* ------------------------------------------------------------------ */
/* Program Chair: Enrollments (access exceptions)                     */
/* ------------------------------------------------------------------ */

export function normalizePcEnrollment(item) {
  return {
    subjectId: item?.subject_id ?? item?.id ?? null,
    code: String(item?.subject_code ?? ''),
    title: String(item?.subject_name ?? ''),
    semester: String(item?.semester ?? ''),
    schoolYear: String(item?.school_year ?? ''),
    instructor: item?.instructor_name || 'Instructor not assigned',
    blocked: Boolean(item?.blocked),
    blockReason: item?.block_reason ?? '',
  };
}

export const getPcStudentEnrollmentsAPI = async (studentId) => {
  const response = await axiosInstance.get(
    `/program-chair/students/${encodeURIComponent(studentId)}/enrollments`,
  );
  return toList(response.data).map(normalizePcEnrollment);
};

export const setPcSubjectAccessAPI = async (studentId, subjectId, blocked, reason) => {
  const payload = { blocked: Boolean(blocked) };
  if (reason) payload.reason = reason;
  const response = await axiosInstance.put(
    `/program-chair/students/${encodeURIComponent(studentId)}/subjects/${encodeURIComponent(subjectId)}/access`,
    payload,
  );
  return response.data;
};

/* ------------------------------------------------------------------ */
/* Program Chair: Sections & Instructors lookups                      */
/* ------------------------------------------------------------------ */

export const getPcSectionsAPI = async (yearLevel) => {
  const response = await axiosInstance.get('/program-chair/sections', {
    params: { year_level: yearLevel },
  });
  const sections = response.data?.data?.sections ?? response.data?.sections ?? [];
  return Array.isArray(sections) ? sections.map((s) => String(s).toUpperCase()) : [];
};

export const getPcInstructorsAPI = async () => {
  const response = await axiosInstance.get('/program-chair/instructors');
  return toList(response.data).map((item) => ({
    id: item?.id ?? null,
    name: personName(item) || 'Instructor',
    email: item?.email ?? '',
  }));
};

/* ------------------------------------------------------------------ */
/* Program Chair: Subjects                                            */
/* ------------------------------------------------------------------ */

export function subjectInstructorName(subject) {
  if (subject?.instructor_name) return String(subject.instructor_name);
  if (subject?.instructor && typeof subject.instructor === 'object') {
    return personName(subject.instructor) || 'Instructor not assigned';
  }
  if (typeof subject?.instructor === 'string' && subject.instructor) return subject.instructor;
  return 'Instructor not assigned';
}

export function normalizePcSubject(item, index) {
  const department =
    item?.department && typeof item.department === 'object' ? item.department : {};
  const instructorId =
    item?.instructor_id ?? (typeof item?.instructor === 'object' ? item.instructor?.id : null);

  return {
    id: item?.id ?? null,
    recordKey: item?.id ?? `subject-${index}`,
    code: String(item?.subject_code ?? ''),
    title: String(item?.subject_name ?? ''),
    units: Number(item?.units ?? 0),
    yearLevel: String(item?.year_level ?? ''),
    section: String(item?.section ?? ''),
    semester: String(item?.semester ?? ''),
    schoolYear: String(item?.school_year ?? ''),
    description: item?.description ?? '',
    department: department.department_name ?? item?.department_name ?? 'Information Technology',
    instructorId: instructorId ?? null,
    instructor: subjectInstructorName(item),
    enrollmentCount: Number(item?.enrollments_count ?? item?.enrollmentsCount ?? 0),
  };
}

export const getPcSubjectsAPI = async (params = {}) => {
  const response = await axiosInstance.get('/program-chair/subjects', { params });
  return response.data;
};

export const getAllPcSubjectsAPI = async (params = {}) => {
  const rows = await getAllPages('program-chair/subjects', params);
  return rows.map(normalizePcSubject);
};

export const createPcSubjectAPI = async (subject) => {
  const payload = {
    subject_code: String(subject.code ?? '').trim().toUpperCase(),
    subject_name: String(subject.title ?? '').trim(),
    year_level: subject.yearLevel,
    section: String(subject.section ?? '').trim().toUpperCase(),
    units: Number(subject.units) || 3,
    instructor_id: subject.instructorId ? Number(subject.instructorId) : null,
    description: String(subject.description ?? '').trim() || null,
  };
  const response = await axiosInstance.post('/program-chair/subjects', payload);
  return normalizePcSubject(response.data?.data ?? response.data);
};

export const updatePcSubjectAPI = async (id, subject) => {
  const payload = {
    subject_code: String(subject.code ?? '').trim().toUpperCase(),
    subject_name: String(subject.title ?? '').trim(),
    year_level: subject.yearLevel,
    section: String(subject.section ?? '').trim().toUpperCase(),
    semester: subject.semester,
    school_year: subject.schoolYear,
    units: Number(subject.units) || 3,
    instructor_id: subject.instructorId ? Number(subject.instructorId) : null,
    description: String(subject.description ?? '').trim() || null,
  };
  const response = await axiosInstance.patch(
    `/program-chair/subjects/${encodeURIComponent(id)}`,
    payload,
  );
  return normalizePcSubject(response.data?.data ?? response.data);
};

export const deletePcSubjectAPI = async (id) => {
  const response = await axiosInstance.delete(
    `/program-chair/subjects/${encodeURIComponent(id)}`,
  );
  return response.data;
};

/* ------------------------------------------------------------------ */
/* Program Chair: Archive (read-only)                                 */
/* ------------------------------------------------------------------ */

const formatArchiveDate = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
};

const formatArchiveMonth = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
};

const titleCaseReason = (value) =>
  value
    ? String(value)
      .replace(/[_-]+/g, ' ')
      .replace(/\b\w/g, (letter) => letter.toUpperCase())
    : 'Other';

export function normalizePcArchivedStudent(item, index) {
  const department =
    item?.department && typeof item.department === 'object' ? item.department : {};
  const archivedAtRaw = item?.archived_at ?? item?.archived_date ?? null;

  return {
    id: String(item?.id ?? `archived-${index}`),
    studentId: String(item?.student_id ?? item?.student_id_number ?? ''),
    name: personName(item) || 'Unnamed student',
    email: item?.email ?? '',
    yearLevel: String(item?.year_level ?? ''),
    section: String(item?.section ?? ''),
    department: department.department_name ?? 'Information Technology',
    archivedAt: formatArchiveDate(archivedAtRaw),
    archivedMonth: formatArchiveMonth(archivedAtRaw),
    reason: titleCaseReason(item?.archive_reason ?? item?.reason),
    schoolYear: String(item?.school_year ?? ''),
    enrollments: Array.isArray(item?.enrollments)
      ? item.enrollments.map((subject) => ({
        code: String(subject?.subject_code ?? subject?.code ?? ''),
        title: String(subject?.subject_name ?? subject?.title ?? ''),
        instructor: subject?.instructor_name || personName(subject?.instructor) || 'Instructor not assigned',
        units: Number(subject?.units ?? 0),
      }))
      : [],
  };
}

export const getPcArchivedStudentsAPI = async (params = {}) => {
  const response = await axiosInstance.get('/program-chair/archived-students', { params });
  const payload = response.data?.data ?? response.data;
  return {
    records: toList(payload).map(normalizePcArchivedStudent),
    meta: toPagination(payload),
  };
};

export const getAllPcArchivedStudentsAPI = async (params = {}) => {
  const rows = await getAllPages('program-chair/archived-students', params);
  return rows.map(normalizePcArchivedStudent);
};

import axiosInstance from '../../helpers/axiosInstance';

const normalizeArchiveReason = (reason) =>
  String(reason).trim().toLowerCase().replace(/\s+/g, '_');

const normalizeSchoolYear = (schoolYear) =>
  String(schoolYear).trim().replace(/[–—]/g, '-');

export const getInactiveStudentsAPI = async (params = {}) => {
  const response = await axiosInstance.get(
    '/admin/student-archives/inactive',
    { params }
  );
  return response.data;
};

export const getArchivedStudentsAPI = async (params = {}) => {
  const response = await axiosInstance.get('/admin/student-archives', {
    params,
  });
  return response.data;
};

export const archiveStudentAPI = async (studentId, reason) => {
  const response = await axiosInstance.post(
    `/admin/students/${encodeURIComponent(studentId)}/archive`,
    { archive_reason: normalizeArchiveReason(reason) }
  );
  return response.data;
};

export const bulkArchiveStudentsAPI = async ({
  schoolYear,
  reason,
} = {}) => {
  const payload = {};

  if (schoolYear) {
    payload.school_year = normalizeSchoolYear(schoolYear);
  }
  if (reason) {
    payload.archive_reason = normalizeArchiveReason(reason);
  }

  const response = await axiosInstance.post(
    '/admin/student-archives/bulk',
    payload
  );
  return response.data;
};

export const restoreStudentAPI = async (studentId) => {
  const response = await axiosInstance.post(
    `/admin/students/${encodeURIComponent(studentId)}/restore`
  );
  return response.data;
};
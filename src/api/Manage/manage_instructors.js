import axiosInstance from '../../helpers/axiosInstance';

/** The API returns a bare paginator (current_page/last_page/total at the root). */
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

/** Normalise an API instructor into the shape the screens use. */
export function normalizeInstructor(item, index) {
  const firstName = item?.first_name ?? '';
  const middleName = item?.middle_name ?? '';
  const lastName = item?.last_name ?? '';
  const departments = Array.isArray(item?.departments) ? item.departments : [];

  const rawStatus = String(item?.status ?? 'active').toLowerCase();
  const status = rawStatus === 'inactive' ? 'Inactive' : 'Active';

  return {
    id: item?.id ?? null,
    recordKey: item?.id ?? item?.email ?? `instructor-${index}`,
    firstName,
    middleName,
    lastName,
    name:
      [firstName, middleName, lastName].filter(Boolean).join(' ') || 'Instructor',
    email: item?.email ?? '',
    phone: item?.phone ?? '',
    departments: departments
      .map((department) => String(department?.department_code ?? '').toUpperCase())
      .filter(Boolean),
    departmentIds: departments
      .map((department) => department?.id)
      .filter((id) => id !== null && id !== undefined),
    subjects: Number(item?.subjects_count ?? 0),
    status,
  };
}

/** Fetch every page of instructors (used by the CSV export). */
export async function getAllInstructorsAPI() {
  const first = await axiosInstance.get('/admin/instructors', {
    params: { per_page: 100 },
  });
  const rows = [...toList(first.data)];
  const { last } = toPagination(first.data);
  for (let page = 2; page <= last; page += 1) {
    const res = await axiosInstance.get('/admin/instructors', {
      params: { per_page: 100, page },
    });
    rows.push(...toList(res.data));
  }
  return rows.map(normalizeInstructor);
}

export function buildInstructorPayload(instructor) {
  const departmentIds = Array.isArray(instructor.departmentIds)
    ? instructor.departmentIds.filter((id) => id !== null && id !== undefined)
    : [];

  return {
    first_name: String(instructor.firstName ?? '').trim(),
    middle_name: String(instructor.middleName ?? '').trim() || null,
    last_name: String(instructor.lastName ?? '').trim(),
    email: String(instructor.email ?? '').trim(),
    phone: String(instructor.phone ?? '').trim() || null,
    department_ids: departmentIds.map((id) => Number(id)),
  };
}

export const createInstructorAPI = async (instructor) => {
  const response = await axiosInstance.post(
    '/admin/instructors',
    buildInstructorPayload(instructor),
  );
  return normalizeInstructor(response.data?.data ?? response.data);
};

export const updateInstructorAPI = async (instructor) => {
  const response = await axiosInstance.put(
    `/admin/instructors/${instructor.id}`,
    buildInstructorPayload(instructor),
  );
  return normalizeInstructor(response.data?.data ?? response.data);
};

export const setInstructorStatusAPI = async (id, status) => {
  const response = await axiosInstance.put(`/admin/instructors/${id}`, {
    status: String(status).toLowerCase(),
  });
  return response.data;
};

export const deactivateInstructorAPI = (id) => setInstructorStatusAPI(id, 'inactive');

export const reactivateInstructorAPI = (id) => setInstructorStatusAPI(id, 'active');

export const deleteInstructorAPI = async (id) => {
  const response = await axiosInstance.delete(`/admin/instructors/${id}`);
  return response.data;
};

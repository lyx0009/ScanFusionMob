import axiosInstance from '../../helpers/axiosInstance';

/** The admin endpoints return a flat Laravel paginator. */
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

export function normalizeProgramChair(item, index) {
  const department =
    item?.department && typeof item.department === 'object' ? item.department : null;
  const firstName = item?.first_name ?? '';
  const middleName = item?.middle_name ?? '';
  const lastName = item?.last_name ?? '';
  const rawStatus = String(item?.status ?? 'active').toLowerCase();

  return {
    id: item?.id ?? null,
    recordKey: item?.id ?? item?.email ?? `chair-${index}`,
    firstName,
    middleName,
    lastName,
    name:
      [firstName, middleName, lastName].filter(Boolean).join(' ') || 'Program Chair',
    email: item?.email ?? '',
    phone: item?.phone ?? '',
    departmentId: item?.department_id ?? department?.id ?? null,
    departmentCode: String(department?.department_code ?? '').toUpperCase(),
    departmentName: department?.department_name ?? '',
    status: rawStatus === 'inactive' ? 'Inactive' : 'Active',
  };
}

export function buildProgramChairPayload(chair) {
  return {
    first_name: String(chair.firstName ?? '').trim(),
    middle_name: String(chair.middleName ?? '').trim() || null,
    last_name: String(chair.lastName ?? '').trim(),
    email: String(chair.email ?? '').trim(),
    phone: String(chair.phone ?? '').trim() || null,
    department_id: chair.departmentId ?? null,
  };
}

export const createProgramChairAPI = async (chair) => {
  const response = await axiosInstance.post(
    '/admin/program-chairs',
    buildProgramChairPayload(chair),
  );
  return normalizeProgramChair(response.data?.data ?? response.data);
};

export const updateProgramChairAPI = async (chair) => {
  const response = await axiosInstance.put(
    `/admin/program-chairs/${chair.id}`,
    buildProgramChairPayload(chair),
  );
  return normalizeProgramChair(response.data?.data ?? response.data);
};

export const deleteProgramChairAPI = async (id) => {
  const response = await axiosInstance.delete(`/admin/program-chairs/${id}`);
  return response.data;
};

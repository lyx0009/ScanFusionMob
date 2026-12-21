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

const BACKEND_YEAR_LEVELS = { 1: '1st Year', 2: '2nd Year', 3: '3rd Year', 4: '4th Year' };

/** Parse any year-level shape ("1st Year", "Year 1", 1, "1") into 1-4, or null. */
export function parseYearLevel(value) {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'number') {
    return value >= 1 && value <= 4 ? Math.trunc(value) : null;
  }
  const text = String(value).trim().toLowerCase();
  const wordMap = { first: 1, second: 2, third: 3, fourth: 4 };
  if (wordMap[text.replace(/ year$/, '')]) return wordMap[text.replace(/ year$/, '')];
  const match = text.match(/([1-4])/);
  return match ? Number(match[1]) : null;
}

/** Backend stores year levels as "1st Year" .. "4th Year" (see student screens). */
export function toBackendYearLevel(yearLevel) {
  const parsed = parseYearLevel(yearLevel);
  return parsed ? BACKEND_YEAR_LEVELS[parsed] : String(yearLevel ?? '').trim();
}

/** Parse sections from a comma string, an array, or an array of related objects. */
export function parseSectionLetters(value) {
  let tokens = [];
  if (Array.isArray(value)) {
    value.forEach((item) => {
      if (item && typeof item === 'object') {
        tokens.push(
          item.section_name ?? item.name ?? item.section ?? item.code ?? item.letter ?? '',
        );
      } else {
        tokens.push(item);
      }
    });
  } else if (value !== null && value !== undefined) {
    tokens = String(value).split(',');
  }
  return tokens
    .map((token) =>
      String(token ?? '')
        .replace(/^section\s+/i, '')
        .trim()
        .toUpperCase(),
    )
    .filter(Boolean);
}

function formatUpdatedAt(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function normalizeSection(item, index) {
  const department =
    item?.department && typeof item.department === 'object' ? item.department : null;
  const yearLevel = parseYearLevel(item?.year_level ?? item?.yearLevel);
  const sectionLetters = parseSectionLetters(item?.sections ?? item?.sectionLetters);

  return {
    id: item?.id ?? null,
    recordKey: item?.id ?? `section-${index}`,
    departmentId: item?.department_id ?? department?.id ?? null,
    departmentCode: String(
      department?.department_code ?? item?.department_code ?? '',
    ).toUpperCase(),
    departmentName: department?.department_name ?? item?.department_name ?? '',
    yearLevel: yearLevel ?? '',
    yearLevelLabel: yearLevel ? BACKEND_YEAR_LEVELS[yearLevel] : String(item?.year_level ?? ''),
    sectionLetters,
    updatedAt: formatUpdatedAt(item?.updated_at ?? item?.created_at),
  };
}

/** Fetch every page of section configs (used by the CSV download). */
export async function getAllSectionsAPI() {
  const first = await axiosInstance.get('/admin/department-sections', {
    params: { per_page: 100 },
  });
  const rows = [...toList(first.data)];
  const { last } = toPagination(first.data);
  for (let page = 2; page <= last; page += 1) {
    const res = await axiosInstance.get('/admin/department-sections', {
      params: { per_page: 100, page },
    });
    rows.push(...toList(res.data));
  }
  return rows.map(normalizeSection);
}

export function buildSectionPayload(section) {
  const letters = parseSectionLetters(section.sectionLetters);
  const departmentId =
    section.departmentId != null && Number.isFinite(Number(section.departmentId))
      ? Number(section.departmentId)
      : null;

  return {
    department_id: departmentId,
    year_level: toBackendYearLevel(section.yearLevel),
    sections: letters.join(','),
  };
}

export const createSectionAPI = async (section) => {
  const payload = buildSectionPayload(section);
  if (payload.department_id == null) {
    delete payload.department_id;
  }
  const response = await axiosInstance.post('/admin/department-sections', payload);
  return normalizeSection(response.data?.data ?? response.data);
};

export const updateSectionAPI = async (section) => {
  const payload = buildSectionPayload(section);
  if (payload.department_id == null) {
    delete payload.department_id;
  }
  const response = await axiosInstance.put(
    `/admin/department-sections/${section.id}`,
    payload,
  );
  return normalizeSection(response.data?.data ?? response.data);
};

export const deleteSectionAPI = async (id) => {
  const response = await axiosInstance.delete(`/admin/department-sections/${id}`);
  return response.data;
};

import axiosInstance from '../../helpers/axiosInstance';

export const getManageOverviewAPI = async (params = {}) => {
  const response = await axiosInstance.get('/admin/manage', { params });
  return response.data;
};

export const updateManageItemAPI = async (id, payload) => {
  const response = await axiosInstance.put(
    `/admin/manage/${encodeURIComponent(id)}`,
    payload
  );
  return response.data;
};  
import axiosInstance from '../../helpers/axiosInstance';

export const getSettingsAPI = async () => {
  const response = await axiosInstance.get('/admin/settings');
  return response.data;
};

export const getSettingsSummaryAPI = async () => {
  const response = await axiosInstance.get('/admin/settings/summary');
  return response.data;
};

export const updateAcademicDefaultsAPI = async (settings) => {
  const response = await axiosInstance.put('/admin/settings', settings);
  return response.data;
};
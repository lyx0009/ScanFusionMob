import axiosInstance from '../../helpers/axiosInstance';

export const getCurrentUser = async () => {
  const response = await axiosInstance.get('/admin/me');
  return response.data.user;
};
import axiosInstance from '../../helpers/axiosInstance';

export const loginAPI = async (data) => {
    const res = await axiosInstance.post('/login', data);
    return res.data;
};   

export const logoutAPI = async () => {
    const res = await axiosInstance.post('/logout');
    return res.data;
}; 

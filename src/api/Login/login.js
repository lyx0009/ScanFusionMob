import axiosInstance from '../../helpers/axiosInstance';

export const loginAPI = async (data) => {
    const res = await axiosInstance.post('/login', data);
    return res.data;
};   

export const googleLoginAPI = async (idToken) => {
    const res = await axiosInstance.post('/program-chair/auth/google', {
        id_token: idToken,
    });
    return res.data;
};

export const logoutAPI = async () => {
    const res = await axiosInstance.post('/logout', null, { timeout: 2000 });
    return res.data;
}; 

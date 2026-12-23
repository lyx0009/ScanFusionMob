import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";

/* eslint-disable no-undef */

let headers = { "Content-Type": "application/json" };

const REQUEST_TIMEOUT_MS = 20000;

const axiosInstance = axios.create({
    baseURL: process.env.EXPO_PUBLIC_DEPLOYED_URL,
    headers,
    // Without a timeout a request against an unreachable host (wrong Wi-Fi, sleeping
    // server, firewall dropping packets) never settles, leaving screens loading forever.
    timeout: REQUEST_TIMEOUT_MS,
});

axiosInstance.interceptors.request.use(
    async (config) => {
        const token = await AsyncStorage.getItem("token");
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
            config.headers.token = token;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

export default axiosInstance;
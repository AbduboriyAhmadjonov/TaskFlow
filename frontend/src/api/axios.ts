import axios from "axios";

let authToken = localStorage.getItem("token");

export const api = axios.create({
  baseURL: "http://localhost:8000",
});

export const setAuthToken = (token: string) => {
  authToken = token;
  localStorage.setItem("token", token);
};

export const clearAuthToken = () => {
  authToken = null;
  localStorage.removeItem("token");
};

api.interceptors.request.use((config) => {
  if (authToken) {
    config.headers.Authorization = `Bearer ${authToken}`;
  }

  return config;
});

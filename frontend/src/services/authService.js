
import api from "./api";

const registerProvider = async (providerData) => {
    const response = await api.post("/auth/register", providerData);
    return response.data;
};

const loginUser = async (loginData) => {
    const response = await api.post("/auth/login", loginData);
    return response.data;
};

const authService = {
    registerProvider,
    loginUser
};

export default authService;

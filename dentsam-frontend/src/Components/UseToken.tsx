import { useState } from 'react';

const useToken = () => {
    const getToken = () => {
        const userToken = localStorage.getItem('token') || sessionStorage.getItem('token');
        return userToken || null;
    };

    const [token, setToken] = useState(getToken());

    const saveToken = (newToken: string) => {
        localStorage.setItem('token', newToken);
        sessionStorage.setItem('token', newToken);
        setToken(newToken);
    };

    const removeToken = () => {
        localStorage.removeItem('token');
        sessionStorage.removeItem('token');
        setToken(null);
    };

    return {
        setToken: saveToken,
        removeToken,
        token,
    };
};

export default useToken;
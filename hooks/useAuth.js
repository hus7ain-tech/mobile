import React, { useState, useEffect, createContext, useContext } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import socket from "../socket/socket";
import apiClient from "../api/client";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadUser = async () => {
      try {
        const token = await AsyncStorage.getItem("token");
        const userId = await AsyncStorage.getItem("userId");
        const username = await AsyncStorage.getItem("username");
        if (token && userId && username) {
          setUser({ token, userId, username });
          socket.auth = { userId };
          socket.connect();
          socket.emit("register", userId);
        }
      } catch (e) {
        console.error("Failed to load user from storage", e);
      } finally {
        setLoading(false);
      }
    };
    loadUser();
  }, []);

  const login = async (username, password) => {
    const response = await apiClient.post("/auth/login", {
      username,
      password,
    });
    const { token, userId } = response.data;
    await AsyncStorage.setItem("token", token);
    await AsyncStorage.setItem("userId", userId);
    await AsyncStorage.setItem("username", username);
    setUser({ token, userId, username });
    socket.auth = { userId };
    socket.connect();
    socket.emit("register", userId);
  };

  const register = async (username, password) => {
    await apiClient.post("/auth/register", { username, password });
    // After successful registration, log the user in automatically
    await login(username, password);
  };

  const logout = async () => {
    await AsyncStorage.multiRemove(["token", "userId", "username"]);
    socket.disconnect();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        register,
        logout,
        loading,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

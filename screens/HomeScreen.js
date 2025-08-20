import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  Button,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
} from "react-native";
import { useAuth } from "../hooks/useAuth";
import apiClient from "../api/client";
import socket from "../socket/socket";

const HomeScreen = ({ navigation }) => {
  const [users, setUsers] = useState([]);
  const { logout } = useAuth();

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const response = await apiClient.get("/users");
        setUsers(
          response.data.map((u) => ({
            ...u,
            onlineStatus: u.onlineStatus || false,
          }))
        );
      } catch (error) {
        console.error("Failed to fetch users:", error);
      }
    };
    fetchUsers();

    const handleOnline = ({ userId }) => {
      setUsers((prev) =>
        prev.map((u) => (u._id === userId ? { ...u, onlineStatus: true } : u))
      );
    };
    const handleOffline = ({ userId }) => {
      setUsers((prev) =>
        prev.map((u) => (u._id === userId ? { ...u, onlineStatus: false } : u))
      );
    };

    socket.on("user:online", handleOnline);
    socket.on("user:offline", handleOffline);

    return () => {
      socket.off("user:online", handleOnline);
      socket.off("user:offline", handleOffline);
    };
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Chats</Text>
        <Button title="Logout" onPress={logout} color="#FF3B30" />
      </View>
      <FlatList
        data={users}
        keyExtractor={(item) => item._id}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.userItem}
            onPress={() => navigation.navigate("Chat", { recipient: item })}
          >
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {item.username.charAt(0).toUpperCase()}
              </Text>
            </View>
            <Text style={styles.username}>{item.username}</Text>
            <View
              style={[
                styles.statusIndicator,
                { backgroundColor: item.onlineStatus ? "#34C759" : "#8E8E93" },
              ]}
            />
          </TouchableOpacity>
        )}
      />
    </SafeAreaView>
  );
};
const homeStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "white" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5EA",
  },
  headerTitle: { fontSize: 24, fontWeight: "bold" },
  userItem: { flexDirection: "row", alignItems: "center", padding: 15 },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#007AFF",
    marginRight: 15,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: { color: "white", fontSize: 20, fontWeight: "bold" },
  username: { fontSize: 17, flex: 1 },
  statusIndicator: { width: 12, height: 12, borderRadius: 6 },
});
// Re-assigning to avoid conflict in single file context
const styles = homeStyles;

export default HomeScreen;

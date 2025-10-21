import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "../utils/supabase";

export default function PartnerUsers() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    const { data, error } = await supabase
      .from("users")
      .select("user_id, points");

    if (error) {
      console.error("Error fetching users:", error.message);
      return;
    }

    // 👇 Just show user_id until profiles/emails are hooked up
    const mapped = data.map((u) => ({
      id: u.user_id,
      name: u.user_id, // fallback display
      points: u.points ?? 0,
    }));

    setUsers(mapped);
  };

  const filteredUsers = users.filter((u) =>
    u.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Users</Text>

      {/* Search bar */}
      <View style={styles.searchBox}>
        <Ionicons name="search" size={18} color="#666" />
        <TextInput
          style={styles.input}
          placeholder="Search User"
          placeholderTextColor="#aaa"
          value={search}
          onChangeText={setSearch}
        />
      </View>

      {/* Users list */}
      <FlatList
        data={filteredUsers}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.userCard}>
            <Ionicons name="person-circle" size={28} color="gray" />
            <Text style={styles.userName}>{item.name}</Text>
            <Ionicons
              name="trophy"
              size={20}
              color="yellow"
              style={{ marginLeft: "auto" }}
            />
            <Text style={styles.points}>{item.points} points</Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#1C5A37",
    padding: 16,
  },
  title: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 12,
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 8,
    paddingHorizontal: 10,
    marginBottom: 12,
  },
  input: {
    flex: 1,
    paddingVertical: 8,
    marginLeft: 6,
    color: "#000",
  },
  userCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  userName: {
    flex: 1,
    marginLeft: 8,
    fontSize: 16,
    color: "#000",
  },
  points: {
    color: "#000",
    marginLeft: 8,
    fontSize: 14,
  },
});

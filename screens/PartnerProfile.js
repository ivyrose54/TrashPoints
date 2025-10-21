import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";

export default function PartnerProfileScreen({ navigation }) {
  const handleLogout = () => {
    // Clear local session if you saved anything (optional)
    // AsyncStorage.removeItem("partnerSession");

    // Reset navigation back to Login screen
    navigation.reset({
      index: 0,
      routes: [{ name: "Login" }],
    });
  };

  return (
    <View style={styles.container}>
      {/* Profile header */}
      <View style={styles.header}>
        <View style={styles.avatar} />
        <Text style={styles.name}>EcoWaste Solutions</Text>
      </View>

      {/* Options */}
      <TouchableOpacity style={styles.option}>
        <Text>Edit Profile</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.option}>
        <Text>Change Password</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.option}>
        <Text>Notifications</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.option}>
        <Text>Help & Support</Text>
      </TouchableOpacity>

      {/* Logout Button */}
      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutText}>Log Out</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    padding: 20,
  },
  header: {
    alignItems: "center",
    marginBottom: 20,
    backgroundColor: "#1C5D3B",
    padding: 20,
    borderRadius: 10,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#ccc",
    marginBottom: 10,
  },
  name: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#fff",
  },
  option: {
    backgroundColor: "#f2f2f2",
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
  },
  logoutButton: {
    marginTop: 30,
    backgroundColor: "#1C5D3B",
    padding: 15,
    borderRadius: 8,
    alignItems: "center",
  },
  logoutText: {
    color: "#fff",
    fontWeight: "bold",
  },
});

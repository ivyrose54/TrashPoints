import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  FlatList,
  Image,
} from "react-native";
import { supabase } from "../utils/supabase";

// REWARDS LIST
const rewards = [
  { id: "1", name: "1 kilogram Rice", image: require("../assets/rice.jpg") },
  { id: "2", name: "1 pack Noodles", image: require("../assets/noodles.jpg") },
  { id: "3", name: "1 Canned Sardines", image: require("../assets/sardines.jpg") },
  { id: "4", name: "Butter Coconut Biscuits", image: require("../assets/butter.jpg") },
  { id: "5", name: "Safeguard Soap", image: require("../assets/safeguard.jpg") },
  { id: "6", name: "Ariel Detergent", image: require("../assets/ariel.jpeg") },
  { id: "7", name: "Head & Shoulder Shampoo", image: require("../assets/head.jpg") },
  { id: "8", name: "Kopiko 3in1", image: require("../assets/kopiko.jpg") },
  { id: "9", name: "¼ Brown sugar", image: require("../assets/sugar.jpg") },
  { id: "10", name: "Axion Dishwashing Paste", image: require("../assets/axion.jpg") },
];

export default function PartnerProfileScreen({ navigation }) {
  const [modalVisible, setModalVisible] = useState(false);
  const [historyVisible, setHistoryVisible] = useState(false);

  const [stockData, setStockData] = useState({});
  const [historyData, setHistoryData] = useState([]);

  /* ---------------- STOCK ---------------- */
  const fetchStock = async () => {
    const { data } = await supabase.from("reward_stock").select("id, status");
    const map = {};

    data?.forEach((row) => {
      map[String(row.id)] = row.status || "In Stock";
    });

    rewards.forEach((item) => {
      if (!map[item.id]) map[item.id] = "In Stock";
    });

    setStockData(map);
  };

  /* ---------------- TRANSACTION HISTORY ---------------- */
  const fetchHistory = async () => {
    // 1️⃣ redemptions
    const { data: redemptions } = await supabase
      .from("redemptions")
      .select("id, reward_name, points_spent, status, created_at, user_id")
      .order("created_at", { ascending: false });

    // 2️⃣ profiles
    const { data: profiles } = await supabase
      .from("profiles")
      .select("org_code, full_name");

    // 3️⃣ frontend join + claimed only
    const claimedOnly =
      redemptions
        ?.filter((r) => r.status === "claimed")
        .map((r) => {
          const profile = profiles.find(
            (p) => p.org_code === r.user_id
          );

          return {
            ...r,
            full_name: profile?.full_name ?? "Unknown User",
          };
        }) || [];

    setHistoryData(claimedOnly);
  };

  useEffect(() => {
    fetchStock();
    fetchHistory();
  }, []);

  /* ---------------- STOCK TOGGLE ---------------- */
  const toggleStock = async (id) => {
    const current = stockData[id] || "In Stock";
    const updated = current === "In Stock" ? "Out of Stock" : "In Stock";

    await supabase
      .from("reward_stock")
      .upsert({ id, status: updated }, { onConflict: "id" });

    setStockData((prev) => ({ ...prev, [id]: updated }));
  };

  const handleLogout = () => {
    navigation.reset({
      index: 0,
      routes: [{ name: "Login" }],
    });
  };

  /* ---------------- RENDER HISTORY ---------------- */
  const renderHistory = ({ item }) => (
    <View style={styles.historyItem}>
      <Text style={styles.historyTitle}>{item.reward_name}</Text>

      <Text style={styles.historyText}>
        User: <Text style={{ fontWeight: "bold" }}>{item.full_name}</Text>
      </Text>

      <Text style={styles.historyText}>Points: {item.points_spent}</Text>

      <Text style={styles.historyDate}>
        {new Date(item.created_at).toLocaleDateString()}
      </Text>
    </View>
  );

  /* ---------------- RENDER REWARDS ---------------- */
  const renderReward = ({ item }) => {
    const status = stockData[item.id] || "In Stock";

    return (
      <TouchableOpacity
        style={styles.rewardItem}
        onPress={() => toggleStock(item.id)}
      >
        <Image source={item.image} style={styles.rewardImage} />
        <Text style={styles.rewardName}>{item.name}</Text>
        <Text
          style={[
            styles.stockText,
            { color: status === "Out of Stock" ? "red" : "green" },
          ]}
        >
          {status}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.avatar} />
        <Text style={styles.name}>EcoWaste Solutions</Text>
      </View>

      {/* Options */}
      <TouchableOpacity style={styles.option} onPress={() => setModalVisible(true)}>
        <Text>Redeemable Items</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.option} onPress={() => setHistoryVisible(true)}>
        <Text>Transaction History</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.option}>
        <Text>Change Password</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.option}>
        <Text>Help & Support</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutText}>Log Out</Text>
      </TouchableOpacity>

      {/* REDEEMABLE MODAL */}
      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalBg}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Manage Redeemable Items</Text>

            <FlatList data={rewards} renderItem={renderReward} keyExtractor={(i) => i.id} />

            <TouchableOpacity style={styles.closeButton} onPress={() => setModalVisible(false)}>
              <Text style={styles.closeText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* TRANSACTION HISTORY MODAL */}
      <Modal visible={historyVisible} transparent animationType="slide">
        <View style={styles.modalBg}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Transaction History</Text>

            <FlatList data={historyData} renderItem={renderHistory} keyExtractor={(i) => i.id} />

            <TouchableOpacity style={styles.closeButton} onPress={() => setHistoryVisible(false)}>
              <Text style={styles.closeText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

/* ---------------- STYLES ---------------- */
const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 30, backgroundColor: "#fff", padding: 20 },
  header: {
    alignItems: "center",
    marginBottom: 20,
    backgroundColor: "#1C5D3B",
    padding: 20,
    borderRadius: 10,
  },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: "#ccc", marginBottom: 10 },
  name: { fontSize: 18, fontWeight: "bold", color: "#fff" },

  option: { backgroundColor: "#f2f2f2", padding: 15, borderRadius: 8, marginBottom: 10 },
  logoutButton: {
    marginTop: 30,
    backgroundColor: "#1C5D3B",
    padding: 15,
    borderRadius: 8,
    alignItems: "center",
  },
  logoutText: { color: "#fff", fontWeight: "bold" },

  modalBg: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "center", padding: 20 },
  modalContent: { backgroundColor: "#fff", borderRadius: 12, padding: 20, maxHeight: "80%" },
  modalTitle: { fontSize: 18, fontWeight: "bold", marginBottom: 10, textAlign: "center" },

  rewardItem: {
    padding: 10,
    marginVertical: 5,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#eee",
    borderRadius: 8,
  },
  rewardImage: { width: 50, height: 50, borderRadius: 6, marginRight: 10 },
  rewardName: { flex: 1, fontWeight: "600" },
  stockText: { fontWeight: "bold" },

  historyItem: { backgroundColor: "#eee", padding: 12, borderRadius: 10, marginBottom: 10 },
  historyTitle: { fontWeight: "bold", fontSize: 15, marginBottom: 4 },
  historyText: { fontSize: 13, marginBottom: 2 },
  historyDate: { marginTop: 4, fontSize: 12, color: "#444" },

  closeButton: {
    padding: 12,
    backgroundColor: "#1C5D3B",
    borderRadius: 8,
    marginTop: 10,
  },
  closeText: { color: "#fff", textAlign: "center", fontWeight: "bold" },
});

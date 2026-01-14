// screens/PendingRewards.js
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Modal,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "../utils/supabase";

export default function PendingRewards() {
  const [redemptions, setRedemptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [recentApprovedId, setRecentApprovedId] = useState(null);

  const formatExactDate = (d) => {
    const date = new Date(d);
    return `${(date.getMonth() + 1)
      .toString()
      .padStart(2, "0")}/${date
      .getDate()
      .toString()
      .padStart(2, "0")}/${date.getFullYear()}`;
  };

  const fetchPendingRewards = async () => {
    setLoading(true);
    try {
      // 🔹 redemptions
      const { data: redemptionData } = await supabase
        .from("redemptions")
        .select("id, reward_name, points_spent, status, created_at, user_id")
        .order("created_at", { ascending: false });

      // 🔹 profiles (NAME SOURCE)
      const { data: profiles } = await supabase
        .from("profiles")
        .select("org_code, full_name");

      // 🔥 MANUAL MAP (SAME LOGIC EVERYWHERE)
      const mapped = (redemptionData || []).map((r) => {
        const p = profiles?.find((x) => x.org_code === r.user_id);
        return {
          ...r,
          full_name: p?.full_name ?? "Unknown User",
        };
      });

      setRedemptions(mapped);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPendingRewards();
    const i = setInterval(fetchPendingRewards, 10000);
    return () => clearInterval(i);
  }, []);

  const handleApprove = async (item) => {
    try {
      await supabase
        .from("redemptions")
        .update({ status: "approved" })
        .eq("id", item.id);

      const { data: user } = await supabase
        .from("users")
        .select("points")
        .eq("user_id", item.user_id)
        .single();

      const newPoints = (user?.points ?? 0) - item.points_spent;
      if (newPoints < 0)
        return Alert.alert("Error", "Insufficient points");

      await supabase
        .from("users")
        .update({ points: newPoints })
        .eq("user_id", item.user_id);

      setRecentApprovedId(item.id);

      setRedemptions((prev) =>
        prev.map((r) =>
          r.id === item.id ? { ...r, status: "approved" } : r
        )
      );

      Alert.alert("Approved", "Reward approved.");
    } catch {
      Alert.alert("Error", "Something went wrong");
    }
  };

  const toggleClaimStatus = async (item) => {
    const newStatus = item.status === "claimed" ? "approved" : "claimed";

    const { error } = await supabase
      .from("redemptions")
      .update({ status: newStatus })
      .eq("id", item.id);

    if (error)
      return Alert.alert("Error", "Failed to update claim status");

    fetchPendingRewards();
  };

  return (
    <ScrollView style={styles.container}>
      {/* HEADER */}
      <View style={styles.header}>
        <Text style={styles.title}>Pending Rewards</Text>
        <TouchableOpacity
          onPress={() => setModalVisible(true)}
          style={styles.claimBox}
        >
          <Ionicons name="archive-outline" size={26} color="#265c3b" />
        </TouchableOpacity>
      </View>

      {/* PENDING */}
      {loading ? (
        <ActivityIndicator color="#fff" />
      ) : (
        redemptions
          .filter((r) => r.status === "pending")
          .map((item) => (
            <View key={item.id} style={styles.card}>
              <Text style={styles.rewardName}>{item.reward_name}</Text>
              <Text style={styles.sub}>User: {item.full_name}</Text>
              <Text style={styles.sub}>Points: {item.points_spent}</Text>
              <Text style={styles.sub}>
                {formatExactDate(item.created_at)}
              </Text>

              <View style={styles.row}>
                <TouchableOpacity
                  style={styles.approve}
                  onPress={() => handleApprove(item)}
                >
                  <Text style={styles.btntxt}>Approve</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.decline}
                  onPress={() =>
                    supabase
                      .from("redemptions")
                      .update({ status: "declined" })
                      .eq("id", item.id)
                      .then(fetchPendingRewards)
                  }
                >
                  <Text style={styles.btntxt}>Decline</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
      )}

      {/* CLAIMABLE MODAL */}
      <Modal visible={modalVisible} transparent animationType="fade">
        <View style={styles.modalBg}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Claimable Rewards</Text>

            <ScrollView style={{ maxHeight: 400 }}>
              {redemptions
                .filter((r) => r.status !== "pending")
                .sort((a, b) => {
                  if (a.id === recentApprovedId) return -1;
                  if (b.id === recentApprovedId) return 1;
                  return 0;
                })
                .map((item) => (
                  <View key={item.id} style={styles.claimItem}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.rewardName}>
                        {item.reward_name}
                      </Text>
                      <Text style={styles.sub}>
                        User: {item.full_name}
                      </Text>
                      <Text style={styles.date}>
                        {formatExactDate(item.created_at)}
                      </Text>
                    </View>

                    <TouchableOpacity
                      onPress={() => toggleClaimStatus(item)}
                    >
                      <Ionicons
                        name="checkmark-circle"
                        size={32}
                        color={
                          item.status === "claimed" ? "green" : "red"
                        }
                      />
                    </TouchableOpacity>
                  </View>
                ))}
            </ScrollView>

            <TouchableOpacity
              style={styles.closeBtn}
              onPress={() => setModalVisible(false)}
            >
              <Text style={styles.closeText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, paddingTop: 30, backgroundColor: "#265c3b" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  title: { fontSize: 20, fontWeight: "bold", color: "#fff" },
  claimBox: {
    backgroundColor: "#fff",
    padding: 8,
    borderRadius: 10,
  },
  card: {
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  rewardName: { fontSize: 16, fontWeight: "bold", color: "#265c3b" },
  sub: { color: "#444", marginTop: 4 },
  row: {
    flexDirection: "row",
    marginTop: 10,
    justifyContent: "space-between",
  },
  approve: {
    backgroundColor: "#316E4C",
    padding: 10,
    borderRadius: 8,
    width: "48%",
    alignItems: "center",
  },
  decline: {
    backgroundColor: "#999",
    padding: 10,
    borderRadius: 8,
    width: "48%",
    alignItems: "center",
  },
  btntxt: { color: "#fff", fontWeight: "bold" },
  modalBg: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  modal: {
    width: "90%",
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
  },
  modalTitle: { fontSize: 18, fontWeight: "bold", marginBottom: 10 },
  claimItem: {
    backgroundColor: "#f3f3f3",
    padding: 12,
    borderRadius: 10,
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
  },
  date: { fontSize: 12, color: "#444" },
  closeBtn: {
    marginTop: 10,
    backgroundColor: "#265c3b",
    padding: 10,
    borderRadius: 8,
    alignItems: "center",
  },
  closeText: { color: "#fff", fontWeight: "bold" },
});

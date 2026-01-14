import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
} from "react-native";
import { supabase } from "../utils/supabase";

export default function PartnerDashboard({ navigation }) {
  const [redemptions, setRedemptions] = useState([]);
  const [totalUsers, setTotalUsers] = useState(0);
  const [totalRequests, setTotalRequests] = useState(0);
  const [loading, setLoading] = useState(false);

  const [plasticBin, setPlasticBin] = useState("active");
  const [cansBin, setCansBin] = useState("active");

  // BIN STATUS
  useEffect(() => {
    const fetchBins = async () => {
      const { data: plastic } = await supabase
        .from("plastic_bin_status")
        .select("status")
        .order("updated_at", { ascending: false })
        .limit(1)
        .single();

      const { data: cans } = await supabase
        .from("can_bin_status")
        .select("status")
        .order("updated_at", { ascending: false })
        .limit(1)
        .single();

      if (plastic) setPlasticBin(plastic.status);
      if (cans) setCansBin(cans.status);
    };

    fetchBins();
    const i = setInterval(fetchBins, 5000);
    return () => clearInterval(i);
  }, []);

  // DASHBOARD DATA
  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const { count: userCount } = await supabase
        .from("users")
        .select("*", { count: "exact", head: true });

      const { count: reqCount } = await supabase
        .from("redemptions")
        .select("*", { count: "exact", head: true })
        .eq("status", "pending");

      setTotalUsers(userCount || 0);
      setTotalRequests(reqCount || 0);

      const { data: redemptionData } = await supabase
        .from("redemptions")
        .select("id, reward_name, points_spent, user_id")
        .eq("status", "pending")
        .order("created_at", { ascending: true })
        .limit(1);

      const { data: profiles } = await supabase
        .from("profiles")
        .select("org_code, full_name");

      const mapped = (redemptionData || []).map((r) => {
        const p = profiles?.find((x) => x.org_code === r.user_id);
        return { ...r, full_name: p?.full_name ?? "Unknown User" };
      });

      setRedemptions(mapped);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    const i = setInterval(fetchDashboardData, 10000);
    return () => clearInterval(i);
  }, []);

  const handleApprove = async (item) => {
    try {
      await supabase
        .from("redemptions")
        .update({ status: "approved", updated_at: new Date().toISOString() })
        .eq("id", item.id);

      const { data: user } = await supabase
        .from("users")
        .select("points")
        .eq("user_id", item.user_id)
        .single();

      const newPoints = Math.max((user?.points || 0) - item.points_spent, 0);

      await supabase
        .from("users")
        .update({ points: newPoints })
        .eq("user_id", item.user_id);

      fetchDashboardData();
      Alert.alert("Approved", "Redemption approved.");
    } catch (e) {
      Alert.alert("Error", e.message);
    }
  };

  const handleDecline = async (item) => {
    await supabase
      .from("redemptions")
      .update({ status: "declined" })
      .eq("id", item.id);

    fetchDashboardData();
    Alert.alert("Declined", "Redemption declined.");
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.dashboardTitle}>Dashboard</Text>

      {/* STATS */}
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{totalUsers}</Text>
          <Text style={styles.statLabel}>Total Users</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{totalRequests}</Text>
          <Text style={styles.statLabel}>Total Reward Requests</Text>
        </View>
      </View>

      {/* 🔥 PENDING HEADER WITH VIEW ALL */}
      <View style={styles.pendingHeader}>
        <Text style={styles.sectionTitle}>Pending Rewards</Text>
        <TouchableOpacity onPress={() => navigation.navigate("Rewards")}>
          <Text style={styles.viewAll}>View All</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator color="#fff" />
      ) : redemptions.length === 0 ? (
        <Text style={{ color: "#fff" }}>No pending requests</Text>
      ) : (
        redemptions.map((item) => (
          <View key={item.id} style={styles.card}>
            <Text style={styles.title}>{item.reward_name}</Text>
            <Text style={styles.sub}>User: {item.full_name}</Text>
            <Text style={styles.sub}>Points: {item.points_spent}</Text>

            <View style={styles.row}>
              <TouchableOpacity style={styles.approve} onPress={() => handleApprove(item)}>
                <Text style={styles.btntxt}>Approve</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.decline} onPress={() => handleDecline(item)}>
                <Text style={styles.btntxt}>Decline</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))
      )}

      {/* BIN STATUS */}
      <View style={styles.binSection}>
        <Text style={styles.subtitle}>Plastic Bin</Text>
        <View style={[styles.binCard, plasticBin === "full" ? styles.binFull : styles.binActive]}>
          <Text style={styles.binText}>{plasticBin === "full" ? "⚠️ FULL" : "🗑️ ACTIVE"}</Text>
        </View>

        <Text style={styles.subtitle}>Cans Bin</Text>
        <View style={[styles.binCard, cansBin === "full" ? styles.binFull : styles.binActive]}>
          <Text style={styles.binText}>{cansBin === "full" ? "⚠️ FULL" : "🗑️ ACTIVE"}</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, paddingTop: 30, backgroundColor: "#265c3b" },
  dashboardTitle: { fontSize: 20, fontWeight: "bold", color: "#fff", marginBottom: 16 },
  statsRow: { flexDirection: "row", marginBottom: 20 },
  statCard: { flex: 1, backgroundColor: "#fff", margin: 6, borderRadius: 16, padding: 20, alignItems: "center" },
  statNumber: { fontSize: 22, fontWeight: "bold", color: "#265c3b" },
  statLabel: { fontSize: 14, color: "#555" },

  pendingHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginVertical: 14,
  },

  sectionTitle: { fontSize: 18, fontWeight: "bold", color: "#fff" },
  viewAll: { color: "#fff", textDecorationLine: "underline" },

  card: { backgroundColor: "#fff", padding: 16, borderRadius: 12, marginBottom: 12 },
  title: { fontSize: 16, fontWeight: "bold", color: "#265c3b" },
  sub: { color: "#444", marginTop: 4 },
  row: { flexDirection: "row", marginTop: 12, justifyContent: "space-between" },
  approve: { backgroundColor: "#316E4C", padding: 10, borderRadius: 8, width: "48%", alignItems: "center" },
  decline: { backgroundColor: "#999", padding: 10, borderRadius: 8, width: "48%", alignItems: "center" },
  btntxt: { color: "#fff", fontWeight: "bold" },

  subtitle: { fontSize: 18, fontWeight: "bold", color: "#fff" },
  binSection: { marginTop: 24 },
  binCard: { padding: 24, borderRadius: 10, marginTop: 6, alignItems: "center" },
  binFull: { backgroundColor: "#c0392b" },
  binActive: { backgroundColor: "#2980b9" },
  binText: { color: "#fff", fontWeight: "bold", fontSize: 16 },
});

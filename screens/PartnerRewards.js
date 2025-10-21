import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from "react-native";
import { supabase } from "../utils/supabase";

export default function PendingRewards() {
  const [redemptions, setRedemptions] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchPendingRewards = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("redemptions")
        .select("*")
        .eq("status", "pending")
        .order("created_at", { ascending: true });

      if (!error) setRedemptions(data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPendingRewards();
    const interval = setInterval(fetchPendingRewards, 5000);
    return () => clearInterval(interval);
  }, []);

  // ✅ Updated Approve Function
  const handleApprove = async (item) => {
    try {
      // 1️⃣ Approve the redemption
      const { error: updateError } = await supabase
        .from("redemptions")
        .update({ status: "approved", updated_at: new Date().toISOString() })
        .eq("id", item.id);

      if (updateError) {
        Alert.alert("Error", "Failed to approve redemption.");
        return;
      }

      // 2️⃣ Fetch user's current points
      const { data: userRow, error: userFetchError } = await supabase
        .from("users")
        .select("points")
        .eq("user_id", item.user_id)
        .maybeSingle();

      if (userFetchError || !userRow) {
        Alert.alert("Error", "User not found in database.");
        return;
      }

      const currentPoints = userRow.points ?? 0;
      const newPoints = currentPoints - (item.points_spent ?? 0);

      if (newPoints < 0) {
        Alert.alert("Error", "User does not have enough points.");
        return;
      }

      // 3️⃣ Deduct points after approval
      const { error: deductError } = await supabase
        .from("users")
        .update({ points: newPoints })
        .eq("user_id", item.user_id);

      if (deductError) {
        Alert.alert("Error", "Failed to deduct points from user.");
        return;
      }

      // 4️⃣ Refresh list & notify
      fetchPendingRewards();
      Alert.alert("Success", "Redemption approved and points deducted.");
    } catch (err) {
      console.error("Approval error:", err);
      Alert.alert("Error", "Something went wrong during approval.");
    }
  };

  const handleDecline = async (item) => {
    const { error } = await supabase
      .from("redemptions")
      .update({ status: "declined", updated_at: new Date().toISOString() })
      .eq("id", item.id);
    if (error) {
      Alert.alert("Error", "Failed to decline.");
      return;
    }
    fetchPendingRewards();
    Alert.alert("Declined", "Redemption declined.");
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Pending Rewards</Text>

      {loading ? (
        <ActivityIndicator color="#fff" />
      ) : redemptions.length === 0 ? (
        <Text style={{ color: "#fff", marginTop: 12 }}>No pending requests</Text>
      ) : (
        redemptions.map((item) => (
          <View key={item.id} style={styles.card}>
            <Text style={styles.rewardName}>{item.reward_name}</Text>
            <Text style={styles.sub}>User: {item.user_id}</Text>
            <Text style={styles.sub}>Points: {item.points_spent}</Text>

            <View style={styles.row}>
              <TouchableOpacity
                style={styles.approve}
                onPress={() => handleApprove(item)}
              >
                <Text style={styles.btntxt}>Approve</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.decline}
                onPress={() => handleDecline(item)}
              >
                <Text style={styles.btntxt}>Decline</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: "#265c3b" },
  title: { fontSize: 20, fontWeight: "bold", color: "#fff", marginBottom: 16 },
  card: { backgroundColor: "#fff", padding: 16, borderRadius: 12, marginBottom: 12 },
  rewardName: { fontSize: 16, fontWeight: "bold", color: "#265c3b" },
  sub: { color: "#444", marginTop: 4 },
  row: { flexDirection: "row", marginTop: 12, justifyContent: "space-between" },
  approve: { backgroundColor: "#316E4C", paddingVertical: 10, borderRadius: 8, width: "48%", alignItems: "center" },
  decline: { backgroundColor: "#999", paddingVertical: 10, borderRadius: 8, width: "48%", alignItems: "center" },
  btntxt: { color: "#fff", fontWeight: "bold" },
});

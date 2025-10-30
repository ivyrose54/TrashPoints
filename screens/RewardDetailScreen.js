import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  ScrollView,
  Alert,
} from "react-native";
import { supabase } from "../utils/supabase";

export default function RewardDetailScreen({ route, navigation }) {
  const { reward } = route.params;

  const [progress, setProgress] = useState(0);
  const [currentPoints, setCurrentPoints] = useState(0);
  const cost =
    reward?.pointsRequired ??
    reward?.points ??
    reward?.points_spent ??
    0;

  // 🔸 Fetch user points on mount
  useEffect(() => {
    const fetchPoints = async () => {
      try {
        const { data: authData, error: authError } = await supabase.auth.getUser();
        if (authError || !authData?.user) {
          console.error("Auth error:", authError);
          return;
        }

        const authUserId = authData.user.id;

        // Get org_code (used as user_id reference)
        const { data: profile } = await supabase
          .from("profiles")
          .select("org_code")
          .eq("id", authUserId)
          .maybeSingle();

        const usersUserId = profile?.org_code ?? authUserId;

        // Fetch user's current points
        const { data: userRow, error: userFetchError } = await supabase
          .from("users")
          .select("points")
          .eq("user_id", usersUserId)
          .maybeSingle();

        if (userFetchError) {
          console.error("Failed to fetch user row:", userFetchError);
          return;
        }

        if (userRow?.points != null && cost > 0) {
          const ratio = Math.min(userRow.points / cost, 1); // cap at 100%
          setCurrentPoints(userRow.points);
          setProgress(ratio);
        }
      } catch (error) {
        console.error("Progress bar fetch error:", error);
      }
    };

    fetchPoints();
  }, [cost]);

  // 🔸 Handle reward redemption
  const handleRedeem = async () => {
    try {
      const { data: authData, error: authError } = await supabase.auth.getUser();

      if (authError || !authData?.user) {
        Alert.alert("Error", "Could not get authenticated user.");
        return;
      }
      const authUserId = authData.user.id;

      const { data: profile } = await supabase
        .from("profiles")
        .select("org_code")
        .eq("id", authUserId)
        .maybeSingle();

      const usersUserId = profile?.org_code ?? authUserId;

      const { data: userRow, error: userFetchError } = await supabase
        .from("users")
        .select("points")
        .eq("user_id", usersUserId)
        .maybeSingle();

      if (userFetchError) {
        Alert.alert("Error", "Failed to fetch user data.");
        return;
      }
      if (!userRow) {
        Alert.alert("Error", "User row not found in users table.");
        return;
      }

      const currentPoints = userRow.points ?? 0;
      if (currentPoints < cost) {
        Alert.alert("Not enough points", "You don’t have enough points to redeem this reward.");
        return;
      }

      // Insert into redemptions
      const insertPayload = {
        user_id: usersUserId,
        reward_id: reward?.id ?? null,
        reward_name: reward?.name ?? reward?.reward_name ?? "Reward",
        points_spent: cost,
        status: "pending",
        created_at: new Date().toISOString(),
      };

      const { data: insertData, error: insertError } = await supabase
        .from("redemptions")
        .insert([insertPayload])
        .select();

      if (insertError) {
        Alert.alert("Error", insertError.message || "Failed to create redemption.");
        return;
      }

      Alert.alert("Success", `You redeemed ${insertPayload.reward_name}. Waiting for approval.`);
      navigation.goBack();
    } catch (err) {
      console.error("Unexpected error in handleRedeem:", err);
      Alert.alert("Error", "Something went wrong.");
    }
  };

  return (
    <ScrollView style={styles.container}>
      <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
        <Text style={{ fontSize: 24, fontWeight: "900", color: "black" }}>{"←"}</Text>
      </TouchableOpacity>

      <Image source={reward.image} style={styles.image} />

      <View style={styles.detailContainer}>
        <Text style={styles.title}>{reward.name}</Text>

        {/* 🔸 Progress Bar */}
        <View style={styles.progressBackground}>
          <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
        </View>

        <Text style={styles.pointText}>
          {currentPoints} / {cost} points ({Math.round(progress * 100)}%)
        </Text>

        {progress >= 1 && (
          <Text style={styles.readyText}>✅ Ready to redeem!</Text>
        )}

        <Text style={styles.sectionTitle}>Reward Detail</Text>
        <Text style={styles.description}>{reward.description}</Text>

        <TouchableOpacity
          style={[styles.redeemNowBtn, { opacity: progress >= 1 ? 1 : 0.5 }]}
          disabled={progress < 1}
          onPress={handleRedeem}
        >
          <Text style={styles.redeemNowText}>REDEEM NOW</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: "#265C3A", flex: 1 },
  backButton: { position: "absolute", top: 40, left: 20, zIndex: 1 },
  image: { width: "100%", height: 180, resizeMode: "cover" },
  detailContainer: { padding: 20, backgroundColor: "#265C3A", flex: 1 },
  title: { color: "white", fontSize: 18, fontWeight: "bold", marginBottom: 8 },
  progressBackground: {
    height: 4,
    backgroundColor: "#444",
    borderRadius: 2,
    marginBottom: 6,
  },
  progressFill: {
    height: 4,
    backgroundColor: "yellow",
    borderRadius: 2,
  },
  pointText: {
    color: "white",
    marginBottom: 8,
    fontWeight: "bold",
    fontSize: 13,
  },
  readyText: {
    color: "#FFD700",
    fontWeight: "bold",
    marginBottom: 10,
  },
  sectionTitle: {
    color: "white",
    fontWeight: "bold",
    fontSize: 14,
    marginBottom: 4,
  },
  description: {
    color: "white",
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 30,
  },
  redeemNowBtn: {
    backgroundColor: "white",
    borderRadius: 30,
    paddingVertical: 12,
    alignItems: "center",
  },
  redeemNowText: { color: "#265C3A", fontWeight: "bold", fontSize: 14 },
});

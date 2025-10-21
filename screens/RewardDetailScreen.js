// screens/RewardDetailScreen.js
import React from "react";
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

  // cost detection (handles reward.pointsRequired OR reward.points)
  const cost = reward?.pointsRequired ?? reward?.points ?? reward?.points_spent ?? 0;
  const progress = 0; // you can calculate this if you fetch points locally

  const handleRedeem = async () => {
    try {
      // 1) get current auth user
      const {
        data: authData,
        error: authError
      } = await supabase.auth.getUser();

      if (authError || !authData?.user) {
        console.error("Auth error:", authError);
        Alert.alert("Error", "Could not get authenticated user.");
        return;
      }
      const authUserId = authData.user.id;

      // 2) resolve the users.user_id value used in your users table
      //    first try profiles.org_code (common in your app), otherwise fallback to auth id
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("org_code")
        .eq("id", authUserId)
        .maybeSingle(); // maybeSingle so it doesn't throw if no row

      const usersUserId = profile?.org_code ?? authUserId; // this should match users.user_id column

      // 3) fetch the user's current points from users table (use user_id column)
      const { data: userRow, error: userFetchError } = await supabase
        .from("users")
        .select("points")
        .eq("user_id", usersUserId)
        .maybeSingle();

      if (userFetchError) {
        console.error("Failed to fetch user row:", userFetchError);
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


      // 5) Insert into redemptions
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
        console.error("Redemption insert error:", insertError);

        // rollback: return points to user (best-effort)
        const { error: rollbackError } = await supabase
          .from("users")
          .update({ points: currentPoints })
          .eq("user_id", usersUserId);

        if (rollbackError) {
          console.error("Rollback failed:", rollbackError);
        }

        Alert.alert("Error", insertError.message || "Failed to create redemption. Points restored.");
        return;
      }

      console.log("Redemption created:", insertData);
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

      {/* replace with real image handling */}
      <Image source={reward.image} style={styles.image} />

      <View style={styles.detailContainer}>
        <Text style={styles.title}>{reward.name}</Text>

        <View style={styles.progressBackground}>
          <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
        </View>

        <Text style={styles.pointText}>
          Cost: {cost} points
        </Text>

        <Text style={styles.sectionTitle}>Reward Detail</Text>
        <Text style={styles.description}>{reward.description}</Text>

        <TouchableOpacity style={styles.redeemNowBtn} onPress={handleRedeem}>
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
  progressBackground: { height: 4, backgroundColor: "#ccc", borderRadius: 2, marginBottom: 4 },
  progressFill: { height: 4, backgroundColor: "yellow", borderRadius: 2 },
  pointText: { color: "white", marginBottom: 12, fontWeight: "bold" },
  sectionTitle: { color: "white", fontWeight: "bold", fontSize: 14, marginBottom: 4 },
  description: { color: "white", fontSize: 13, lineHeight: 20, marginBottom: 30 },
  redeemNowBtn: { backgroundColor: "white", borderRadius: 30, paddingVertical: 12, alignItems: "center" },
  redeemNowText: { color: "#265C3A", fontWeight: "bold", fontSize: 14 },
});

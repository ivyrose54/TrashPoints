import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../utils/supabase';

export default function ProfileScreen({ navigation }) {
  const [name, setName] = useState('Loading...');
  const [userOrgCode, setUserOrgCode] = useState(''); // Added state for user ID
  const [points, setPoints] = useState(0);
  const [avatar] = useState(require('../assets/sample-profile.png')); // default avatar
  const [redeemHistory, setRedeemHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchProfile = async () => {
    setLoading(true);

    // 🔹 Get authenticated user
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData?.user) {
      console.log('Error fetching user:', userError?.message);
      setLoading(false);
      return;
    }

    const userId = userData.user.id;

    // 🔹 Fetch profile (full_name + org_code)
    const { data: profileData, error: profileError } = await supabase
      .from('profiles')
      .select('full_name, org_code')
      .eq('id', userId)
      .single();

    if (profileError) {
      console.log('Error fetching profile:', profileError.message);
    } else if (profileData) {
      setName(profileData.full_name || 'No Name');
      setUserOrgCode(profileData.org_code || ''); // Set user ID
    }

    // 🔹 Fetch points from users table (based on org_code)
    if (profileData?.org_code) {
      const { data: pointsData, error: pointsError } = await supabase
        .from('users')
        .select('points')
        .eq('user_id', profileData.org_code)
        .single();

      if (pointsError) {
        console.log('Error fetching points:', pointsError.message);
      } else if (pointsData) {
        setPoints(pointsData.points || 0);
      }
    }

    // 🔹 Fetch redeem history (based on org_code instead of userId)
    if (profileData?.org_code) {
      console.log('Fetching redemptions for org_code:', profileData.org_code);

      const { data: historyData, error: historyError } = await supabase
        .from('redemptions')
        .select('id, reward_name, points_spent, status, created_at')
        .eq('user_id', profileData.org_code)
        .order('created_at', { ascending: false });

      if (historyError) {
        console.log('Error fetching history:', historyError.message);
      } else {
        console.log('Fetched redemptions:', historyData);
        setRedeemHistory(historyData || []);
      }
    } else {
      console.log('No org_code found, skipping redemption fetch.');
    }

    setLoading(false);
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleSettingsPress = () => {
    navigation.navigate('Settings');
  };

  return (
    <View style={styles.container}>
      {/* 🔹 Top Section */}
      <View style={styles.topSection}>
        <TouchableOpacity style={styles.settingsIcon} onPress={handleSettingsPress}>
          <Ionicons name="settings-outline" size={24} color="white" />
        </TouchableOpacity>

        <Image source={avatar} style={styles.avatar} />
        <Text style={styles.name}>{name ?? 'Loading...'}</Text>
        <Text style={styles.userIdText}>ID: {userOrgCode ?? 'N/A'}</Text>

      </View>

      {/* 🔹 Points Section */}
      <View style={styles.infoSection}>
        <Text style={styles.label}>YOUR TOTAL POINTS</Text>
        <View style={styles.pointsRow}>
          <Text style={styles.points}>{points.toLocaleString()}</Text>
          <Text style={styles.pts}>PTS</Text>
        </View>
      </View>

      {/* 🔹 Redeem History Section */}
      <Text style={styles.historyTitle}>REDEEM HISTORY</Text>

      {loading ? (
        <ActivityIndicator size="large" color="#1C5A37" style={{ marginTop: 20 }} />
      ) : (
        <FlatList
          data={redeemHistory}
          keyExtractor={(item) => item.id.toString()}
          renderItem={({ item }) => (
            <View style={styles.historyItem}>
              <View>
                <Text style={styles.itemName}>{item.reward_name}</Text>
                <Text style={styles.itemDetails}>
                  {new Date(item.created_at).toLocaleString()}
                </Text>
              </View>
              <View style={styles.rightCol}>
                <Text style={styles.itemPoints}>{item.points_spent} pts</Text>
                <Text
                  style={[
                    styles.status,
                    { color: item.status === 'approved' ? 'green' : 'orange' },
                  ]}
                >
                  {item.status}
                </Text>
              </View>
            </View>
          )}
          contentContainerStyle={{ paddingBottom: 20 }}
          ListEmptyComponent={
            <Text style={{ textAlign: 'center', marginTop: 20, color: '#888' }}>
              No redeem history yet
            </Text>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  topSection: {
    backgroundColor: '#1C5A37',
    alignItems: 'center',
    paddingVertical: 30,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#ccc',
    marginBottom: 10,
  },
  name: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  userIdText: { // New style for user ID
    color: 'white',
    fontSize: 14,
    marginTop: 4,
  },
  infoSection: {
    alignItems: 'center',
    paddingVertical: 20,
    borderBottomColor: '#ddd',
    borderBottomWidth: 1,
  },
  label: {
    fontSize: 12,
    color: '#555',
  },
  pointsRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 5,
  },
  points: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#000',
  },
  pts: {
    fontSize: 16,
    marginLeft: 4,
    color: '#333',
  },
  historyTitle: {
    marginTop: 20,
    marginLeft: 20,
    fontSize: 14,
    fontWeight: 'bold',
    color: '#000',
  },
  historyItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomColor: '#ddd',
    borderBottomWidth: 1,
  },
  itemName: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#000',
  },
  itemDetails: {
    fontSize: 12,
    color: '#444',
  },
  itemPoints: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#000',
    textAlign: 'right',
  },
  status: {
    fontSize: 12,
    textAlign: 'right',
    marginTop: 4,
    fontWeight: '500',
  },
  rightCol: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  settingsIcon: {
    position: 'absolute',
    top: 30,
    right: 15,
    zIndex: 10,
  },
});

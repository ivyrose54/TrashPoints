import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { supabase } from '../utils/supabase';

export default function HomeScreen() {
  const [username, setUsername] = useState('');
  const [points, setPoints] = useState(null);
  const [plasticBin, setPlasticBin] = useState('active');
  const [cansBin, setCansBin] = useState('active');

  useEffect(() => {
    let intervalId;

    const fetchData = async () => {
      // 🔹 Get logged-in user
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError || !userData?.user) return;

      const userId = userData.user.id;

      // 🔹 Get user profile
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('full_name, org_code')
        .eq('id', userId)
        .single();

      if (profileError) return;

      setUsername(profileData.full_name);

      // 🔹 Get user points
      const { data: userPointsData, error: pointsError } = await supabase
        .from('users')
        .select('points')
        .eq('user_id', profileData.org_code)
        .single();

      if (!pointsError) {
        setPoints(userPointsData?.points || 0);
      }

      // 🔹 Fetch Plastic Bin status
      const { data: plasticData, error: plasticError } = await supabase
        .from('plastic_bin_status')
        .select('status')
        .order('updated_at', { ascending: false })
        .limit(1)
        .single();

      if (!plasticError && plasticData) {
        setPlasticBin(plasticData.status);
      }

      // 🔹 Fetch Can Bin status
      const { data: canData, error: canError } = await supabase
        .from('can_bin_status')
        .select('status')
        .order('updated_at', { ascending: false })
        .limit(1)
        .single();

      if (!canError && canData) {
        setCansBin(canData.status);
      }
    };

    fetchData();
    intervalId = setInterval(fetchData, 5000); // auto refresh every 5s

    return () => clearInterval(intervalId);
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.greeting}>Hello, {username || '...'}</Text>

      {/* Points Section */}
      <View style={styles.pointsCard}>
        <Text style={styles.pointsLabel}>YOUR TOTAL POINTS</Text>
        {points !== null ? (
          <Text style={styles.pointsValue}>
            {points.toLocaleString()} <Text style={styles.pts}>PTS</Text>
          </Text>
        ) : (
          <Text style={styles.pointsValue}>Loading...</Text>
        )}
      </View>

      {/* Plastic Bin */}
      <Text style={[styles.binHeader, { marginTop: 120 }]}>Plastic Bin</Text>
      <View
        style={[
          styles.binCard,
          plasticBin === 'full' ? styles.binFull : styles.binActive,
        ]}
      >
        <Text style={styles.binText}>
          {plasticBin === 'full'
            ? '⚠️ Plastic Bin is Full'
            : '🗑️ Plastic Bin is Active'}
        </Text>
      </View>

      {/* Can Bin */}
      <Text style={styles.binHeader}>Cans Bin</Text>
      <View
        style={[
          styles.binCard,
          cansBin === 'full' ? styles.binFull : styles.binActive,
        ]}
      >
        <Text style={styles.binText}>
          {cansBin === 'full'
            ? '⚠️ Can Bin is Full'
            : '🗑️ Can Bin is Active'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1C5A37',
    paddingTop: 60,
    paddingHorizontal: 20,
  },
  greeting: {
    color: 'white',
    fontSize: 22,
    marginBottom: 20,
  },
  pointsCard: {
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 20,
    alignItems: 'center',
    marginBottom: 30,
    minHeight: 120,
  },
  pointsLabel: {
    color: '#333',
    fontSize: 12,
    alignSelf: 'flex-start',
    fontWeight: 'bold',
  },
  pointsValue: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#000',
    marginTop: 12,
  },
  pts: {
    fontSize: 16,
    color: '#444',
  },
  binHeader: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 25,
    marginBottom: 8,
  },
  binCard: {
    padding: 20,
    borderRadius: 10,
    marginBottom: 10,
    alignItems: 'center',
  },
  binFull: { backgroundColor: '#c0392b' },
  binActive: { backgroundColor: '#2980b9' },
  binText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
});

// screens/PartnerDashboard.js
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { supabase } from '../utils/supabase';

export default function PartnerDashboard({ navigation }) {
  const [redemptions, setRedemptions] = useState([]);
  const [totalUsers, setTotalUsers] = useState(0);
  const [totalRequests, setTotalRequests] = useState(0);
  const [loading, setLoading] = useState(false);
  //bin status const
  const [plasticBin, setPlasticBin] = useState('active');
  const [cansBin, setCansBin] = useState('active');

  useEffect(() => {
    const fetchBins = async () => {
      try {
        // Fetch plastic bin
        const { data: plasticData, error: plasticError } = await supabase
          .from('plastic_bin_status')
          .select('status')
          .order('updated_at', { ascending: false })
          .limit(1)
          .single();

        if (plasticError) {
          console.log('Error fetching plastic bin:', plasticError.message);
        } else if (plasticData) {
          setPlasticBin(plasticData.status);
        }

        // Fetch cans bin
        const { data: canData, error: canError } = await supabase
          .from('can_bin_status')
          .select('status')
          .order('updated_at', { ascending: false })
          .limit(1)
          .single();

        if (canError) {
          console.log('Error fetching cans bin:', canError.message);
        } else if (canData) {
          setCansBin(canData.status);
        }
      } catch (err) {
        console.error('Error fetching bin status:', err.message);
      }
    };

    fetchBins();
    const interval = setInterval(fetchBins, 5000);
    return () => clearInterval(interval);
  }, []);

  // Fetch users and redemptions
  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      // Get total users
      const { count: userCount, error: userErr } = await supabase
        .from('users')
        .select('*', { count: 'exact', head: true });
      if (!userErr) setTotalUsers(userCount || 0);

      // Get total pending requests
      const { count: requestCount, error: reqErr } = await supabase
        .from('redemptions')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'pending');
      if (!reqErr) setTotalRequests(requestCount || 0);

      // Get pending rewards list
      const { data, error } = await supabase
        .from('redemptions')
        .select('*')
        .eq('status', 'pending')
        .order('created_at', { ascending: true })
        .limit(1); // ✅ show only 1 pending reward

      if (!error) setRedemptions(data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    const interval = setInterval(fetchDashboardData, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleApprove = async (item) => {
    try {
      // Step 1: Update redemption status
      const { error: redemptionError } = await supabase
        .from('redemptions')
        .update({ status: 'approved', updated_at: new Date().toISOString() })
        .eq('id', item.id);

      if (redemptionError) throw new Error('Failed to approve redemption.');

      // Step 2: Fetch user’s points
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('points')
        .eq('user_id', item.user_id)
        .single();

      if (userError) throw new Error('Failed to fetch user data.');

      // Step 3: Deduct points
      const newPoints = Math.max((userData.points || 0) - item.points_spent, 0);

      const { error: updateError } = await supabase
        .from('users')
        .update({ points: newPoints })
        .eq('user_id', item.user_id);

      if (updateError) throw new Error('Failed to deduct user points.');

      fetchDashboardData();
      Alert.alert(
        'Approved',
        `Redemption approved. Points deducted from user.`
      );
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  const handleDecline = async (item) => {
    const { error } = await supabase
      .from('redemptions')
      .update({ status: 'declined', updated_at: new Date().toISOString() })
      .eq('id', item.id);
    if (error) {
      Alert.alert('Error', 'Failed to decline.');
      return;
    }
    fetchDashboardData();
    Alert.alert('Declined', 'Redemption declined.');
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.dashboardTitle}>Dashboard</Text>

      {/* Stats row */}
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

      {/* Pending Rewards */}
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}>
        <Text style={styles.sectionTitle}>Pending Rewards</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Rewards')}>
          <Text style={{ color: 'white', textDecorationLine: 'underline' }}>
            View All
          </Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator color="#fff" />
      ) : redemptions.length === 0 ? (
        <Text style={{ color: '#fff', marginTop: 12 }}>
          No pending requests
        </Text>
      ) : (
        redemptions.map((item) => (
          <View key={item.id} style={styles.card}>
            <Text style={styles.title}>{item.reward_name}</Text>
            <Text style={styles.sub}>User: {item.user_id}</Text>
            <Text style={styles.sub}>Points: {item.points_spent}</Text>

            <View style={styles.row}>
              <TouchableOpacity
                style={styles.approve}
                onPress={() => handleApprove(item)}>
                <Text style={styles.btntxt}>Approve</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.decline}
                onPress={() => handleDecline(item)}>
                <Text style={styles.btntxt}>Decline</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))
      )}

      {/* Bin Status at the Bottom */}
      <View style={styles.binSection}>
        <Text style={styles.subtitle}>Plastic Bin</Text>
        <View
          style={[
            styles.binCard,
            plasticBin === 'full' ? styles.binFull : styles.binActive,
          ]}>
          <Text style={styles.binText}>
            {plasticBin === 'full'
              ? '⚠️ Plastic Bin is Full'
              : '🗑️ Plastic Bin is Active'}
          </Text>
        </View>

        <Text style={styles.subtitle}>Cans Bin</Text>
        <View
          style={[
            styles.binCard,
            cansBin === 'full' ? styles.binFull : styles.binActive,
          ]}>
          <Text style={styles.binText}>
            {cansBin === 'full'
              ? '⚠️ Cans Bin is Full'
              : '🗑️ Cans Bin is Active'}
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#265c3b' },
  dashboardTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 16,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#fff',
    marginHorizontal: 6,
    borderRadius: 16,
    paddingVertical: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statNumber: { fontSize: 22, fontWeight: 'bold', color: '#265c3b' },
  statLabel: { fontSize: 14, color: '#555', marginTop: 4, textAlign: 'center' },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginVertical: 14,
  },
  card: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  title: { fontSize: 16, fontWeight: 'bold', color: '#265c3b' },
  sub: { color: '#444', marginTop: 4 },
  row: { flexDirection: 'row', marginTop: 12, justifyContent: 'space-between' },
  approve: {
    backgroundColor: '#316E4C',
    paddingVertical: 10,
    borderRadius: 8,
    width: '48%',
    alignItems: 'center',
  },
  decline: {
    backgroundColor: '#999',
    paddingVertical: 10,
    borderRadius: 8,
    width: '48%',
    alignItems: 'center',
  },
  btntxt: { color: '#fff', fontWeight: 'bold' },

  // Bin Section at bottom
  subtitle: { fontSize: 18, fontWeight: 'bold', color: '#fff' },
  binSection: { marginTop: 24 },
  binCard: {
    padding: 24,
    borderRadius: 10,
    marginTop: 6,
    alignItems: 'center',
  },
  binFull: { backgroundColor: '#c0392b' },
  binActive: { backgroundColor: '#2980b9' },
  binText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
});

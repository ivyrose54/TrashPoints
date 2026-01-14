import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  TouchableOpacity,
  Dimensions,
  Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { supabase } from '../utils/supabase';

// Reward data
const rewards = [
  { id: '1', image: require('../assets/rice.jpg'), name: '1 kilogram Rice', pointsRequired: 250, description: 'A basic food for every home. Redeem this 1 kilogram of rice to help with your daily meals.' },
  { id: '2', image: require('../assets/noodles.jpg'), name: '1 pack Noodles', pointsRequired: 50, description: 'Quick and tasty noodles. Perfect for a fast and easy meal anytime.' },
  { id: '3', image: require('../assets/sardines.jpg'), name: '1 Canned Sardines', pointsRequired: 100, description: 'A can of delicious sardines. Great for a simple and healthy meal.' },
  { id: '4', image: require('../assets/butter.jpg'), name: 'Butter Coconut Biscuits', pointsRequired: 120, description: 'Crispy biscuits with a coconut taste. A sweet snack to enjoy with family or friends.' },
  { id: '5', image: require('../assets/safeguard.jpg'), name: 'Safeguard Soap', pointsRequired: 200, description: 'Stay clean and protected every day. Safeguard keeps your skin fresh and safe.' },
  { id: '6', image: require('../assets/ariel.jpeg'), name: 'Ariel Detergent', pointsRequired: 75, description: 'Wash clothes easily with Ariel. It removes stains and keeps them smelling good.' },
  { id: '7', image: require('../assets/head.jpg'), name: 'Head & Shoulder Shampoo', pointsRequired: 50, description: 'Keep your hair clean and dandruff-free. Head & Shoulders leaves it fresh and soft.' },
  { id: '8', image: require('../assets/kopiko.jpg'), name: 'Kopiko 3in1', pointsRequired: 50, description: 'Enjoy a cup of Kopiko coffee. It’s creamy, sweet, and easy to make.' },
  { id: '9', image: require('../assets/sugar.jpg'), name: '¼ Brown sugar', pointsRequired: 100, description: 'Add natural sweetness to your drinks and desserts. A pack of brown sugar for your kitchen.' },
  { id: '10', image: require('../assets/axion.jpg'), name: 'Axion Dishwashing Paste', pointsRequired: 200, description: 'Clean dishes fast and easy. Axion removes grease and leaves them shining.' },
];

// Responsive sizing
const screenWidth = Dimensions.get('window').width;
const numColumns = 2;
const spacing = 16;
const itemSize = (screenWidth - spacing * (numColumns + 1)) / numColumns;

export default function RewardsScreen() {
  const navigation = useNavigation();
  const [points, setPoints] = useState(null);
  const [userId, setUserId] = useState(null);
  const [orgCode, setOrgCode] = useState(null);
  const [stockData, setStockData] = useState({}); // { '1': 'In Stock', '2': 'Out of Stock' }

  const fetchUserPoints = async () => {
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData?.user) return;
    const uid = userData.user.id;
    setUserId(uid);

    const { data: profile } = await supabase
      .from('profiles')
      .select('org_code')
      .eq('id', uid)
      .single();

    if (!profile) return;

    setOrgCode(profile.org_code);

    const { data: userPoints } = await supabase
      .from('users')
      .select('points')
      .eq('user_id', profile.org_code)
      .single();

    if (userPoints) setPoints(userPoints.points);
  };

  const fetchStock = async () => {
    const { data, error } = await supabase
      .from("reward_stock")
      .select("id, status");

    if (error) {
      console.log("Error fetching stock:", error.message);
      return;
    }

    const map = {};
    data?.forEach((row) => {
      map[String(row.id)] = row.status || "In Stock";
    });
    setStockData(map);
  };

  useEffect(() => {
    fetchUserPoints();
    fetchStock();
  }, []);

  const renderItem = ({ item }) => {
    const status = stockData[item.id] || "In Stock";
    const isOut = status === "Out of Stock";

    return (
      <View style={styles.itemContainer}>
        <Image source={item.image} style={styles.image} />
        <TouchableOpacity
          disabled={isOut}
          style={[
            styles.redeemButton,
            isOut && { backgroundColor: "gray", opacity: 0.4 },
          ]}
          onPress={() =>
            navigation.navigate('RewardDetail', {
              reward: item,
              userPoints: points,
              userId,
              orgCode,
              onRedeemSuccess: (newPoints) => setPoints(newPoints),
            })
          }
        >
          <Text
            style={[
              styles.redeemText,
              isOut && { color: "white" },
            ]}
          >
            {isOut ? "OUT OF STOCK" : "REDEEM"}
          </Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.pointsText}>
        {points !== null ? `${points.toLocaleString()} PTS` : 'Loading...'}
      </Text>

      <FlatList
        data={rewards}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        numColumns={2}
        contentContainerStyle={styles.list}
        columnWrapperStyle={{ justifyContent: 'space-between' }}
      />
    </View>
  );
}

// 💡 Responsive Android-optimized styles
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1C5A37',
    paddingTop: 60,
    paddingHorizontal: 15,
  },
  pointsText: {
    color: 'white',
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
  },
  list: {
    paddingBottom: 20,
  },
  itemContainer: {
    backgroundColor: '#4D8967',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'space-between',
    margin: spacing / 2,
    width: itemSize,
    height: itemSize,
    overflow: 'hidden',
    elevation: Platform.OS === 'android' ? 4 : 0,
  },
  image: {
    width: '100%',
    height: '75%',
    resizeMode: 'cover',
  },
  redeemButton: {
    backgroundColor: 'white',
    paddingVertical: 6,
    paddingHorizontal: 20,
    borderRadius: 20,
    marginBottom: 8,
  },
  redeemText: {
    color: '#4D8967',
    fontWeight: 'bold',
    fontSize: 12,
  },
});

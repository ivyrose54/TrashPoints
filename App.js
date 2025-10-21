if (typeof global.structuredClone !== 'function') {
  global.structuredClone = (obj) => JSON.parse(JSON.stringify(obj));
}
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';

// Screens
import HomeScreen from './screens/HomeScreen';
import RewardsScreen from './screens/RewardsScreen';
import RewardDetailScreen from './screens/RewardDetailScreen';
import ScannerScreen from './screens/ScannerScreen';
import ProfileScreen from './screens/ProfileScreen';
import SettingsScreen from './screens/SettingsScreen';
import LoginScreen from './screens/LoginScreen';
import RegisterScreen from './screens/RegisterScreen';
import PartnerLoginScreen from './screens/PartnerLoginScreen'; 
import PartnerDashboard from './screens/PartnerDashboard';
import PartnerUsers from './screens/PartnerUsers';
import PartnerRewards from './screens/PartnerRewards';
import PartnerProfile from './screens/PartnerProfile';


const Tab = createBottomTabNavigator();
const RootStack = createNativeStackNavigator();
const RewardsStack = createNativeStackNavigator();
const ProfileStack = createNativeStackNavigator();

// Rewards stack navigator component
function RewardsStackScreen() {
  return (
    <RewardsStack.Navigator screenOptions={{ headerShown: false }}>
      <RewardsStack.Screen name="RewardsMain" component={RewardsScreen} />
      <RewardsStack.Screen name="RewardDetail" component={RewardDetailScreen} />
    </RewardsStack.Navigator>
  );
}

// Profile stack navigator component
function ProfileStackScreen() {
  return (
    <ProfileStack.Navigator screenOptions={{ headerShown: false }}>
      <ProfileStack.Screen name="ProfileMain" component={ProfileScreen} />
      <ProfileStack.Screen name="Settings" component={SettingsScreen} />
    </ProfileStack.Navigator>
  );
}

// Bottom tab navigator for the main app
function MainTabs() {  // user UI
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ color, size }) => {
          let iconName;
          if (route.name === 'Home') iconName = 'home';
          else if (route.name === 'Rewards') iconName = 'gift';
          else if (route.name === 'Scanner') iconName = 'qr-code';
          else if (route.name === 'Profile') iconName = 'person';

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#fff',
        tabBarInactiveTintColor: '#ccc',
        tabBarStyle: { backgroundColor: '#316E4C' },
        headerShown: false,
      })}>
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Rewards" component={RewardsStackScreen} />
      <Tab.Screen name="Scanner" component={ScannerScreen} />
      <Tab.Screen name="Profile" component={ProfileStackScreen} />
    </Tab.Navigator>
  );
}

function PartnerTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ color, size }) => {
          let iconName;
          if (route.name === 'Dashboard') iconName = 'grid';
          else if (route.name === 'Users') iconName = 'people';
          else if (route.name === 'Rewards') iconName = 'trophy';
          else if (route.name === 'Profile') iconName = 'person';

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#fff',
        tabBarInactiveTintColor: '#ccc',
        tabBarStyle: { backgroundColor: '#316E4C' },
        headerShown: false,
      })}
    >
      <Tab.Screen name="Dashboard" component={PartnerDashboard} />
      <Tab.Screen name="Users" component={PartnerUsers} />
      <Tab.Screen name="Rewards" component={PartnerRewards} />
      <Tab.Screen name="Profile" component={PartnerProfile} />
    </Tab.Navigator>
  );
}


// Root stack navigator with Login, Register, and Main app tabs
export default function App() {
  return (
    <NavigationContainer>
      <RootStack.Navigator
        initialRouteName="Login"
        screenOptions={{ headerShown: false }}>
        <RootStack.Screen name="Login" component={LoginScreen} />
        <RootStack.Screen name="Register" component={RegisterScreen} />
        <RootStack.Screen name="PartnerLogin" component={PartnerLoginScreen} />
        <RootStack.Screen name="Main" component={MainTabs} />
        <RootStack.Screen name="PartnerMain" component={PartnerTabs} />

      </RootStack.Navigator>
    </NavigationContainer>
  );
}

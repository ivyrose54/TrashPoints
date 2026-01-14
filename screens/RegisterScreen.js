import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Image,
  Alert,
} from 'react-native';
import 'react-native-get-random-values';
import { v4 as uuidv4 } from 'uuid';
import { supabase } from '../utils/supabase';

export default function RegisterScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const orgCode = uuidv4();

  const isValidEmail = (email) => /\S+@\S+\.\S+/.test(email);

  const handleRegister = async () => {
  if (!fullName || !email || !password) {
    Alert.alert('Missing Fields', 'Please fill in all fields.');
    return;
  }

  if (!isValidEmail(email)) {
    Alert.alert('Invalid Email', 'Please enter a valid email address.');
    return;
  }

  const { data, error } = await supabase.auth.signUp({ email, password });

  if (error) {
    Alert.alert('Registration Failed', error.message);
    return;
  }

  const userId = data?.user?.id;

 if (userId) {
  // Insert into profiles
  const { error: profileError } = await supabase.from('profiles').insert([
    {
      id: userId,
      full_name: fullName,
      org_code: orgCode,
    },
  ]);

  if (profileError) {
    console.log('Error saving profile:', profileError.message);
  }

  // 👇 Also insert into users table with starting points = 0
  const { error: userError } = await supabase.from('users').insert([
    {
      user_id: userId,
      points: 0, // start new users with 0 points
    },
  ]);

  if (userError) {
    console.log('Error creating user points:', userError.message);
  }
}


  Alert.alert('Success', 'Check your email to confirm account.');
  navigation.navigate('Login');
};


  return (
    <View style={styles.container}>
      <Image source={require('../assets/logo.png')} style={styles.logo} />
  

      <Text style={styles.label}>Name</Text>
      <TextInput
        placeholder="Enter Full Name"
        style={styles.input}
        value={fullName}
        onChangeText={setFullName}
      />

      <Text style={styles.label}>Email</Text>
      <TextInput
        placeholder="Enter Email Address"
        style={styles.input}
        autoCapitalize="none"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
      />

      <Text style={styles.label}>Password</Text>
      <TextInput
        placeholder="Enter Password"
        style={styles.input}
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      <TouchableOpacity style={styles.registerButton} onPress={handleRegister}>
        <Text style={styles.registerText}>Register</Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => navigation.navigate('Login')}
        style={{ marginTop: 20 }}
      >
        <Text style={styles.loginLink}>Already have an account? Login</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logo: { width: 300, height: 300, marginBottom: 10 },
  label: {
    alignSelf: 'flex-start',
    marginLeft: 4,
    fontSize: 13,
    marginTop: 10,
    fontWeight: 'bold',
    color: '#333',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    width: '100%',
    borderRadius: 8,
    padding: 12,
    marginBottom: 5,
  },
  registerButton: {
    backgroundColor: 'black',
    padding: 15,
    borderRadius: 8,
    width: '100%',
    alignItems: 'center',
    marginTop: 20,
  },
  registerText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16, 
  },
  loginLink: {
    fontSize: 13,
    color: '#333',
    textDecorationLine: 'underline',
  },
});
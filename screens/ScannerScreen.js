import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { supabase } from '../utils/supabase';

export default function QRScreen() {
  const [orgCode, setOrgCode] = useState(null);

  const fetchOrgCode = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    const { data, error } = await supabase
      .from('profiles')
      .select('org_code')
      .eq('id', user.id)
      .single();

    if (data) setOrgCode(data.org_code);
  };

  useEffect(() => {
    fetchOrgCode();
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>SCAN QR CODE{'\n'}TO CONNECT TRASHBIN</Text>

      {orgCode ? (
        <>
          <View style={styles.qrContainer}>
            <QRCode value={orgCode} size={220} />
          </View>
          <View style={styles.instructionBox}>
            <Text style={styles.instructionText}>
              Instruction: Face the QR code in{'\n'}front of the camera to activate.
            </Text>
          </View>
        </>
      ) : (
        <Text style={styles.loadingText}>Loading QR code...</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#215732',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  title: {
    color: 'white',
    fontSize: 20,
    textAlign: 'center',
    marginBottom: 30,
    fontWeight: 'bold',
  },
  qrContainer: {
    backgroundColor: 'white',
    padding: 20,
    marginBottom: 30,
  },
  instructionBox: {
    backgroundColor: '#134126',
    padding: 15,
    width: '100%',
  },
  instructionText: {
    color: 'white',
    textAlign: 'center',
    fontSize: 14,
  },
  loadingText: {
    color: 'white',
    fontSize: 16,
  },
});
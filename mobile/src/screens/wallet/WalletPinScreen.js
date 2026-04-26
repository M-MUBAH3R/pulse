import React, { useState, useRef } from 'react';
import { View, Text, TextInput, StyleSheet, Alert, TouchableOpacity } from 'react-native';
import { COLORS, SIZES } from '../../utils/constants';
import { setupWalletPin } from '../../api/wallet';
import Button from '../../components/Button';

const WalletPinScreen = ({ navigation }) => {
  const [pin, setPin] = useState(['', '', '', '']);
  const [confirmPin, setConfirmPin] = useState(['', '', '', '']);
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const inputRefs = useRef([]);
  const confirmRefs = useRef([]);

  const handlePinChange = (value, index, isConfirm = false) => {
    const setter = isConfirm ? setConfirmPin : setPin;
    const refs = isConfirm ? confirmRefs : inputRefs;
    const current = isConfirm ? [...confirmPin] : [...pin];

    current[index] = value;
    setter(current);

    if (value && index < 3) {
      refs.current[index + 1]?.focus();
    }
  };

  const handleNext = () => {
    if (pin.some(d => !d)) {
      Alert.alert('Error', 'Please enter a 4-digit PIN');
      return;
    }
    setStep(2);
    setTimeout(() => confirmRefs.current[0]?.focus(), 100);
  };

  const handleSubmit = async () => {
    if (pin.join('') !== confirmPin.join('')) {
      Alert.alert('Error', 'PINs do not match. Please try again.');
      setConfirmPin(['', '', '', '']);
      confirmRefs.current[0]?.focus();
      return;
    }

    setLoading(true);
    try {
      await setupWalletPin(pin.join(''));
      Alert.alert('Success', 'Wallet PIN has been set!', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (error) {
      Alert.alert('Error', error.message || 'Failed to set PIN');
    } finally {
      setLoading(false);
    }
  };

  const renderPinInputs = (values, onChange, refs) => (
    <View style={styles.pinContainer}>
      {values.map((digit, index) => (
        <TextInput
          key={index}
          ref={(ref) => { refs.current[index] = ref; }}
          style={[styles.pinInput, digit ? styles.pinFilled : null]}
          value={digit ? '●' : ''}
          maxLength={1}
          keyboardType="number-pad"
          secureTextEntry
          onChangeText={(val) => onChange(val, index)}
          onKeyPress={({ nativeEvent }) => {
            if (nativeEvent.key === 'Backspace' && !values[index] && index > 0) {
              refs.current[index - 1]?.focus();
            }
          }}
        />
      ))}
    </View>
  );

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
        <Text style={styles.backText}>{'< Back'}</Text>
      </TouchableOpacity>

      <View style={styles.content}>
        <View style={styles.lockIcon}>
          <Text style={styles.lockEmoji}>🔒</Text>
        </View>

        <Text style={styles.title}>
          {step === 1 ? 'Set Wallet PIN' : 'Confirm PIN'}
        </Text>
        <Text style={styles.subtitle}>
          {step === 1
            ? 'Create a 4-digit PIN to secure your transactions'
            : 'Re-enter your PIN to confirm'}
        </Text>

        {step === 1
          ? renderPinInputs(pin, (val, idx) => handlePinChange(val, idx, false), inputRefs)
          : renderPinInputs(confirmPin, (val, idx) => handlePinChange(val, idx, true), confirmRefs)
        }

        <Button
          title={step === 1 ? 'Next' : 'Set PIN'}
          onPress={step === 1 ? handleNext : handleSubmit}
          loading={loading}
          style={styles.button}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  backBtn: { padding: SIZES.paddingMd, paddingTop: 60 },
  backText: { fontSize: SIZES.lg, color: COLORS.primary },
  content: { flex: 1, alignItems: 'center', paddingTop: 40 },
  lockIcon: { width: 80, height: 80, borderRadius: 40, backgroundColor: COLORS.surface, justifyContent: 'center', alignItems: 'center', marginBottom: 24 },
  lockEmoji: { fontSize: 36 },
  title: { fontSize: SIZES.xxl, fontWeight: 'bold', color: COLORS.text, marginBottom: 8 },
  subtitle: { fontSize: SIZES.md, color: COLORS.textSecondary, textAlign: 'center', marginBottom: 32, paddingHorizontal: 40 },
  pinContainer: { flexDirection: 'row', gap: 16, marginBottom: 40 },
  pinInput: { width: 56, height: 56, borderRadius: SIZES.radiusMd, borderWidth: 2, borderColor: COLORS.border, textAlign: 'center', fontSize: SIZES.xxl, backgroundColor: COLORS.surface },
  pinFilled: { borderColor: COLORS.primary, backgroundColor: COLORS.white },
  button: { width: 200 },
});

export default WalletPinScreen;

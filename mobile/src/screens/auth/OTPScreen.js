import React, { useState, useRef, useEffect } from 'react';
import { View, Text, TextInput, StyleSheet, Alert, TouchableOpacity } from 'react-native';
import Button from '../../components/Button';
import { verifyOTP, sendOTP } from '../../api/auth';
import { useAuth } from '../../context/AuthContext';
import { COLORS, SIZES } from '../../utils/constants';

const OTPScreen = ({ route, navigation }) => {
  const { phone } = route.params;
  const { login } = useAuth();
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(30);
  const inputRefs = useRef([]);

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleOtpChange = (value, index) => {
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    if (newOtp.every(d => d !== '')) {
      handleVerify(newOtp.join(''));
    }
  };

  const handleKeyPress = (e, index) => {
    if (e.nativeEvent.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async (otpCode) => {
    const code = otpCode || otp.join('');
    if (code.length !== 6) {
      Alert.alert('Error', 'Please enter the complete verification code');
      return;
    }

    setLoading(true);
    try {
      const result = await verifyOTP(phone, code);
      await login(result.token, result.user);
      if (result.isNewUser) {
        navigation.reset({
          index: 0,
          routes: [{ name: 'SetupProfile' }],
        });
      }
    } catch (error) {
      Alert.alert('Error', error.message || 'Invalid verification code');
      setOtp(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    try {
      await sendOTP(phone);
      setCountdown(30);
      Alert.alert('Success', 'Verification code resent');
    } catch (error) {
      Alert.alert('Error', error.message);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Verify your number</Text>
        <Text style={styles.subtitle}>
          Enter the 6-digit code sent to{'\n'}
          <Text style={styles.phone}>{phone}</Text>
        </Text>
      </View>

      <View style={styles.otpContainer}>
        {otp.map((digit, index) => (
          <TextInput
            key={index}
            ref={(ref) => (inputRefs.current[index] = ref)}
            style={[styles.otpInput, digit && styles.otpInputFilled]}
            value={digit}
            onChangeText={(value) => handleOtpChange(value, index)}
            onKeyPress={(e) => handleKeyPress(e, index)}
            keyboardType="number-pad"
            maxLength={1}
            autoFocus={index === 0}
          />
        ))}
      </View>

      <View style={styles.hint}>
        <Text style={styles.hintText}>
          Use code <Text style={styles.hintCode}>123456</Text> for development
        </Text>
      </View>

      <Button
        title="Verify"
        onPress={() => handleVerify()}
        loading={loading}
        disabled={otp.some(d => !d)}
        size="large"
        style={styles.button}
      />

      <View style={styles.resend}>
        {countdown > 0 ? (
          <Text style={styles.countdown}>
            Resend code in {countdown}s
          </Text>
        ) : (
          <TouchableOpacity onPress={handleResend}>
            <Text style={styles.resendText}>Resend Code</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingHorizontal: SIZES.paddingLarge,
    paddingTop: 40,
  },
  header: {
    marginBottom: 40,
  },
  title: {
    fontSize: SIZES.xxl,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: SIZES.base,
    color: COLORS.textSecondary,
    lineHeight: 22,
  },
  phone: {
    fontWeight: '600',
    color: COLORS.text,
  },
  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  otpInput: {
    width: 50,
    height: 56,
    borderRadius: SIZES.borderRadius,
    backgroundColor: COLORS.backgroundDark,
    textAlign: 'center',
    fontSize: SIZES.xl,
    fontWeight: '600',
    color: COLORS.text,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  otpInputFilled: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.white,
  },
  hint: {
    alignItems: 'center',
    marginBottom: 24,
  },
  hintText: {
    fontSize: SIZES.sm,
    color: COLORS.textLight,
  },
  hintCode: {
    fontWeight: '700',
    color: COLORS.primary,
  },
  button: {
    width: '100%',
  },
  resend: {
    alignItems: 'center',
    marginTop: 24,
  },
  countdown: {
    fontSize: SIZES.md,
    color: COLORS.textSecondary,
  },
  resendText: {
    fontSize: SIZES.md,
    fontWeight: '600',
    color: COLORS.primary,
  },
});

export default OTPScreen;

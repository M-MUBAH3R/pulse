import React, { useState } from 'react';
import { View, Text, StyleSheet, Alert } from 'react-native';
import Input from '../../components/Input';
import Button from '../../components/Button';
import { deposit } from '../../api/wallet';
import { COLORS, SIZES } from '../../utils/constants';

const DepositScreen = ({ navigation }) => {
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);

  const quickAmounts = [10, 25, 50, 100, 250, 500];

  const handleDeposit = async () => {
    const amountNum = parseFloat(amount);
    if (!amountNum || amountNum <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }

    setLoading(true);
    try {
      const result = await deposit(amountNum);
      Alert.alert(
        'Success',
        `$${amountNum.toFixed(2)} deposited. New balance: $${result.balance.toFixed(2)}`,
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } catch (error) {
      Alert.alert('Error', error.message || 'Failed to deposit');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Add Money</Text>
      <Text style={styles.subtitle}>Deposit funds into your PULSE wallet</Text>

      <View style={styles.amountSection}>
        <Text style={styles.label}>Amount</Text>
        <View style={styles.amountRow}>
          <Text style={styles.currencySymbol}>$</Text>
          <Input
            value={amount}
            onChangeText={setAmount}
            placeholder="0.00"
            keyboardType="decimal-pad"
            autoFocus
            style={styles.amountInput}
            inputStyle={styles.amountInputField}
          />
        </View>
      </View>

      <View style={styles.quickAmounts}>
        {quickAmounts.map((amt) => (
          <Button
            key={amt}
            title={`$${amt}`}
            variant={amount === String(amt) ? 'primary' : 'outline'}
            size="small"
            onPress={() => setAmount(String(amt))}
            style={styles.quickButton}
          />
        ))}
      </View>

      <View style={styles.infoCard}>
        <Text style={styles.infoIcon}>ℹ️</Text>
        <Text style={styles.infoText}>
          This is a demo deposit. In production, this would connect to your bank or payment method.
        </Text>
      </View>

      <Button
        title={`Deposit $${amount || '0.00'}`}
        onPress={handleDeposit}
        loading={loading}
        disabled={!amount || parseFloat(amount) <= 0}
        size="large"
        style={styles.depositButton}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingHorizontal: SIZES.paddingLarge,
    paddingTop: 16,
  },
  title: {
    fontSize: SIZES.xxl,
    fontWeight: '700',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: SIZES.md,
    color: COLORS.textSecondary,
    marginTop: 4,
    marginBottom: 32,
  },
  amountSection: {
    marginBottom: 24,
  },
  label: {
    fontSize: SIZES.sm,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 8,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  currencySymbol: {
    fontSize: 36,
    fontWeight: '700',
    color: COLORS.text,
    marginRight: 8,
  },
  amountInput: {
    flex: 1,
    marginBottom: 0,
  },
  amountInputField: {
    fontSize: 36,
    fontWeight: '700',
    backgroundColor: 'transparent',
    borderWidth: 0,
    paddingHorizontal: 0,
  },
  quickAmounts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 32,
  },
  quickButton: {
    minWidth: 80,
  },
  infoCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.backgroundDark,
    borderRadius: SIZES.borderRadius,
    padding: 16,
    marginBottom: 32,
  },
  infoIcon: {
    fontSize: 16,
    marginRight: 12,
  },
  infoText: {
    flex: 1,
    fontSize: SIZES.sm,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  depositButton: {
    marginTop: 'auto',
    marginBottom: 40,
  },
});

export default DepositScreen;

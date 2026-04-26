import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, Alert, TouchableOpacity, FlatList,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import Input from '../../components/Input';
import Button from '../../components/Button';
import Avatar from '../../components/Avatar';
import { sendMoney, getBalance } from '../../api/wallet';
import { getContacts } from '../../api/contacts';
import { COLORS, SIZES } from '../../utils/constants';

const SendMoneyScreen = ({ navigation }) => {
  const [contacts, setContacts] = useState([]);
  const [selectedContact, setSelectedContact] = useState(null);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [balance, setBalance] = useState(0);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState('select'); // select, amount, confirm

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [contactsData, balanceData] = await Promise.all([
        getContacts(),
        getBalance(),
      ]);
      setContacts(contactsData.contacts);
      setBalance(balanceData.balance);
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };

  const handleSelectContact = (contact) => {
    setSelectedContact(contact);
    setStep('amount');
  };

  const handleContinue = () => {
    const amountNum = parseFloat(amount);
    if (!amountNum || amountNum <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }
    if (amountNum > balance) {
      Alert.alert('Error', 'Insufficient balance');
      return;
    }
    setStep('confirm');
  };

  const handleSend = async () => {
    setLoading(true);
    try {
      await sendMoney(
        selectedContact.contactUser.id,
        parseFloat(amount),
        note || undefined
      );
      Alert.alert(
        'Success',
        `$${amount} sent to ${selectedContact.contactUser.name}`,
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } catch (error) {
      Alert.alert('Error', error.message || 'Failed to send money');
    } finally {
      setLoading(false);
    }
  };

  const renderContactItem = ({ item }) => (
    <TouchableOpacity
      style={styles.contactItem}
      onPress={() => handleSelectContact(item)}
      activeOpacity={0.7}
    >
      <Avatar
        name={item.contactUser?.name || '?'}
        uri={item.contactUser?.avatar}
        size={44}
      />
      <View style={styles.contactInfo}>
        <Text style={styles.contactName}>{item.contactUser?.name}</Text>
        <Text style={styles.contactPhone}>{item.contactUser?.phone}</Text>
      </View>
    </TouchableOpacity>
  );

  if (step === 'select') {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Send to</Text>
        <FlatList
          data={contacts}
          renderItem={renderContactItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyText}>No contacts found. Add contacts first.</Text>
            </View>
          }
        />
      </View>
    );
  }

  if (step === 'amount') {
    return (
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.amountContainer}>
          <View style={styles.recipientBadge}>
            <Avatar
              name={selectedContact.contactUser?.name}
              size={40}
            />
            <Text style={styles.recipientName}>
              {selectedContact.contactUser?.name}
            </Text>
          </View>

          <Text style={styles.amountLabel}>Enter Amount</Text>
          <View style={styles.amountInput}>
            <Text style={styles.currencySymbol}>$</Text>
            <Input
              value={amount}
              onChangeText={setAmount}
              placeholder="0.00"
              keyboardType="decimal-pad"
              autoFocus
              style={styles.amountField}
              inputStyle={styles.amountFieldInput}
            />
          </View>
          <Text style={styles.balanceText}>
            Available: ${balance.toFixed(2)}
          </Text>

          <Input
            label="Note (optional)"
            value={note}
            onChangeText={setNote}
            placeholder="What's it for?"
            maxLength={500}
          />

          <Button
            title="Continue"
            onPress={handleContinue}
            disabled={!amount || parseFloat(amount) <= 0}
            size="large"
            style={styles.button}
          />
        </View>
      </KeyboardAvoidingView>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.confirmContainer}>
        <Text style={styles.confirmTitle}>Confirm Transfer</Text>

        <View style={styles.confirmCard}>
          <Avatar
            name={selectedContact.contactUser?.name}
            size={60}
          />
          <Text style={styles.confirmName}>
            {selectedContact.contactUser?.name}
          </Text>
          <Text style={styles.confirmAmount}>
            ${parseFloat(amount).toFixed(2)}
          </Text>
          {note && <Text style={styles.confirmNote}>"{note}"</Text>}
        </View>

        <Button
          title={`Send $${parseFloat(amount).toFixed(2)}`}
          onPress={handleSend}
          loading={loading}
          size="large"
          style={styles.button}
        />
        <Button
          title="Cancel"
          onPress={() => navigation.goBack()}
          variant="ghost"
          size="medium"
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingHorizontal: SIZES.padding,
    paddingTop: 16,
  },
  title: {
    fontSize: SIZES.xl,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 16,
  },
  list: {
    paddingBottom: 20,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: COLORS.border,
  },
  contactInfo: {
    marginLeft: 12,
    flex: 1,
  },
  contactName: {
    fontSize: SIZES.base,
    fontWeight: '600',
    color: COLORS.text,
  },
  contactPhone: {
    fontSize: SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  amountContainer: {
    flex: 1,
    paddingTop: 20,
  },
  recipientBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.backgroundDark,
    borderRadius: SIZES.borderRadius,
    padding: 12,
    marginBottom: 32,
  },
  recipientName: {
    fontSize: SIZES.base,
    fontWeight: '600',
    color: COLORS.text,
    marginLeft: 12,
  },
  amountLabel: {
    fontSize: SIZES.md,
    color: COLORS.textSecondary,
    marginBottom: 12,
    textAlign: 'center',
  },
  amountInput: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  currencySymbol: {
    fontSize: 36,
    fontWeight: '700',
    color: COLORS.text,
    marginRight: 4,
  },
  amountField: {
    flex: 1,
    marginBottom: 0,
  },
  amountFieldInput: {
    fontSize: 36,
    fontWeight: '700',
    textAlign: 'center',
    backgroundColor: 'transparent',
    borderWidth: 0,
  },
  balanceText: {
    fontSize: SIZES.sm,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: 32,
  },
  button: {
    marginTop: 16,
  },
  confirmContainer: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 40,
  },
  confirmTitle: {
    fontSize: SIZES.xxl,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 32,
  },
  confirmCard: {
    backgroundColor: COLORS.backgroundDark,
    borderRadius: SIZES.borderRadiusLarge,
    padding: 32,
    alignItems: 'center',
    width: '100%',
    marginBottom: 32,
  },
  confirmName: {
    fontSize: SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
    marginTop: 12,
  },
  confirmAmount: {
    fontSize: 42,
    fontWeight: '800',
    color: COLORS.primary,
    marginTop: 16,
  },
  confirmNote: {
    fontSize: SIZES.md,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
    marginTop: 8,
  },
  empty: {
    alignItems: 'center',
    paddingTop: 40,
  },
  emptyText: {
    fontSize: SIZES.md,
    color: COLORS.textSecondary,
  },
});

export default SendMoneyScreen;

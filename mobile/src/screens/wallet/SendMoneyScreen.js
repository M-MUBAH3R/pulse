import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, Alert, TouchableOpacity, FlatList,
  KeyboardAvoidingView, Platform, TextInput,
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
  const [pin, setPin] = useState(['', '', '', '']);
  const [balance, setBalance] = useState(0);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState('select');
  const pinRefs = useRef([]);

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
      setBalance(parseFloat(balanceData.balance));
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
    if (amountNum > 2000) {
      Alert.alert('Error', 'Amount exceeds per-transaction limit of $2,000');
      return;
    }
    setStep('confirm');
  };

  const handlePinChange = (value, index) => {
    const newPin = [...pin];
    newPin[index] = value;
    setPin(newPin);
    if (value && index < 3) {
      pinRefs.current[index + 1]?.focus();
    }
  };

  const handleSend = async () => {
    const pinStr = pin.join('');
    if (pinStr.length < 4) {
      Alert.alert('Error', 'Please enter your 4-digit wallet PIN');
      return;
    }

    setLoading(true);
    try {
      await sendMoney(
        selectedContact.contactUser.id,
        parseFloat(amount),
        note || undefined,
        pinStr
      );
      Alert.alert(
        'Success',
        `$${amount} sent to ${selectedContact.contactUser.name}`,
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } catch (error) {
      Alert.alert('Error', error.message || 'Failed to send money');
      setPin(['', '', '', '']);
      pinRefs.current[0]?.focus();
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
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.backText}>{'< Back'}</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Send Money</Text>
          <View style={{ width: 50 }} />
        </View>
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
        <View style={styles.header}>
          <TouchableOpacity onPress={() => setStep('select')}>
            <Text style={styles.backText}>{'< Back'}</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Enter Amount</Text>
          <View style={{ width: 50 }} />
        </View>
        <View style={styles.amountContainer}>
          <View style={styles.recipientBadge}>
            <Avatar name={selectedContact.contactUser?.name} size={40} />
            <Text style={styles.recipientName}>
              {selectedContact.contactUser?.name}
            </Text>
          </View>

          <Text style={styles.amountLabel}>Amount</Text>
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
            Available: ${balance.toFixed(2)} | Limit: $2,000/txn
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
      <View style={styles.header}>
        <TouchableOpacity onPress={() => setStep('amount')}>
          <Text style={styles.backText}>{'< Back'}</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Confirm Payment</Text>
        <View style={{ width: 50 }} />
      </View>

      <View style={styles.confirmContainer}>
        <View style={styles.confirmCard}>
          <Avatar name={selectedContact.contactUser?.name} size={64} />
          <Text style={styles.confirmName}>{selectedContact.contactUser?.name}</Text>
          <Text style={styles.confirmAmount}>${parseFloat(amount).toFixed(2)}</Text>
          {note ? <Text style={styles.confirmNote}>"{note}"</Text> : null}
        </View>

        {/* PIN Entry */}
        <View style={styles.pinSection}>
          <Text style={styles.pinLabel}>Enter Wallet PIN</Text>
          <View style={styles.pinContainer}>
            {pin.map((digit, index) => (
              <TextInput
                key={index}
                ref={(ref) => { pinRefs.current[index] = ref; }}
                style={[styles.pinInput, digit ? styles.pinFilled : null]}
                value={digit ? '●' : ''}
                maxLength={1}
                keyboardType="number-pad"
                secureTextEntry
                onChangeText={(val) => handlePinChange(val, index)}
                onKeyPress={({ nativeEvent }) => {
                  if (nativeEvent.key === 'Backspace' && !pin[index] && index > 0) {
                    pinRefs.current[index - 1]?.focus();
                  }
                }}
              />
            ))}
          </View>
        </View>

        <View style={styles.securityNote}>
          <Text style={styles.securityNoteText}>
            🔒 This transaction is secured with fraud detection and PIN verification
          </Text>
        </View>

        <Button
          title={loading ? 'Sending...' : `Send $${parseFloat(amount).toFixed(2)}`}
          onPress={handleSend}
          loading={loading}
          size="large"
          style={styles.button}
        />

        <TouchableOpacity onPress={() => { setStep('select'); setPin(['', '', '', '']); }}>
          <Text style={styles.cancelText}>Cancel</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: SIZES.paddingMd, paddingTop: 60, backgroundColor: COLORS.primary },
  backText: { color: COLORS.white, fontSize: SIZES.lg },
  headerTitle: { fontSize: SIZES.title, fontWeight: 'bold', color: COLORS.white },
  list: { padding: SIZES.paddingMd },
  contactItem: { flexDirection: 'row', alignItems: 'center', padding: 14, marginBottom: 8, borderRadius: SIZES.radiusMd, backgroundColor: COLORS.surface },
  contactInfo: { marginLeft: 12, flex: 1 },
  contactName: { fontSize: SIZES.lg, fontWeight: '600', color: COLORS.text },
  contactPhone: { fontSize: SIZES.sm, color: COLORS.textSecondary, marginTop: 2 },
  empty: { alignItems: 'center', padding: 40 },
  emptyText: { color: COLORS.textSecondary },
  amountContainer: { padding: SIZES.paddingLg, flex: 1 },
  recipientBadge: { flexDirection: 'row', alignItems: 'center', alignSelf: 'center', backgroundColor: COLORS.surface, borderRadius: 24, paddingHorizontal: 16, paddingVertical: 8, marginBottom: 32 },
  recipientName: { marginLeft: 10, fontSize: SIZES.lg, fontWeight: '600', color: COLORS.text },
  amountLabel: { fontSize: SIZES.md, color: COLORS.textSecondary, marginBottom: 8 },
  amountInput: { flexDirection: 'row', alignItems: 'center' },
  currencySymbol: { fontSize: 36, fontWeight: 'bold', color: COLORS.text, marginRight: 8 },
  amountField: { flex: 1 },
  amountFieldInput: { fontSize: 36, fontWeight: 'bold' },
  balanceText: { fontSize: SIZES.sm, color: COLORS.textSecondary, marginTop: 4, marginBottom: 24 },
  button: { marginTop: 24 },
  confirmContainer: { flex: 1, padding: SIZES.paddingLg, alignItems: 'center' },
  confirmCard: { alignItems: 'center', backgroundColor: COLORS.surface, borderRadius: SIZES.radiusLg, padding: 32, width: '100%', marginBottom: 24 },
  confirmName: { fontSize: SIZES.xl, fontWeight: '600', color: COLORS.text, marginTop: 12 },
  confirmAmount: { fontSize: 42, fontWeight: 'bold', color: COLORS.primary, marginTop: 8 },
  confirmNote: { fontSize: SIZES.md, color: COLORS.textSecondary, marginTop: 8, fontStyle: 'italic' },
  pinSection: { alignItems: 'center', marginBottom: 20 },
  pinLabel: { fontSize: SIZES.md, color: COLORS.text, fontWeight: '600', marginBottom: 12 },
  pinContainer: { flexDirection: 'row', gap: 12 },
  pinInput: { width: 50, height: 50, borderRadius: SIZES.radiusMd, borderWidth: 2, borderColor: COLORS.border, textAlign: 'center', fontSize: SIZES.xxl, backgroundColor: COLORS.surface },
  pinFilled: { borderColor: COLORS.primary },
  securityNote: { backgroundColor: '#F0F8FF', padding: 12, borderRadius: SIZES.radiusSm, marginBottom: 20, width: '100%' },
  securityNoteText: { fontSize: SIZES.sm, color: COLORS.info, textAlign: 'center' },
  cancelText: { color: COLORS.textSecondary, fontSize: SIZES.md, marginTop: 16 },
});

export default SendMoneyScreen;

import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, RefreshControl } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { COLORS, SIZES } from '../../utils/constants';
import { getBalance, getTransactions } from '../../api/wallet';

const WalletScreen = ({ navigation }) => {
  const [balance, setBalance] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [balData, txnData] = await Promise.all([
        getBalance(),
        getTransactions(),
      ]);
      setBalance(balData);
      setTransactions(txnData.transactions || []);
    } catch (error) {
      console.error('Failed to load wallet data:', error);
    }
  }, []);

  useFocusEffect(useCallback(() => { loadData(); }, [loadData]));

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const formatDate = (date) => {
    const d = new Date(date);
    const now = new Date();
    const diff = now - d;
    if (diff < 60000) return 'Just now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    if (diff < 172800000) return 'Yesterday';
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const renderTransaction = ({ item }) => {
    const isSent = item.direction === 'sent';
    const isDeposit = item.type === 'deposit';
    const otherUser = isSent ? item.receiver : item.sender;

    return (
      <View style={styles.txnItem}>
        <View style={[styles.txnIcon, { backgroundColor: isSent ? '#FFF0F0' : '#F0FFF0' }]}>
          <Text style={styles.txnIconText}>{isDeposit ? '↓' : isSent ? '↑' : '↓'}</Text>
        </View>
        <View style={styles.txnInfo}>
          <Text style={styles.txnName}>
            {isDeposit ? 'Deposit' : otherUser?.name || 'Unknown'}
          </Text>
          <Text style={styles.txnDate}>{formatDate(item.createdAt)}</Text>
          {item.flagged && <Text style={styles.flaggedBadge}>Under review</Text>}
        </View>
        <Text style={[styles.txnAmount, { color: isSent && !isDeposit ? COLORS.error : COLORS.success }]}>
          {isSent && !isDeposit ? '-' : '+'}${parseFloat(item.amount).toFixed(2)}
        </Text>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Wallet</Text>
        <TouchableOpacity onPress={() => navigation.navigate('WalletPin')}>
          <Text style={styles.pinBtn}>🔒</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={transactions}
        keyExtractor={(item) => item.id}
        renderItem={renderTransaction}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListHeaderComponent={
          <View>
            {/* Balance Card */}
            <View style={[styles.balanceCard, balance?.isFrozen && styles.frozenCard]}>
              {balance?.isFrozen && (
                <View style={styles.frozenBanner}>
                  <Text style={styles.frozenText}>WALLET FROZEN</Text>
                </View>
              )}
              <Text style={styles.balanceLabel}>Available Balance</Text>
              <Text style={styles.balanceAmount}>
                ${balance ? parseFloat(balance.balance).toFixed(2) : '0.00'}
              </Text>
              <View style={styles.limitInfo}>
                <Text style={styles.limitText}>
                  Daily limit: ${balance?.dailyLimit?.toFixed(2) || '5000.00'}
                </Text>
                <Text style={styles.limitText}>
                  Spent today: ${balance?.dailySpent?.toFixed(2) || '0.00'}
                </Text>
              </View>
              {!balance?.hasPin && (
                <TouchableOpacity
                  style={styles.setupPinBanner}
                  onPress={() => navigation.navigate('WalletPin')}
                >
                  <Text style={styles.setupPinText}>Set up a PIN to secure your wallet</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Action Buttons */}
            <View style={styles.actions}>
              <TouchableOpacity
                style={styles.actionBtn}
                onPress={() => navigation.navigate('SendMoney')}
              >
                <View style={[styles.actionIcon, { backgroundColor: '#E8E6FF' }]}>
                  <Text style={styles.actionIconText}>↑</Text>
                </View>
                <Text style={styles.actionText}>Send</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionBtn}
                onPress={() => navigation.navigate('Deposit')}
              >
                <View style={[styles.actionIcon, { backgroundColor: '#E8FFE8' }]}>
                  <Text style={styles.actionIconText}>↓</Text>
                </View>
                <Text style={styles.actionText}>Deposit</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionBtn}
                onPress={() => navigation.navigate('PaymentRequests')}
              >
                <View style={[styles.actionIcon, { backgroundColor: '#FFF3E0' }]}>
                  <Text style={styles.actionIconText}>📋</Text>
                </View>
                <Text style={styles.actionText}>Requests</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.actionBtn}>
                <View style={[styles.actionIcon, { backgroundColor: '#F0F0F0' }]}>
                  <Text style={styles.actionIconText}>📊</Text>
                </View>
                <Text style={styles.actionText}>Statement</Text>
              </TouchableOpacity>
            </View>

            {/* Security Info */}
            <View style={styles.securityBar}>
              <Text style={styles.securityText}>
                🛡 Tier: {balance?.tier?.toUpperCase() || 'BASIC'}
              </Text>
              <Text style={styles.securityText}>
                Per txn: ${balance?.perTransactionLimit?.toFixed(2) || '2000.00'}
              </Text>
            </View>

            <Text style={styles.sectionTitle}>Recent Transactions</Text>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>💳</Text>
            <Text style={styles.emptyTitle}>No Transactions</Text>
            <Text style={styles.emptyText}>Your transaction history will appear here</Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.surface },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: SIZES.paddingMd, paddingTop: 60, backgroundColor: COLORS.primary },
  headerTitle: { fontSize: SIZES.title, fontWeight: 'bold', color: COLORS.white },
  pinBtn: { fontSize: 24 },
  balanceCard: { margin: SIZES.paddingMd, padding: SIZES.paddingLg, borderRadius: SIZES.radiusLg, backgroundColor: COLORS.primary, overflow: 'hidden' },
  frozenCard: { backgroundColor: COLORS.frozen },
  frozenBanner: { backgroundColor: 'rgba(0,0,0,0.3)', padding: 6, borderRadius: 4, alignSelf: 'flex-start', marginBottom: 8 },
  frozenText: { color: COLORS.white, fontSize: SIZES.xs, fontWeight: 'bold', letterSpacing: 1 },
  balanceLabel: { color: 'rgba(255,255,255,0.8)', fontSize: SIZES.md },
  balanceAmount: { color: COLORS.white, fontSize: 42, fontWeight: 'bold', marginTop: 4 },
  limitInfo: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 16 },
  limitText: { color: 'rgba(255,255,255,0.7)', fontSize: SIZES.xs },
  setupPinBanner: { marginTop: 12, backgroundColor: 'rgba(255,255,255,0.2)', padding: 10, borderRadius: SIZES.radiusSm },
  setupPinText: { color: COLORS.white, fontSize: SIZES.sm, textAlign: 'center' },
  actions: { flexDirection: 'row', justifyContent: 'space-around', padding: SIZES.paddingMd },
  actionBtn: { alignItems: 'center' },
  actionIcon: { width: 52, height: 52, borderRadius: 26, justifyContent: 'center', alignItems: 'center', marginBottom: 6 },
  actionIconText: { fontSize: 22 },
  actionText: { fontSize: SIZES.sm, color: COLORS.text, fontWeight: '500' },
  securityBar: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: SIZES.paddingMd, paddingVertical: 10, backgroundColor: COLORS.surface, borderTopWidth: 1, borderBottomWidth: 1, borderColor: COLORS.border },
  securityText: { fontSize: SIZES.xs, color: COLORS.textSecondary },
  sectionTitle: { fontSize: SIZES.lg, fontWeight: '600', color: COLORS.text, padding: SIZES.paddingMd, paddingBottom: 8 },
  txnItem: { flexDirection: 'row', alignItems: 'center', padding: SIZES.paddingMd, backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  txnIcon: { width: 42, height: 42, borderRadius: 21, justifyContent: 'center', alignItems: 'center' },
  txnIconText: { fontSize: 18, fontWeight: 'bold' },
  txnInfo: { flex: 1, marginLeft: 12 },
  txnName: { fontSize: SIZES.md, fontWeight: '600', color: COLORS.text },
  txnDate: { fontSize: SIZES.sm, color: COLORS.textSecondary, marginTop: 2 },
  flaggedBadge: { fontSize: SIZES.xs, color: COLORS.warning, fontWeight: '600', marginTop: 2 },
  txnAmount: { fontSize: SIZES.lg, fontWeight: '700' },
  empty: { alignItems: 'center', padding: 40 },
  emptyIcon: { fontSize: 48, marginBottom: 16 },
  emptyTitle: { fontSize: SIZES.xl, fontWeight: '600', color: COLORS.text },
  emptyText: { fontSize: SIZES.md, color: COLORS.textSecondary, marginTop: 4 },
});

export default WalletScreen;

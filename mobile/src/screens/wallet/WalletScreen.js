import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet, RefreshControl,
} from 'react-native';
import Avatar from '../../components/Avatar';
import { getBalance, getTransactions } from '../../api/wallet';
import { useAuth } from '../../context/AuthContext';
import { COLORS, SIZES } from '../../utils/constants';

const WalletScreen = ({ navigation }) => {
  const { user } = useAuth();
  const [balance, setBalance] = useState(0);
  const [currency, setCurrency] = useState('USD');
  const [transactions, setTransactions] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [balanceData, txnData] = await Promise.all([
        getBalance(),
        getTransactions(),
      ]);
      setBalance(balanceData.balance);
      setCurrency(balanceData.currency);
      setTransactions(txnData.transactions);
    } catch (error) {
      console.error('Error loading wallet:', error);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const formatAmount = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
    }).format(amount);
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    const hours = Math.floor(diff / (1000 * 60 * 60));

    if (hours < 1) return 'Just now';
    if (hours < 24) return `${hours}h ago`;
    if (hours < 48) return 'Yesterday';
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  const renderTransaction = ({ item }) => {
    const isSent = item.direction === 'sent';
    const otherUser = isSent ? item.receiver : item.sender;

    return (
      <TouchableOpacity style={styles.txnItem} activeOpacity={0.7}>
        <View style={[styles.txnIcon, {
          backgroundColor: isSent ? '#FFF0F0' : '#F0FFF4',
        }]}>
          <Text style={styles.txnIconText}>{isSent ? '↑' : '↓'}</Text>
        </View>
        <View style={styles.txnInfo}>
          <Text style={styles.txnName} numberOfLines={1}>
            {item.type === 'deposit' ? 'Deposit' : otherUser?.name || 'Unknown'}
          </Text>
          <Text style={styles.txnDate}>{formatDate(item.createdAt)}</Text>
          {item.note && (
            <Text style={styles.txnNote} numberOfLines={1}>{item.note}</Text>
          )}
        </View>
        <Text style={[styles.txnAmount, {
          color: isSent ? COLORS.error : COLORS.success,
        }]}>
          {isSent ? '-' : '+'}{formatAmount(item.amount)}
        </Text>
      </TouchableOpacity>
    );
  };

  const ListHeader = () => (
    <View>
      <View style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>Total Balance</Text>
        <Text style={styles.balanceAmount}>{formatAmount(balance)}</Text>
        <Text style={styles.balanceCurrency}>{currency}</Text>

        <View style={styles.actions}>
          <ActionButton
            icon="↑"
            label="Send"
            onPress={() => navigation.navigate('SendMoney')}
          />
          <ActionButton
            icon="↓"
            label="Deposit"
            onPress={() => navigation.navigate('Deposit')}
          />
          <ActionButton
            icon="⬜"
            label="QR Pay"
            onPress={() => {}}
          />
          <ActionButton
            icon="⋯"
            label="More"
            onPress={() => {}}
          />
        </View>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Recent Transactions</Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Wallet</Text>
      </View>

      <FlatList
        data={transactions}
        renderItem={renderTransaction}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={<ListHeader />}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.primary}
          />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>💳</Text>
            <Text style={styles.emptyText}>No transactions yet</Text>
          </View>
        }
      />
    </View>
  );
};

const ActionButton = ({ icon, label, onPress }) => (
  <TouchableOpacity style={styles.actionButton} onPress={onPress} activeOpacity={0.7}>
    <View style={styles.actionIcon}>
      <Text style={styles.actionIconText}>{icon}</Text>
    </View>
    <Text style={styles.actionLabel}>{label}</Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    paddingHorizontal: SIZES.padding,
    paddingTop: 60,
    paddingBottom: 16,
  },
  headerTitle: {
    fontSize: SIZES.xxxl,
    fontWeight: '800',
    color: COLORS.text,
  },
  list: {
    paddingHorizontal: SIZES.padding,
  },
  balanceCard: {
    backgroundColor: COLORS.primary,
    borderRadius: SIZES.borderRadiusLarge,
    padding: SIZES.paddingLarge,
    alignItems: 'center',
    marginBottom: 24,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 10,
  },
  balanceLabel: {
    fontSize: SIZES.md,
    color: 'rgba(255,255,255,0.7)',
    marginBottom: 8,
  },
  balanceAmount: {
    fontSize: 42,
    fontWeight: '800',
    color: COLORS.white,
  },
  balanceCurrency: {
    fontSize: SIZES.sm,
    color: 'rgba(255,255,255,0.6)',
    marginTop: 4,
    marginBottom: 24,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
  },
  actionButton: {
    alignItems: 'center',
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
  },
  actionIconText: {
    fontSize: 20,
    color: COLORS.white,
  },
  actionLabel: {
    fontSize: SIZES.xs,
    color: 'rgba(255,255,255,0.8)',
    fontWeight: '500',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: SIZES.lg,
    fontWeight: '700',
    color: COLORS.text,
  },
  txnItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: COLORS.border,
  },
  txnIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  txnIconText: {
    fontSize: 18,
    fontWeight: '600',
  },
  txnInfo: {
    flex: 1,
    marginLeft: 12,
  },
  txnName: {
    fontSize: SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
  },
  txnDate: {
    fontSize: SIZES.xs,
    color: COLORS.textLight,
    marginTop: 2,
  },
  txnNote: {
    fontSize: SIZES.xs,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  txnAmount: {
    fontSize: SIZES.base,
    fontWeight: '700',
  },
  empty: {
    alignItems: 'center',
    paddingTop: 40,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptyText: {
    fontSize: SIZES.md,
    color: COLORS.textSecondary,
  },
});

export default WalletScreen;

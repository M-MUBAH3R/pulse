import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, Alert, RefreshControl } from 'react-native';
import { COLORS, SIZES } from '../../utils/constants';
import { getPaymentRequests, respondToPaymentRequest } from '../../api/wallet';
import Avatar from '../../components/Avatar';
import Button from '../../components/Button';

const PaymentRequestsScreen = ({ navigation }) => {
  const [requests, setRequests] = useState([]);
  const [tab, setTab] = useState('received');
  const [refreshing, setRefreshing] = useState(false);

  const loadRequests = useCallback(async () => {
    try {
      const response = await getPaymentRequests(tab);
      setRequests(response.requests || []);
    } catch (error) {
      console.error('Failed to load requests:', error);
    }
  }, [tab]);

  useEffect(() => { loadRequests(); }, [loadRequests]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadRequests();
    setRefreshing(false);
  };

  const handleRespond = async (requestId, action) => {
    try {
      await respondToPaymentRequest(requestId, action);
      Alert.alert('Success', action === 'accept' ? 'Payment sent!' : 'Request declined');
      loadRequests();
    } catch (error) {
      Alert.alert('Error', error.message || 'Failed to process request');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return COLORS.warning;
      case 'accepted': return COLORS.success;
      case 'declined': return COLORS.error;
      case 'expired': return COLORS.textLight;
      default: return COLORS.textSecondary;
    }
  };

  const renderRequest = ({ item }) => {
    const otherUser = tab === 'received' ? item.requester : item.payer;
    return (
      <View style={styles.requestItem}>
        <Avatar name={otherUser?.name} uri={otherUser?.avatar} size={50} />
        <View style={styles.requestInfo}>
          <Text style={styles.requestName}>{otherUser?.name}</Text>
          <Text style={styles.requestNote}>{item.note || 'Payment request'}</Text>
          <Text style={[styles.requestStatus, { color: getStatusColor(item.status) }]}>
            {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
          </Text>
        </View>
        <View style={styles.requestRight}>
          <Text style={styles.requestAmount}>${parseFloat(item.amount).toFixed(2)}</Text>
          {tab === 'received' && item.status === 'pending' && (
            <View style={styles.actionBtns}>
              <TouchableOpacity
                style={[styles.actionBtn, styles.acceptBtn]}
                onPress={() => handleRespond(item.id, 'accept')}
              >
                <Text style={styles.acceptText}>Pay</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionBtn, styles.declineBtn]}
                onPress={() => handleRespond(item.id, 'decline')}
              >
                <Text style={styles.declineText}>Decline</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>{'< Back'}</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Payment Requests</Text>
        <View style={{ width: 50 }} />
      </View>

      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, tab === 'received' && styles.activeTab]}
          onPress={() => setTab('received')}
        >
          <Text style={[styles.tabText, tab === 'received' && styles.activeTabText]}>Received</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, tab === 'sent' && styles.activeTab]}
          onPress={() => setTab('sent')}
        >
          <Text style={[styles.tabText, tab === 'sent' && styles.activeTabText]}>Sent</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={requests}
        keyExtractor={(item) => item.id}
        renderItem={renderRequest}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No payment requests</Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: SIZES.paddingMd, paddingTop: 60, backgroundColor: COLORS.primary },
  backText: { color: COLORS.white, fontSize: SIZES.lg },
  headerTitle: { fontSize: SIZES.title, fontWeight: 'bold', color: COLORS.white },
  tabs: { flexDirection: 'row', backgroundColor: COLORS.surface, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  tab: { flex: 1, paddingVertical: 14, alignItems: 'center' },
  activeTab: { borderBottomWidth: 2, borderBottomColor: COLORS.primary },
  tabText: { fontSize: SIZES.md, color: COLORS.textSecondary },
  activeTabText: { color: COLORS.primary, fontWeight: '600' },
  requestItem: { flexDirection: 'row', alignItems: 'center', padding: SIZES.paddingMd, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  requestInfo: { flex: 1, marginLeft: 12 },
  requestName: { fontSize: SIZES.lg, fontWeight: '600', color: COLORS.text },
  requestNote: { fontSize: SIZES.sm, color: COLORS.textSecondary, marginTop: 2 },
  requestStatus: { fontSize: SIZES.xs, fontWeight: '600', marginTop: 4 },
  requestRight: { alignItems: 'flex-end' },
  requestAmount: { fontSize: SIZES.xl, fontWeight: 'bold', color: COLORS.text },
  actionBtns: { flexDirection: 'row', marginTop: 8, gap: 8 },
  actionBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: SIZES.radiusSm },
  acceptBtn: { backgroundColor: COLORS.success },
  declineBtn: { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border },
  acceptText: { color: COLORS.white, fontWeight: '600', fontSize: SIZES.sm },
  declineText: { color: COLORS.textSecondary, fontSize: SIZES.sm },
  empty: { alignItems: 'center', padding: 40 },
  emptyText: { color: COLORS.textSecondary },
});

export default PaymentRequestsScreen;

import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, RefreshControl, Alert } from 'react-native';
import { COLORS, SIZES } from '../../utils/constants';
import { getCallHistory } from '../../api/calls';
import Avatar from '../../components/Avatar';

const CallsScreen = ({ navigation }) => {
  const [calls, setCalls] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadCalls = useCallback(async () => {
    try {
      const response = await getCallHistory();
      setCalls(response.calls || []);
    } catch (error) {
      console.error('Failed to load calls:', error);
    }
  }, []);

  useEffect(() => { loadCalls(); }, [loadCalls]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadCalls();
    setRefreshing(false);
  };

  const formatDuration = (seconds) => {
    if (!seconds) return '';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatDate = (date) => {
    const d = new Date(date);
    const now = new Date();
    const diff = now - d;
    if (diff < 86400000) {
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    if (diff < 172800000) return 'Yesterday';
    return d.toLocaleDateString();
  };

  const getCallIcon = (call) => {
    if (call.direction === 'outgoing') {
      return call.status === 'ended' ? '↗' : '↗';
    }
    if (call.status === 'missed' || call.status === 'declined') return '↙';
    return '↙';
  };

  const getCallColor = (call) => {
    if (call.status === 'missed' || call.status === 'declined') return COLORS.error;
    return call.direction === 'outgoing' ? COLORS.primary : COLORS.success;
  };

  const getOtherUser = (call) => {
    return call.direction === 'outgoing' ? call.receiver : call.caller;
  };

  const renderCall = ({ item }) => {
    const otherUser = getOtherUser(item);
    return (
      <TouchableOpacity style={styles.callItem}>
        <Avatar name={otherUser?.name} uri={otherUser?.avatar} size={50} />
        <View style={styles.callInfo}>
          <Text style={styles.callName}>{otherUser?.name || 'Unknown'}</Text>
          <View style={styles.callDetails}>
            <Text style={[styles.callDirection, { color: getCallColor(item) }]}>
              {getCallIcon(item)} {item.direction}
            </Text>
            {item.duration > 0 && (
              <Text style={styles.callDuration}> ({formatDuration(item.duration)})</Text>
            )}
            {item.status === 'missed' && (
              <Text style={styles.missedText}> Missed</Text>
            )}
          </View>
        </View>
        <View style={styles.callMeta}>
          <Text style={styles.callTime}>{formatDate(item.createdAt)}</Text>
          <Text style={styles.callType}>{item.type === 'video' ? '📹' : '📞'}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Calls</Text>
      </View>

      <FlatList
        data={calls}
        keyExtractor={(item) => item.id}
        renderItem={renderCall}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>📞</Text>
            <Text style={styles.emptyTitle}>No Calls Yet</Text>
            <Text style={styles.emptyText}>Your call history will appear here</Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { padding: SIZES.paddingMd, paddingTop: 60, backgroundColor: COLORS.primary },
  headerTitle: { fontSize: SIZES.title, fontWeight: 'bold', color: COLORS.white },
  callItem: { flexDirection: 'row', alignItems: 'center', padding: SIZES.paddingMd, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  callInfo: { flex: 1, marginLeft: 12 },
  callName: { fontSize: SIZES.lg, fontWeight: '600', color: COLORS.text },
  callDetails: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  callDirection: { fontSize: SIZES.sm },
  callDuration: { fontSize: SIZES.sm, color: COLORS.textSecondary },
  missedText: { fontSize: SIZES.sm, color: COLORS.error },
  callMeta: { alignItems: 'flex-end' },
  callTime: { fontSize: SIZES.sm, color: COLORS.textSecondary },
  callType: { fontSize: 20, marginTop: 4 },
  empty: { alignItems: 'center', padding: 60 },
  emptyIcon: { fontSize: 48, marginBottom: 16 },
  emptyTitle: { fontSize: SIZES.xl, fontWeight: '600', color: COLORS.text },
  emptyText: { fontSize: SIZES.md, color: COLORS.textSecondary, marginTop: 4 },
});

export default CallsScreen;

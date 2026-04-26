import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, Modal, TextInput, RefreshControl } from 'react-native';
import { COLORS, SIZES } from '../../utils/constants';
import { getMyStatuses, getContactStatuses, createStatus, deleteStatus } from '../../api/status';
import Avatar from '../../components/Avatar';

const STATUS_COLORS = ['#6C63FF', '#FF6B6B', '#2ECC71', '#F39C12', '#3498DB', '#E74C3C', '#9B59B6'];

const StatusScreen = ({ navigation }) => {
  const [myStatuses, setMyStatuses] = useState([]);
  const [contactStatuses, setContactStatuses] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [selectedColor, setSelectedColor] = useState(STATUS_COLORS[0]);

  const loadStatuses = useCallback(async () => {
    try {
      const [mine, contacts] = await Promise.all([
        getMyStatuses(),
        getContactStatuses(),
      ]);
      setMyStatuses(mine.statuses || []);
      setContactStatuses(contacts.statuses || []);
    } catch (error) {
      console.error('Failed to load statuses:', error);
    }
  }, []);

  useEffect(() => { loadStatuses(); }, [loadStatuses]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadStatuses();
    setRefreshing(false);
  };

  const handleCreateStatus = async () => {
    if (!statusText.trim()) return;
    try {
      await createStatus('text', statusText, null, selectedColor);
      setStatusText('');
      setShowCreateModal(false);
      loadStatuses();
    } catch (error) {
      console.error('Failed to create status:', error);
    }
  };

  const formatTime = (date) => {
    const d = new Date(date);
    const now = new Date();
    const diff = now - d;
    if (diff < 60000) return 'Just now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    return d.toLocaleDateString();
  };

  const renderContactStatus = ({ item }) => (
    <TouchableOpacity
      style={styles.statusItem}
      onPress={() => navigation.navigate('StatusViewer', { statuses: item.statuses, user: item.user })}
    >
      <View style={[styles.statusRing, item.hasUnviewed ? styles.unviewedRing : styles.viewedRing]}>
        <Avatar name={item.user?.name} uri={item.user?.avatar} size={50} />
      </View>
      <View style={styles.statusInfo}>
        <Text style={styles.statusName}>{item.user?.name}</Text>
        <Text style={styles.statusTime}>{formatTime(item.statuses[0]?.createdAt)}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Status</Text>
      </View>

      <FlatList
        data={contactStatuses}
        keyExtractor={(item) => item.user?.id}
        renderItem={renderContactStatus}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListHeaderComponent={
          <View>
            {/* My Status */}
            <TouchableOpacity style={styles.myStatus} onPress={() => setShowCreateModal(true)}>
              <View style={styles.addStatusBtn}>
                <Avatar name="+" size={50} />
                <View style={styles.addIcon}>
                  <Text style={styles.addIconText}>+</Text>
                </View>
              </View>
              <View style={styles.statusInfo}>
                <Text style={styles.statusName}>My Status</Text>
                <Text style={styles.statusTime}>
                  {myStatuses.length > 0 ? `${myStatuses.length} updates` : 'Tap to add status'}
                </Text>
              </View>
            </TouchableOpacity>

            {contactStatuses.length > 0 && (
              <Text style={styles.sectionTitle}>Recent updates</Text>
            )}
          </View>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No status updates from contacts</Text>
          </View>
        }
      />

      {/* Floating action button */}
      <TouchableOpacity style={styles.fab} onPress={() => setShowCreateModal(true)}>
        <Text style={styles.fabIcon}>+</Text>
      </TouchableOpacity>

      {/* Create Status Modal */}
      <Modal visible={showCreateModal} animationType="slide" transparent={false}>
        <View style={[styles.createModal, { backgroundColor: selectedColor }]}>
          <View style={styles.createHeader}>
            <TouchableOpacity onPress={() => setShowCreateModal(false)}>
              <Text style={styles.closeBtn}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleCreateStatus}>
              <Text style={styles.postBtn}>Post</Text>
            </TouchableOpacity>
          </View>

          <TextInput
            style={styles.statusInput}
            placeholder="Type a status..."
            placeholderTextColor="rgba(255,255,255,0.7)"
            value={statusText}
            onChangeText={setStatusText}
            multiline
            maxLength={700}
            autoFocus
          />

          <View style={styles.colorPicker}>
            {STATUS_COLORS.map((color) => (
              <TouchableOpacity
                key={color}
                style={[
                  styles.colorOption,
                  { backgroundColor: color },
                  selectedColor === color && styles.selectedColor,
                ]}
                onPress={() => setSelectedColor(color)}
              />
            ))}
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { padding: SIZES.paddingMd, paddingTop: 60, backgroundColor: COLORS.primary },
  headerTitle: { fontSize: SIZES.title, fontWeight: 'bold', color: COLORS.white },
  myStatus: { flexDirection: 'row', alignItems: 'center', padding: SIZES.paddingMd, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  addStatusBtn: { position: 'relative' },
  addIcon: { position: 'absolute', bottom: 0, right: 0, width: 20, height: 20, borderRadius: 10, backgroundColor: COLORS.primary, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: COLORS.white },
  addIconText: { color: COLORS.white, fontSize: 14, fontWeight: 'bold' },
  statusItem: { flexDirection: 'row', alignItems: 'center', padding: SIZES.paddingMd, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  statusRing: { borderWidth: 2, borderRadius: 30, padding: 2 },
  unviewedRing: { borderColor: COLORS.primary },
  viewedRing: { borderColor: COLORS.textLight },
  statusInfo: { marginLeft: 12, flex: 1 },
  statusName: { fontSize: SIZES.lg, fontWeight: '600', color: COLORS.text },
  statusTime: { fontSize: SIZES.sm, color: COLORS.textSecondary, marginTop: 2 },
  sectionTitle: { fontSize: SIZES.md, fontWeight: '600', color: COLORS.textSecondary, padding: SIZES.paddingMd, paddingBottom: 4 },
  empty: { alignItems: 'center', padding: 40 },
  emptyText: { color: COLORS.textSecondary, fontSize: SIZES.md },
  fab: { position: 'absolute', bottom: 20, right: 20, width: 56, height: 56, borderRadius: 28, backgroundColor: COLORS.primary, justifyContent: 'center', alignItems: 'center', elevation: 5, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 4 },
  fabIcon: { color: COLORS.white, fontSize: 28, fontWeight: '300' },
  createModal: { flex: 1, justifyContent: 'center' },
  createHeader: { position: 'absolute', top: 50, left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: SIZES.paddingMd, zIndex: 1 },
  closeBtn: { color: COLORS.white, fontSize: SIZES.lg },
  postBtn: { color: COLORS.white, fontSize: SIZES.lg, fontWeight: 'bold' },
  statusInput: { fontSize: SIZES.xxl, color: COLORS.white, textAlign: 'center', padding: SIZES.paddingLg, minHeight: 100 },
  colorPicker: { position: 'absolute', bottom: 40, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 12 },
  colorOption: { width: 32, height: 32, borderRadius: 16, borderWidth: 2, borderColor: 'rgba(255,255,255,0.5)' },
  selectedColor: { borderWidth: 3, borderColor: COLORS.white },
});

export default StatusScreen;

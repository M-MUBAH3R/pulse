import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet, Alert, RefreshControl,
} from 'react-native';
import Avatar from '../../components/Avatar';
import Input from '../../components/Input';
import Button from '../../components/Button';
import { getContacts, addContact } from '../../api/contacts';
import { createPrivateChat } from '../../api/chats';
import { COLORS, SIZES } from '../../utils/constants';

const ContactsScreen = ({ navigation }) => {
  const [contacts, setContacts] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newPhone, setNewPhone] = useState('');
  const [addLoading, setAddLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const loadContacts = useCallback(async () => {
    try {
      const result = await getContacts();
      setContacts(result.contacts);
    } catch (error) {
      console.error('Error loading contacts:', error);
    }
  }, []);

  useEffect(() => {
    loadContacts();
  }, [loadContacts]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadContacts();
    setRefreshing(false);
  };

  const handleAddContact = async () => {
    if (!newPhone || newPhone.length < 10) {
      Alert.alert('Error', 'Please enter a valid phone number');
      return;
    }

    setAddLoading(true);
    try {
      await addContact(newPhone);
      setNewPhone('');
      setShowAddModal(false);
      await loadContacts();
      Alert.alert('Success', 'Contact added successfully');
    } catch (error) {
      Alert.alert('Error', error.message || 'Failed to add contact');
    } finally {
      setAddLoading(false);
    }
  };

  const handleStartChat = async (contact) => {
    try {
      const result = await createPrivateChat(contact.contactUser.id);
      navigation.navigate('Conversation', {
        chatId: result.chat.id,
        chatName: contact.contactUser.name,
        chatType: 'private',
      });
    } catch (error) {
      Alert.alert('Error', error.message || 'Failed to start chat');
    }
  };

  const filteredContacts = contacts.filter(c => {
    if (!searchQuery) return true;
    const name = c.contactUser?.name?.toLowerCase() || '';
    const phone = c.contactUser?.phone || '';
    return name.includes(searchQuery.toLowerCase()) || phone.includes(searchQuery);
  });

  const renderContact = ({ item }) => (
    <TouchableOpacity
      style={styles.contactItem}
      onPress={() => handleStartChat(item)}
      activeOpacity={0.7}
    >
      <Avatar
        name={item.contactUser?.name || '?'}
        uri={item.contactUser?.avatar}
        size={SIZES.avatar}
        showOnline
        isOnline={item.contactUser?.isOnline}
      />
      <View style={styles.contactInfo}>
        <Text style={styles.contactName}>
          {item.nickname || item.contactUser?.name}
        </Text>
        <Text style={styles.contactAbout} numberOfLines={1}>
          {item.contactUser?.about || 'Hey there! I am using PULSE'}
        </Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Contacts</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => setShowAddModal(!showAddModal)}
        >
          <Text style={styles.addIcon}>+</Text>
        </TouchableOpacity>
      </View>

      {showAddModal && (
        <View style={styles.addModal}>
          <Input
            value={newPhone}
            onChangeText={setNewPhone}
            placeholder="Enter phone number"
            keyboardType="phone-pad"
            autoFocus
          />
          <View style={styles.addActions}>
            <Button
              title="Cancel"
              variant="ghost"
              size="small"
              onPress={() => {
                setShowAddModal(false);
                setNewPhone('');
              }}
            />
            <Button
              title="Add Contact"
              size="small"
              onPress={handleAddContact}
              loading={addLoading}
            />
          </View>
        </View>
      )}

      <View style={styles.searchContainer}>
        <Input
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search contacts..."
          style={styles.searchInput}
        />
      </View>

      <FlatList
        data={filteredContacts}
        renderItem={renderContact}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.primary}
          />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>👥</Text>
            <Text style={styles.emptyTitle}>No contacts yet</Text>
            <Text style={styles.emptyText}>
              Tap the + button to add your first contact
            </Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SIZES.padding,
    paddingTop: 60,
    paddingBottom: 8,
  },
  headerTitle: {
    fontSize: SIZES.xxxl,
    fontWeight: '800',
    color: COLORS.text,
  },
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addIcon: {
    fontSize: 24,
    color: COLORS.white,
    fontWeight: '300',
  },
  addModal: {
    paddingHorizontal: SIZES.padding,
    paddingVertical: 12,
    backgroundColor: COLORS.backgroundDark,
    marginHorizontal: SIZES.padding,
    borderRadius: SIZES.borderRadius,
    marginBottom: 8,
  },
  addActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  searchContainer: {
    paddingHorizontal: SIZES.padding,
  },
  searchInput: {
    marginBottom: 8,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SIZES.padding,
    paddingVertical: 10,
  },
  contactInfo: {
    flex: 1,
    marginLeft: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: COLORS.border,
    paddingBottom: 10,
  },
  contactName: {
    fontSize: SIZES.base,
    fontWeight: '600',
    color: COLORS.text,
  },
  contactAbout: {
    fontSize: SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 80,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: SIZES.xl,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: SIZES.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
});

export default ContactsScreen;

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert } from 'react-native';
import Avatar from '../../components/Avatar';
import { useAuth } from '../../context/AuthContext';
import { COLORS, SIZES } from '../../utils/constants';

const ProfileScreen = ({ navigation }) => {
  const { user, logout } = useAuth();

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Logout', style: 'destructive', onPress: logout },
      ]
    );
  };

  const menuItems = [
    { icon: '👤', label: 'Edit Profile', onPress: () => navigation.navigate('EditProfile') },
    { icon: '🔔', label: 'Notifications', onPress: () => {} },
    { icon: '🔒', label: 'Privacy', onPress: () => {} },
    { icon: '💬', label: 'Chat Settings', onPress: () => {} },
    { icon: '🎨', label: 'Appearance', onPress: () => {} },
    { icon: '📦', label: 'Data & Storage', onPress: () => {} },
    { icon: '❓', label: 'Help & Support', onPress: () => {} },
    { icon: '📄', label: 'Terms & Privacy Policy', onPress: () => {} },
  ];

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Settings</Text>
      </View>

      <TouchableOpacity
        style={styles.profileCard}
        onPress={() => navigation.navigate('EditProfile')}
        activeOpacity={0.7}
      >
        <Avatar
          name={user?.name || 'User'}
          uri={user?.avatar}
          size={SIZES.avatarLarge}
        />
        <View style={styles.profileInfo}>
          <Text style={styles.profileName}>{user?.name || 'User'}</Text>
          <Text style={styles.profileAbout}>{user?.about || 'Hey there! I am using PULSE'}</Text>
          <Text style={styles.profilePhone}>{user?.phone}</Text>
        </View>
      </TouchableOpacity>

      <View style={styles.menu}>
        {menuItems.map((item, index) => (
          <TouchableOpacity
            key={index}
            style={styles.menuItem}
            onPress={item.onPress}
            activeOpacity={0.7}
          >
            <Text style={styles.menuIcon}>{item.icon}</Text>
            <Text style={styles.menuLabel}>{item.label}</Text>
            <Text style={styles.menuArrow}>›</Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutText}>Log Out</Text>
      </TouchableOpacity>

      <Text style={styles.version}>PULSE v1.0.0</Text>
    </ScrollView>
  );
};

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
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SIZES.padding,
    paddingVertical: 16,
    marginBottom: 8,
  },
  profileInfo: {
    flex: 1,
    marginLeft: 16,
  },
  profileName: {
    fontSize: SIZES.xl,
    fontWeight: '700',
    color: COLORS.text,
  },
  profileAbout: {
    fontSize: SIZES.md,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  profilePhone: {
    fontSize: SIZES.sm,
    color: COLORS.textLight,
    marginTop: 4,
  },
  menu: {
    backgroundColor: COLORS.background,
    paddingHorizontal: SIZES.padding,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 0.5,
    borderBottomColor: COLORS.border,
  },
  menuIcon: {
    fontSize: 20,
    width: 32,
  },
  menuLabel: {
    flex: 1,
    fontSize: SIZES.base,
    color: COLORS.text,
    marginLeft: 8,
  },
  menuArrow: {
    fontSize: 22,
    color: COLORS.textLight,
  },
  logoutButton: {
    marginHorizontal: SIZES.padding,
    marginTop: 24,
    paddingVertical: 14,
    alignItems: 'center',
    borderRadius: SIZES.borderRadius,
    backgroundColor: '#FFF0F0',
  },
  logoutText: {
    fontSize: SIZES.base,
    fontWeight: '600',
    color: COLORS.error,
  },
  version: {
    fontSize: SIZES.xs,
    color: COLORS.textLight,
    textAlign: 'center',
    marginTop: 24,
    marginBottom: 40,
  },
});

export default ProfileScreen;

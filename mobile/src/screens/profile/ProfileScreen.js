import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert, Switch } from 'react-native';
import { COLORS, SIZES, APP_VERSION } from '../../utils/constants';
import { useAuth } from '../../context/AuthContext';
import { updatePrivacy } from '../../api/auth';
import Avatar from '../../components/Avatar';

const ProfileScreen = ({ navigation }) => {
  const { user, logout } = useAuth();
  const [privacySettings, setPrivacySettings] = useState({
    readReceipts: user?.privacyReadReceipts !== false,
  });

  const handleToggle = async (key, value) => {
    setPrivacySettings({ ...privacySettings, [key]: value });
    try {
      await updatePrivacy({ privacyReadReceipts: value });
    } catch (error) {
      setPrivacySettings({ ...privacySettings, [key]: !value });
    }
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: logout },
    ]);
  };

  const MenuItem = ({ icon, title, subtitle, onPress, rightElement, danger }) => (
    <TouchableOpacity style={styles.menuItem} onPress={onPress} disabled={!onPress && !rightElement}>
      <Text style={styles.menuIcon}>{icon}</Text>
      <View style={styles.menuInfo}>
        <Text style={[styles.menuTitle, danger && { color: COLORS.error }]}>{title}</Text>
        {subtitle && <Text style={styles.menuSubtitle}>{subtitle}</Text>}
      </View>
      {rightElement || <Text style={styles.menuArrow}>{'>'}</Text>}
    </TouchableOpacity>
  );

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Settings</Text>
      </View>

      {/* Profile Card */}
      <TouchableOpacity style={styles.profileCard}>
        <Avatar name={user?.name} uri={user?.avatar} size={70} showOnline isOnline />
        <View style={styles.profileInfo}>
          <Text style={styles.profileName}>{user?.name}</Text>
          <Text style={styles.profileAbout}>{user?.about}</Text>
          <Text style={styles.profilePhone}>{user?.phone}</Text>
        </View>
        <Text style={styles.editIcon}>✏️</Text>
      </TouchableOpacity>

      {/* Account Section */}
      <Text style={styles.sectionTitle}>Account</Text>
      <View style={styles.section}>
        <MenuItem icon="🔑" title="Change PIN" subtitle="Update your account PIN" onPress={() => {}} />
        <MenuItem icon="🔒" title="Wallet Security" subtitle="Set wallet PIN & limits" onPress={() => navigation.navigate('WalletPin')} />
        <MenuItem icon="🔐" title="Two-Factor Auth" subtitle="Extra security layer" onPress={() => {}} />
        <MenuItem icon="📱" title="Biometric Login" subtitle="Use fingerprint or face ID" onPress={() => {}} />
      </View>

      {/* Privacy Section */}
      <Text style={styles.sectionTitle}>Privacy</Text>
      <View style={styles.section}>
        <MenuItem icon="🕐" title="Last Seen" subtitle={user?.privacyLastSeen || 'Everyone'} onPress={() => {}} />
        <MenuItem icon="📸" title="Profile Photo" subtitle={user?.privacyProfilePhoto || 'Everyone'} onPress={() => {}} />
        <MenuItem icon="ℹ️" title="About" subtitle={user?.privacyAbout || 'Everyone'} onPress={() => {}} />
        <MenuItem
          icon="✓"
          title="Read Receipts"
          rightElement={
            <Switch
              value={privacySettings.readReceipts}
              onValueChange={(val) => handleToggle('readReceipts', val)}
              trackColor={{ false: COLORS.border, true: COLORS.primaryLight }}
              thumbColor={privacySettings.readReceipts ? COLORS.primary : COLORS.textLight}
            />
          }
        />
      </View>

      {/* Notifications */}
      <Text style={styles.sectionTitle}>Notifications</Text>
      <View style={styles.section}>
        <MenuItem icon="🔔" title="Push Notifications" subtitle="Message & call alerts" onPress={() => {}} />
        <MenuItem icon="💰" title="Transaction Alerts" subtitle="Payment notifications" onPress={() => {}} />
      </View>

      {/* Chat Settings */}
      <Text style={styles.sectionTitle}>Chat Settings</Text>
      <View style={styles.section}>
        <MenuItem icon="🎨" title="Appearance" subtitle="Theme & chat wallpaper" onPress={() => {}} />
        <MenuItem icon="📦" title="Data & Storage" subtitle="Manage storage usage" onPress={() => {}} />
        <MenuItem icon="💾" title="Chat Backup" subtitle="Back up your messages" onPress={() => {}} />
      </View>

      {/* Support */}
      <Text style={styles.sectionTitle}>Support</Text>
      <View style={styles.section}>
        <MenuItem icon="❓" title="Help & Support" onPress={() => {}} />
        <MenuItem icon="📄" title="Terms & Privacy Policy" onPress={() => {}} />
        <MenuItem icon="⭐" title="Rate PULSE" onPress={() => {}} />
        <MenuItem icon="📤" title="Invite Friends" onPress={() => {}} />
      </View>

      {/* Danger Zone */}
      <View style={[styles.section, { marginTop: 20 }]}>
        <MenuItem icon="🚪" title="Logout" danger onPress={handleLogout} />
        <MenuItem icon="🗑" title="Delete Account" subtitle="Permanently delete your account" danger onPress={() => {
          Alert.alert('Delete Account', 'This action cannot be undone. Are you sure?', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Delete', style: 'destructive' },
          ]);
        }} />
      </View>

      <Text style={styles.version}>PULSE v{APP_VERSION}</Text>
      <View style={{ height: 40 }} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.surface },
  header: { padding: SIZES.paddingMd, paddingTop: 60, backgroundColor: COLORS.primary },
  headerTitle: { fontSize: SIZES.title, fontWeight: 'bold', color: COLORS.white },
  profileCard: { flexDirection: 'row', alignItems: 'center', padding: SIZES.paddingMd, backgroundColor: COLORS.white, marginBottom: 8 },
  profileInfo: { flex: 1, marginLeft: 14 },
  profileName: { fontSize: SIZES.xl, fontWeight: 'bold', color: COLORS.text },
  profileAbout: { fontSize: SIZES.md, color: COLORS.textSecondary, marginTop: 2 },
  profilePhone: { fontSize: SIZES.sm, color: COLORS.textLight, marginTop: 2 },
  editIcon: { fontSize: 18 },
  sectionTitle: { fontSize: SIZES.sm, fontWeight: '600', color: COLORS.textSecondary, paddingHorizontal: SIZES.paddingMd, paddingTop: 16, paddingBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 },
  section: { backgroundColor: COLORS.white, borderTopWidth: 1, borderBottomWidth: 1, borderColor: COLORS.border },
  menuItem: { flexDirection: 'row', alignItems: 'center', padding: SIZES.paddingMd, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  menuIcon: { fontSize: 20, width: 32 },
  menuInfo: { flex: 1 },
  menuTitle: { fontSize: SIZES.lg, color: COLORS.text },
  menuSubtitle: { fontSize: SIZES.sm, color: COLORS.textSecondary, marginTop: 2 },
  menuArrow: { color: COLORS.textLight, fontSize: SIZES.lg },
  version: { textAlign: 'center', color: COLORS.textLight, fontSize: SIZES.sm, marginTop: 20 },
});

export default ProfileScreen;

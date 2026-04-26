import React, { useState } from 'react';
import { View, Text, StyleSheet, Alert, TouchableOpacity } from 'react-native';
import Input from '../../components/Input';
import Button from '../../components/Button';
import Avatar from '../../components/Avatar';
import { updateProfile } from '../../api/auth';
import { useAuth } from '../../context/AuthContext';
import { COLORS, SIZES } from '../../utils/constants';

const SetupProfileScreen = () => {
  const { user, updateUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [about, setAbout] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Please enter your name');
      return;
    }

    setLoading(true);
    try {
      const result = await updateProfile({
        name: name.trim(),
        about: about.trim() || 'Hey there! I am using PULSE',
      });
      await updateUser(result.user);
    } catch (error) {
      Alert.alert('Error', error.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Set up your profile</Text>
        <Text style={styles.subtitle}>Add your name and a profile photo</Text>
      </View>

      <View style={styles.avatarSection}>
        <TouchableOpacity style={styles.avatarButton}>
          <Avatar name={name || 'User'} size={100} />
          <View style={styles.cameraIcon}>
            <Text style={styles.cameraText}>📷</Text>
          </View>
        </TouchableOpacity>
      </View>

      <View style={styles.form}>
        <Input
          label="Your Name"
          value={name}
          onChangeText={setName}
          placeholder="Enter your name"
          maxLength={100}
          autoFocus
        />
        <Input
          label="About"
          value={about}
          onChangeText={setAbout}
          placeholder="Hey there! I am using PULSE"
          maxLength={500}
        />
      </View>

      <Button
        title="Continue"
        onPress={handleSave}
        loading={loading}
        disabled={!name.trim()}
        size="large"
        style={styles.button}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingHorizontal: SIZES.paddingLarge,
    paddingTop: 40,
  },
  header: {
    marginBottom: 32,
  },
  title: {
    fontSize: SIZES.xxl,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: SIZES.base,
    color: COLORS.textSecondary,
  },
  avatarSection: {
    alignItems: 'center',
    marginBottom: 32,
  },
  avatarButton: {
    position: 'relative',
  },
  cameraIcon: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  cameraText: {
    fontSize: 14,
  },
  form: {
    flex: 1,
  },
  button: {
    marginBottom: 40,
  },
});

export default SetupProfileScreen;

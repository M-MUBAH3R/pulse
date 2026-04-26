import React from 'react';
import { View, Image, Text, StyleSheet } from 'react-native';
import { COLORS, SIZES } from '../utils/constants';

const Avatar = ({ uri, name, size = SIZES.avatar, showOnline, isOnline }) => {
  const initials = name
    ? name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
    : '?';

  const backgroundColor = getColorFromName(name || '');

  return (
    <View style={[styles.container, { width: size, height: size, borderRadius: size / 2 }]}>
      {uri ? (
        <Image
          source={{ uri }}
          style={[styles.image, { width: size, height: size, borderRadius: size / 2 }]}
        />
      ) : (
        <View style={[styles.placeholder, {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor,
        }]}>
          <Text style={[styles.initials, { fontSize: size * 0.38 }]}>{initials}</Text>
        </View>
      )}
      {showOnline && (
        <View style={[styles.onlineBadge, {
          backgroundColor: isOnline ? COLORS.online : COLORS.textLight,
          right: 0,
          bottom: 0,
        }]} />
      )}
    </View>
  );
};

const getColorFromName = (name) => {
  const colors = ['#6C63FF', '#FF6B6B', '#00D4AA', '#FDCB6E', '#A29BFE', '#FD79A8', '#00B894', '#E17055'];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  image: {
    resizeMode: 'cover',
  },
  placeholder: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  initials: {
    color: COLORS.white,
    fontWeight: '600',
  },
  onlineBadge: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: COLORS.white,
  },
});

export default Avatar;

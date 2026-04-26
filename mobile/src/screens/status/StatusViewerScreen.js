import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import { COLORS, SIZES } from '../../utils/constants';
import { viewStatus } from '../../api/status';
import Avatar from '../../components/Avatar';

const { width } = Dimensions.get('window');

const StatusViewerScreen = ({ route, navigation }) => {
  const { statuses = [], user } = route.params;
  const [currentIndex, setCurrentIndex] = useState(0);
  const [progress, setProgress] = useState(0);

  const currentStatus = statuses[currentIndex];

  useEffect(() => {
    if (currentStatus) {
      viewStatus(currentStatus.id).catch(() => {});
    }

    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 1) {
          if (currentIndex < statuses.length - 1) {
            setCurrentIndex(currentIndex + 1);
            return 0;
          } else {
            navigation.goBack();
            return 1;
          }
        }
        return prev + 0.02;
      });
    }, 100);

    return () => clearInterval(interval);
  }, [currentIndex]);

  const handlePress = (e) => {
    const touchX = e.nativeEvent.locationX;
    if (touchX < width / 3) {
      if (currentIndex > 0) {
        setCurrentIndex(currentIndex - 1);
        setProgress(0);
      }
    } else {
      if (currentIndex < statuses.length - 1) {
        setCurrentIndex(currentIndex + 1);
        setProgress(0);
      } else {
        navigation.goBack();
      }
    }
  };

  if (!currentStatus) {
    navigation.goBack();
    return null;
  }

  const formatTime = (date) => {
    const d = new Date(date);
    const diff = Date.now() - d.getTime();
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    return `${Math.floor(diff / 3600000)}h ago`;
  };

  return (
    <TouchableOpacity
      activeOpacity={1}
      style={[styles.container, { backgroundColor: currentStatus.backgroundColor || COLORS.primary }]}
      onPress={handlePress}
    >
      {/* Progress bars */}
      <View style={styles.progressContainer}>
        {statuses.map((_, index) => (
          <View key={index} style={styles.progressTrack}>
            <View style={[
              styles.progressFill,
              {
                width: index < currentIndex ? '100%' :
                  index === currentIndex ? `${progress * 100}%` : '0%',
              },
            ]} />
          </View>
        ))}
      </View>

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backText}>{'<'}</Text>
        </TouchableOpacity>
        <Avatar name={user?.name} uri={user?.avatar} size={36} />
        <View style={styles.userInfo}>
          <Text style={styles.userName}>{user?.name}</Text>
          <Text style={styles.statusTime}>{formatTime(currentStatus.createdAt)}</Text>
        </View>
      </View>

      {/* Status content */}
      {currentStatus.type === 'text' && (
        <View style={styles.textContent}>
          <Text style={styles.statusText}>{currentStatus.content}</Text>
        </View>
      )}

      {currentStatus.caption && (
        <View style={styles.captionContainer}>
          <Text style={styles.caption}>{currentStatus.caption}</Text>
        </View>
      )}

      {/* View count */}
      <View style={styles.footer}>
        <Text style={styles.viewCount}>{currentStatus.viewCount || 0} views</Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  progressContainer: { flexDirection: 'row', paddingHorizontal: 8, paddingTop: 50, gap: 4 },
  progressTrack: { flex: 1, height: 2, backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 1, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: COLORS.white },
  header: { flexDirection: 'row', alignItems: 'center', padding: SIZES.paddingMd },
  backBtn: { marginRight: 12 },
  backText: { color: COLORS.white, fontSize: 24, fontWeight: 'bold' },
  userInfo: { marginLeft: 10 },
  userName: { color: COLORS.white, fontSize: SIZES.lg, fontWeight: '600' },
  statusTime: { color: 'rgba(255,255,255,0.7)', fontSize: SIZES.sm },
  textContent: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: SIZES.paddingLg },
  statusText: { color: COLORS.white, fontSize: SIZES.xxl, textAlign: 'center', fontWeight: '500' },
  captionContainer: { padding: SIZES.paddingMd, backgroundColor: 'rgba(0,0,0,0.3)' },
  caption: { color: COLORS.white, fontSize: SIZES.md, textAlign: 'center' },
  footer: { padding: SIZES.paddingMd, alignItems: 'center' },
  viewCount: { color: 'rgba(255,255,255,0.8)', fontSize: SIZES.sm },
});

export default StatusViewerScreen;

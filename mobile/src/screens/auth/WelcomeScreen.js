import React from 'react';
import { View, Text, StyleSheet, StatusBar } from 'react-native';
import Button from '../../components/Button';
import { COLORS, SIZES, APP_NAME } from '../../utils/constants';

const WelcomeScreen = ({ navigation }) => {
  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      <View style={styles.header}>
        <View style={styles.logoContainer}>
          <View style={styles.logo}>
            <Text style={styles.logoText}>P</Text>
          </View>
        </View>
        <Text style={styles.appName}>{APP_NAME}</Text>
        <Text style={styles.tagline}>Chat. Pay. Connect.</Text>
      </View>

      <View style={styles.features}>
        <FeatureItem
          icon="💬"
          title="Instant Messaging"
          description="Send messages, photos, and files instantly"
        />
        <FeatureItem
          icon="💳"
          title="Built-in Banking"
          description="Send and receive money right in your chats"
        />
        <FeatureItem
          icon="🔒"
          title="Secure & Private"
          description="Your conversations and transactions are protected"
        />
      </View>

      <View style={styles.footer}>
        <Button
          title="Get Started"
          onPress={() => navigation.navigate('Login')}
          size="large"
          style={styles.button}
        />
        <Text style={styles.terms}>
          By continuing, you agree to our Terms of Service and Privacy Policy
        </Text>
      </View>
    </View>
  );
};

const FeatureItem = ({ icon, title, description }) => (
  <View style={styles.featureItem}>
    <Text style={styles.featureIcon}>{icon}</Text>
    <View style={styles.featureText}>
      <Text style={styles.featureTitle}>{title}</Text>
      <Text style={styles.featureDescription}>{description}</Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingHorizontal: SIZES.paddingLarge,
  },
  header: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 60,
  },
  logoContainer: {
    marginBottom: 20,
  },
  logo: {
    width: 90,
    height: 90,
    borderRadius: 25,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 10,
  },
  logoText: {
    fontSize: 42,
    fontWeight: '800',
    color: COLORS.white,
  },
  appName: {
    fontSize: SIZES.title,
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: 3,
  },
  tagline: {
    fontSize: SIZES.base,
    color: COLORS.textSecondary,
    marginTop: 8,
  },
  features: {
    flex: 1,
    justifyContent: 'center',
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  featureIcon: {
    fontSize: 32,
    marginRight: 16,
  },
  featureText: {
    flex: 1,
  },
  featureTitle: {
    fontSize: SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
  },
  featureDescription: {
    fontSize: SIZES.md,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  footer: {
    paddingBottom: 40,
  },
  button: {
    width: '100%',
  },
  terms: {
    fontSize: SIZES.xs,
    color: COLORS.textLight,
    textAlign: 'center',
    marginTop: 16,
    lineHeight: 16,
  },
});

export default WelcomeScreen;

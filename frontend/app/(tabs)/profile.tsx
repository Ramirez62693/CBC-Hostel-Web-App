import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { useGame } from '../../src/context/GameContext';

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const { progress, myRank } = useGame();

  const handleLogout = () => {
    Alert.alert(
      'Cerrar Sesión',
      '¿Estás seguro de que quieres salir?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Salir', style: 'destructive', onPress: logout },
      ]
    );
  };

  const stats = [
    {
      icon: 'logo-bitcoin' as keyof typeof Ionicons.glyphMap,
      label: 'Monedas Totales',
      value: progress?.coins?.toLocaleString() || '0',
      color: '#FFD700',
    },
    {
      icon: 'finger-print' as keyof typeof Ionicons.glyphMap,
      label: 'Taps Totales',
      value: progress?.total_taps?.toLocaleString() || '0',
      color: '#3498db',
    },
    {
      icon: 'trending-up' as keyof typeof Ionicons.glyphMap,
      label: 'Nivel Actual',
      value: progress?.level?.toString() || '1',
      color: '#00FF88',
    },
    {
      icon: 'trophy' as keyof typeof Ionicons.glyphMap,
      label: 'Ranking Global',
      value: `#${myRank || '-'}`,
      color: '#FF6B6B',
    },
  ];

  const upgrades = [
    {
      label: 'Monedas por Tap',
      value: progress?.coins_per_tap || 1,
      icon: 'hand-left' as keyof typeof Ionicons.glyphMap,
    },
    {
      label: 'Multiplicador',
      value: `x${progress?.tap_multiplier?.toFixed(1) || '1.0'}`,
      icon: 'speedometer' as keyof typeof Ionicons.glyphMap,
    },
  ];

  const permanentUpgradeCount = Object.values(progress?.permanent_upgrades || {}).reduce(
    (sum, count) => sum + count,
    0
  );

  return (
    <LinearGradient
      colors={['#0a0a0a', '#1a1a2e', '#16213e']}
      style={styles.container}
    >
      <SafeAreaView style={styles.safeArea}>
        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          {/* Profile Header */}
          <View style={styles.profileHeader}>
            <View style={styles.avatarContainer}>
              {user?.picture ? (
                <Image source={{ uri: user.picture }} style={styles.avatar} />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Ionicons name="person" size={48} color="#FFD700" />
                </View>
              )}
              <View style={styles.levelBadge}>
                <Text style={styles.levelBadgeText}>{progress?.level || 1}</Text>
              </View>
            </View>
            <Text style={styles.userName}>{user?.name || 'Jugador'}</Text>
            <Text style={styles.userEmail}>{user?.email || ''}</Text>
          </View>

          {/* Stats Grid */}
          <View style={styles.statsGrid}>
            {stats.map((stat, index) => (
              <View key={index} style={styles.statCard}>
                <View style={[styles.statIconContainer, { backgroundColor: `${stat.color}20` }]}>
                  <Ionicons name={stat.icon} size={24} color={stat.color} />
                </View>
                <Text style={[styles.statValue, { color: stat.color }]}>{stat.value}</Text>
                <Text style={styles.statLabel}>{stat.label}</Text>
              </View>
            ))}
          </View>

          {/* Current Power Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Tu Poder Actual</Text>
            <View style={styles.powerCards}>
              {upgrades.map((upgrade, index) => (
                <View key={index} style={styles.powerCard}>
                  <Ionicons name={upgrade.icon} size={28} color="#00FF88" />
                  <Text style={styles.powerValue}>{upgrade.value}</Text>
                  <Text style={styles.powerLabel}>{upgrade.label}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* Upgrades Summary */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Mejoras Compradas</Text>
            <View style={styles.upgradesSummary}>
              <View style={styles.upgradeSummaryItem}>
                <Ionicons name="flash" size={24} color="#9B59B6" />
                <View style={styles.upgradeSummaryInfo}>
                  <Text style={styles.upgradeSummaryLabel}>Mejoras Permanentes</Text>
                  <Text style={styles.upgradeSummaryValue}>{permanentUpgradeCount} adquiridas</Text>
                </View>
              </View>
              <View style={styles.upgradeSummaryItem}>
                <Ionicons name="time" size={24} color="#3498db" />
                <View style={styles.upgradeSummaryInfo}>
                  <Text style={styles.upgradeSummaryLabel}>Boosts Activos</Text>
                  <Text style={styles.upgradeSummaryValue}>
                    {progress?.active_boosts?.length || 0} en uso
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* Game Info */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Información del Juego</Text>
            <View style={styles.infoCard}>
              <View style={styles.infoRow}>
                <Ionicons name="game-controller" size={20} color="#888" />
                <Text style={styles.infoLabel}>CoinTijuana</Text>
                <Text style={styles.infoValue}>v1.0.0</Text>
              </View>
              <View style={styles.infoDivider} />
              <View style={styles.infoRow}>
                <Ionicons name="videocam" size={20} color="#888" />
                <Text style={styles.infoLabel}>Anuncios</Text>
                <Text style={styles.infoValue}>Test Mode</Text>
              </View>
            </View>
          </View>

          {/* Logout Button */}
          <TouchableOpacity
            style={styles.logoutButton}
            onPress={handleLogout}
            activeOpacity={0.7}
          >
            <Ionicons name="log-out" size={24} color="#FF6B6B" />
            <Text style={styles.logoutText}>Cerrar Sesión</Text>
          </TouchableOpacity>

          <View style={styles.bottomPadding} />
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  profileHeader: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 16,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 16,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: '#FFD700',
  },
  avatarPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255, 215, 0, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#FFD700',
  },
  levelBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#00FF88',
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#0a0a0a',
  },
  levelBadgeText: {
    color: '#0a0a0a',
    fontSize: 14,
    fontWeight: 'bold',
  },
  userName: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
  },
  userEmail: {
    color: '#888',
    fontSize: 14,
    marginTop: 4,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 12,
    marginBottom: 16,
  },
  statCard: {
    width: '50%',
    padding: 8,
  },
  statIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  statValue: {
    fontSize: 22,
    fontWeight: 'bold',
  },
  statLabel: {
    color: '#888',
    fontSize: 12,
    marginTop: 2,
  },
  section: {
    paddingHorizontal: 16,
    marginBottom: 24,
  },
  sectionTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
  },
  powerCards: {
    flexDirection: 'row',
    gap: 12,
  },
  powerCard: {
    flex: 1,
    backgroundColor: 'rgba(0, 255, 136, 0.1)',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0, 255, 136, 0.2)',
  },
  powerValue: {
    color: '#00FF88',
    fontSize: 28,
    fontWeight: 'bold',
    marginTop: 8,
  },
  powerLabel: {
    color: '#888',
    fontSize: 12,
    marginTop: 4,
  },
  upgradesSummary: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 16,
    padding: 16,
  },
  upgradeSummaryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  upgradeSummaryInfo: {
    marginLeft: 12,
  },
  upgradeSummaryLabel: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  upgradeSummaryValue: {
    color: '#888',
    fontSize: 12,
    marginTop: 2,
  },
  infoCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 16,
    padding: 16,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoLabel: {
    color: '#fff',
    fontSize: 14,
    flex: 1,
    marginLeft: 12,
  },
  infoValue: {
    color: '#888',
    fontSize: 14,
  },
  infoDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginVertical: 12,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 107, 107, 0.1)',
    marginHorizontal: 16,
    paddingVertical: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 107, 107, 0.3)',
  },
  logoutText: {
    color: '#FF6B6B',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  bottomPadding: {
    height: 40,
  },
});

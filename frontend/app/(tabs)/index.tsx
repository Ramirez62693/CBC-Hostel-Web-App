import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Animated,
  Dimensions,
  Modal,
  ScrollView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useGame } from '../../src/context/GameContext';

const { width, height } = Dimensions.get('window');

interface FloatingCoin {
  id: number;
  x: number;
  y: number;
  value: number;
  animation: Animated.Value;
}

export default function GameScreen() {
  const { progress, expForNextLevel, tap, claimAdReward } = useGame();
  const [floatingCoins, setFloatingCoins] = useState<FloatingCoin[]>([]);
  const [combo, setCombo] = useState(0);
  const [showAdModal, setShowAdModal] = useState(false);
  const [adLoading, setAdLoading] = useState(false);
  const coinIdRef = useRef(0);
  const comboTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const scaleAnimation = useRef(new Animated.Value(1)).current;
  const lastTapTime = useRef(0);

  const handleTap = async (event: any) => {
    const now = Date.now();
    const timeSinceLastTap = now - lastTapTime.current;
    lastTapTime.current = now;

    // Haptic feedback
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    // Animate coin
    Animated.sequence([
      Animated.timing(scaleAnimation, {
        toValue: 0.9,
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnimation, {
        toValue: 1,
        friction: 3,
        useNativeDriver: true,
      }),
    ]).start();

    // Update combo
    if (timeSinceLastTap < 500) {
      setCombo(prev => prev + 1);
    } else {
      setCombo(1);
    }

    // Reset combo timeout
    if (comboTimeoutRef.current) {
      clearTimeout(comboTimeoutRef.current);
    }
    comboTimeoutRef.current = setTimeout(() => {
      setCombo(0);
    }, 1000);

    // Tap API call
    const result = await tap(1);

    if (result) {
      // Create floating coin animation
      const coinId = coinIdRef.current++;
      const { locationX, locationY } = event.nativeEvent;
      const animation = new Animated.Value(0);

      const newCoin: FloatingCoin = {
        id: coinId,
        x: locationX || width / 2,
        y: locationY || height / 2,
        value: result.coins_earned,
        animation,
      };

      setFloatingCoins(prev => [...prev, newCoin]);

      Animated.timing(animation, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }).start(() => {
        setFloatingCoins(prev => prev.filter(c => c.id !== coinId));
      });
    }
  };

  const handleWatchAd = async (type: 'coins' | 'boost') => {
    setAdLoading(true);
    // Simulate ad watching (3 seconds for test ads)
    setTimeout(async () => {
      const reward = await claimAdReward(type);
      setAdLoading(false);
      setShowAdModal(false);
      if (reward) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    }, 3000);
  };

  const expPercentage = progress
    ? (progress.experience / expForNextLevel) * 100
    : 0;

  const activeBoostsCount = progress?.active_boosts?.length || 0;

  return (
    <LinearGradient
      colors={['#0a0a0a', '#1a1a2e', '#16213e']}
      style={styles.container}
    >
      <SafeAreaView style={styles.safeArea}>
        {/* Header Stats */}
        <View style={styles.header}>
          <View style={styles.coinsContainer}>
            <Ionicons name="logo-bitcoin" size={28} color="#FFD700" />
            <Text style={styles.coinsText}>
              {progress?.coins?.toLocaleString() || 0}
            </Text>
          </View>
          <View style={styles.levelContainer}>
            <Text style={styles.levelText}>Nivel {progress?.level || 1}</Text>
            <View style={styles.expBar}>
              <View style={[styles.expFill, { width: `${expPercentage}%` }]} />
            </View>
            <Text style={styles.expText}>
              {progress?.experience || 0} / {expForNextLevel} XP
            </Text>
          </View>
        </View>

        {/* Active Boosts Indicator */}
        {activeBoostsCount > 0 && (
          <View style={styles.boostIndicator}>
            <Ionicons name="flash" size={20} color="#00FF88" />
            <Text style={styles.boostIndicatorText}>
              {activeBoostsCount} boost(s) activo(s)
            </Text>
          </View>
        )}

        {/* Combo Counter */}
        {combo > 1 && (
          <View style={styles.comboContainer}>
            <Text style={styles.comboText}>COMBO x{combo}</Text>
          </View>
        )}

        {/* Main Tap Area */}
        <View style={styles.tapArea}>
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={handleTap}
            style={styles.coinButton}
          >
            <Animated.View
              style={[
                styles.coinWrapper,
                { transform: [{ scale: scaleAnimation }] },
              ]}
            >
              <LinearGradient
                colors={['#FFD700', '#FFA500', '#FF8C00']}
                style={styles.coin}
              >
                <View style={styles.coinInner}>
                  <Text style={styles.coinSymbol}>$</Text>
                </View>
              </LinearGradient>
            </Animated.View>
          </TouchableOpacity>

          {/* Floating Coins */}
          {floatingCoins.map(coin => (
            <Animated.View
              key={coin.id}
              style={[
                styles.floatingCoin,
                {
                  left: coin.x - 30,
                  top: coin.y - 60,
                  opacity: coin.animation.interpolate({
                    inputRange: [0, 0.5, 1],
                    outputRange: [1, 1, 0],
                  }),
                  transform: [
                    {
                      translateY: coin.animation.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, -80],
                      }),
                    },
                    {
                      scale: coin.animation.interpolate({
                        inputRange: [0, 0.2, 1],
                        outputRange: [0.5, 1.2, 1],
                      }),
                    },
                  ],
                },
              ]}
            >
              <Text style={styles.floatingCoinText}>+{coin.value}</Text>
            </Animated.View>
          ))}
        </View>

        {/* Stats Bar */}
        <View style={styles.statsBar}>
          <View style={styles.statItem}>
            <Ionicons name="finger-print" size={20} color="#888" />
            <Text style={styles.statValue}>{progress?.total_taps?.toLocaleString() || 0}</Text>
            <Text style={styles.statLabel}>Taps</Text>
          </View>
          <View style={styles.statItem}>
            <Ionicons name="trending-up" size={20} color="#888" />
            <Text style={styles.statValue}>{progress?.coins_per_tap || 1}</Text>
            <Text style={styles.statLabel}>Por tap</Text>
          </View>
          <View style={styles.statItem}>
            <Ionicons name="speedometer" size={20} color="#888" />
            <Text style={styles.statValue}>x{progress?.tap_multiplier?.toFixed(1) || '1.0'}</Text>
            <Text style={styles.statLabel}>Multi</Text>
          </View>
        </View>

        {/* Ad Button */}
        <TouchableOpacity
          style={styles.adButton}
          onPress={() => setShowAdModal(true)}
          activeOpacity={0.8}
        >
          <Ionicons name="videocam" size={24} color="#fff" />
          <Text style={styles.adButtonText}>Ver Anuncio = Recompensa</Text>
        </TouchableOpacity>

        {/* Ad Modal */}
        <Modal
          visible={showAdModal}
          transparent
          animationType="fade"
          onRequestClose={() => !adLoading && setShowAdModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              {adLoading ? (
                <View style={styles.adLoadingContainer}>
                  <Ionicons name="videocam" size={60} color="#FFD700" />
                  <Text style={styles.adLoadingText}>Reproduciendo anuncio...</Text>
                  <Text style={styles.adLoadingSubtext}>Tu recompensa llegará pronto</Text>
                </View>
              ) : (
                <>
                  <Text style={styles.modalTitle}>Elige tu Recompensa</Text>
                  <TouchableOpacity
                    style={styles.rewardOption}
                    onPress={() => handleWatchAd('coins')}
                  >
                    <LinearGradient
                      colors={['#FFD700', '#FFA500']}
                      style={styles.rewardGradient}
                    >
                      <Ionicons name="logo-bitcoin" size={40} color="#0a0a0a" />
                      <View style={styles.rewardInfo}>
                        <Text style={styles.rewardTitle}>Monedas Extra</Text>
                        <Text style={styles.rewardDesc}>50-150 monedas gratis</Text>
                      </View>
                    </LinearGradient>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.rewardOption}
                    onPress={() => handleWatchAd('boost')}
                  >
                    <LinearGradient
                      colors={['#00FF88', '#00CC6A']}
                      style={styles.rewardGradient}
                    >
                      <Ionicons name="flash" size={40} color="#0a0a0a" />
                      <View style={styles.rewardInfo}>
                        <Text style={styles.rewardTitle}>Boost Gratis</Text>
                        <Text style={styles.rewardDesc}>2x monedas por 60s</Text>
                      </View>
                    </LinearGradient>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.cancelButton}
                    onPress={() => setShowAdModal(false)}
                  >
                    <Text style={styles.cancelText}>Cancelar</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          </View>
        </Modal>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  coinsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 215, 0, 0.15)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.3)',
  },
  coinsText: {
    color: '#FFD700',
    fontSize: 20,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  levelContainer: {
    alignItems: 'flex-end',
  },
  levelText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  expBar: {
    width: 100,
    height: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 3,
    marginTop: 4,
    overflow: 'hidden',
  },
  expFill: {
    height: '100%',
    backgroundColor: '#00FF88',
    borderRadius: 3,
  },
  expText: {
    color: '#888',
    fontSize: 10,
    marginTop: 2,
  },
  boostIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 255, 136, 0.15)',
    paddingVertical: 8,
    marginHorizontal: 16,
    borderRadius: 8,
    marginBottom: 8,
  },
  boostIndicatorText: {
    color: '#00FF88',
    marginLeft: 8,
    fontWeight: '600',
  },
  comboContainer: {
    alignItems: 'center',
    marginBottom: 8,
  },
  comboText: {
    color: '#FF6B6B',
    fontSize: 24,
    fontWeight: 'bold',
    textShadowColor: 'rgba(255, 107, 107, 0.5)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 10,
  },
  tapArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coinButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  coinWrapper: {
    width: 180,
    height: 180,
  },
  coin: {
    width: '100%',
    height: '100%',
    borderRadius: 90,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 10,
    shadowColor: '#FFD700',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
  },
  coinInner: {
    width: '85%',
    height: '85%',
    borderRadius: 80,
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  coinSymbol: {
    fontSize: 72,
    fontWeight: 'bold',
    color: '#fff',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 4,
  },
  floatingCoin: {
    position: 'absolute',
    alignItems: 'center',
  },
  floatingCoinText: {
    color: '#FFD700',
    fontSize: 24,
    fontWeight: 'bold',
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 4,
  },
  statsBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 16,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    marginHorizontal: 16,
    borderRadius: 16,
    marginBottom: 16,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 4,
  },
  statLabel: {
    color: '#888',
    fontSize: 12,
  },
  adButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#9B59B6',
    paddingVertical: 14,
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 12,
    gap: 8,
  },
  adButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '85%',
    backgroundColor: '#1a1a2e',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
  },
  modalTitle: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 24,
  },
  rewardOption: {
    width: '100%',
    marginBottom: 16,
    borderRadius: 16,
    overflow: 'hidden',
  },
  rewardGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  rewardInfo: {
    marginLeft: 16,
  },
  rewardTitle: {
    color: '#0a0a0a',
    fontSize: 18,
    fontWeight: 'bold',
  },
  rewardDesc: {
    color: 'rgba(0, 0, 0, 0.7)',
    fontSize: 14,
  },
  cancelButton: {
    paddingVertical: 12,
  },
  cancelText: {
    color: '#888',
    fontSize: 16,
  },
  adLoadingContainer: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  adLoadingText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '600',
    marginTop: 16,
  },
  adLoadingSubtext: {
    color: '#888',
    fontSize: 14,
    marginTop: 8,
  },
});

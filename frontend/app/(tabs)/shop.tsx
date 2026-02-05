import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, FontAwesome5 } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useGame } from '../../src/context/GameContext';

const ICON_MAP: Record<string, keyof typeof FontAwesome5.glyphMap> = {
  'flash': 'bolt',
  'flame': 'fire',
  'rocket': 'rocket',
  'hand-point-up': 'hand-point-up',
  'hand-fist': 'fist-raised',
  'magnet': 'magnet',
  'clover': 'clover',
};

export default function ShopScreen() {
  const { progress, boosts, purchaseBoost } = useGame();
  const [purchasing, setPurchasing] = useState<string | null>(null);

  const temporaryBoosts = boosts.filter(b => b.boost_type === 'temporary');
  const permanentBoosts = boosts.filter(b => b.boost_type === 'permanent');

  const handlePurchase = async (boost: any) => {
    if (!progress || progress.coins < boost.cost) {
      Alert.alert('Monedas insuficientes', 'Necesitas más monedas para esta mejora');
      return;
    }

    setPurchasing(boost.boost_id);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const success = await purchaseBoost(boost.boost_id);
    
    if (success) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('¡Comprado!', boost.boost_type === 'temporary' 
        ? `${boost.name} activado por ${boost.duration}s` 
        : `${boost.name} aplicado permanentemente`);
    } else {
      Alert.alert('Error', 'No se pudo completar la compra');
    }

    setPurchasing(null);
  };

  const getIconName = (icon: string): keyof typeof FontAwesome5.glyphMap => {
    return ICON_MAP[icon] || 'star';
  };

  const renderBoostCard = (boost: any, index: number) => {
    const canAfford = progress && progress.coins >= boost.cost;
    const isPurchasing = purchasing === boost.boost_id;
    const ownedCount = progress?.permanent_upgrades?.[boost.boost_id] || 0;

    return (
      <TouchableOpacity
        key={boost.boost_id}
        style={[styles.boostCard, !canAfford && styles.boostCardDisabled]}
        onPress={() => handlePurchase(boost)}
        disabled={isPurchasing || !canAfford}
        activeOpacity={0.7}
      >
        <View style={[
          styles.boostIcon,
          { backgroundColor: boost.boost_type === 'temporary' ? 'rgba(155, 89, 182, 0.2)' : 'rgba(0, 255, 136, 0.2)' }
        ]}>
          <FontAwesome5
            name={getIconName(boost.icon)}
            size={28}
            color={boost.boost_type === 'temporary' ? '#9B59B6' : '#00FF88'}
          />
        </View>
        <View style={styles.boostInfo}>
          <View style={styles.boostHeader}>
            <Text style={styles.boostName}>{boost.name}</Text>
            {ownedCount > 0 && (
              <View style={styles.ownedBadge}>
                <Text style={styles.ownedText}>x{ownedCount}</Text>
              </View>
            )}
          </View>
          <Text style={styles.boostDescription}>{boost.description}</Text>
          {boost.duration && (
            <View style={styles.durationBadge}>
              <Ionicons name="time" size={12} color="#888" />
              <Text style={styles.durationText}>{boost.duration}s</Text>
            </View>
          )}
        </View>
        <View style={styles.boostPrice}>
          <Ionicons name="logo-bitcoin" size={18} color={canAfford ? '#FFD700' : '#666'} />
          <Text style={[styles.priceText, !canAfford && styles.priceTextDisabled]}>
            {boost.cost}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <LinearGradient
      colors={['#0a0a0a', '#1a1a2e', '#16213e']}
      style={styles.container}
    >
      <SafeAreaView style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Tienda</Text>
          <View style={styles.balanceContainer}>
            <Ionicons name="logo-bitcoin" size={22} color="#FFD700" />
            <Text style={styles.balanceText}>
              {progress?.coins?.toLocaleString() || 0}
            </Text>
          </View>
        </View>

        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          {/* Temporary Boosts Section */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Ionicons name="flash" size={20} color="#9B59B6" />
              <Text style={styles.sectionTitle}>Boosts Temporales</Text>
            </View>
            <Text style={styles.sectionSubtitle}>
              Efectos potentes por tiempo limitado
            </Text>
            {temporaryBoosts.map((boost, index) => renderBoostCard(boost, index))}
          </View>

          {/* Permanent Upgrades Section */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Ionicons name="trending-up" size={20} color="#00FF88" />
              <Text style={styles.sectionTitle}>Mejoras Permanentes</Text>
            </View>
            <Text style={styles.sectionSubtitle}>
              Incrementa tu poder para siempre
            </Text>
            {permanentBoosts.map((boost, index) => renderBoostCard(boost, index))}
          </View>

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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
  },
  balanceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 215, 0, 0.15)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.3)',
  },
  balanceText: {
    color: '#FFD700',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 6,
  },
  scrollView: {
    flex: 1,
  },
  section: {
    padding: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
    marginLeft: 8,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#888',
    marginBottom: 16,
  },
  boostCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  boostCardDisabled: {
    opacity: 0.5,
  },
  boostIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boostInfo: {
    flex: 1,
    marginLeft: 12,
  },
  boostHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  boostName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
  ownedBadge: {
    backgroundColor: 'rgba(0, 255, 136, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    marginLeft: 8,
  },
  ownedText: {
    color: '#00FF88',
    fontSize: 12,
    fontWeight: '600',
  },
  boostDescription: {
    fontSize: 13,
    color: '#888',
    marginTop: 4,
  },
  durationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  durationText: {
    color: '#888',
    fontSize: 12,
    marginLeft: 4,
  },
  boostPrice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 215, 0, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  priceText: {
    color: '#FFD700',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 4,
  },
  priceTextDisabled: {
    color: '#666',
  },
  bottomPadding: {
    height: 40,
  },
});

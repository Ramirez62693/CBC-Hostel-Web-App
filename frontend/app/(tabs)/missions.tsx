import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useGame } from '../../src/context/GameContext';

const MISSION_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  taps: 'finger-print',
  coins: 'logo-bitcoin',
  level: 'trending-up',
  boost: 'flash',
  combo: 'flame',
};

const MISSION_COLORS: Record<string, string> = {
  taps: '#3498db',
  coins: '#FFD700',
  level: '#00FF88',
  boost: '#9B59B6',
  combo: '#FF6B6B',
};

export default function MissionsScreen() {
  const { missions, refreshMissions, claimMissionReward, isLoading } = useGame();
  const [refreshing, setRefreshing] = React.useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshMissions();
    setRefreshing(false);
  };

  const handleClaim = async (missionId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const success = await claimMissionReward(missionId);
    if (success) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('¡Recompensa reclamada!', 'Las monedas han sido agregadas a tu cuenta');
    }
  };

  const completedMissions = missions.filter(m => m.completed && !m.claimed).length;
  const totalReward = missions
    .filter(m => m.completed && !m.claimed)
    .reduce((sum, m) => sum + m.reward, 0);

  return (
    <LinearGradient
      colors={['#0a0a0a', '#1a1a2e', '#16213e']}
      style={styles.container}
    >
      <SafeAreaView style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Misiones Diarias</Text>
          <View style={styles.timerContainer}>
            <Ionicons name="time" size={16} color="#888" />
            <Text style={styles.timerText}>Se reinicia a medianoche</Text>
          </View>
        </View>

        {/* Summary Card */}
        {completedMissions > 0 && (
          <View style={styles.summaryCard}>
            <LinearGradient
              colors={['rgba(0, 255, 136, 0.2)', 'rgba(0, 255, 136, 0.05)']}
              style={styles.summaryGradient}
            >
              <View style={styles.summaryContent}>
                <View>
                  <Text style={styles.summaryTitle}>
                    {completedMissions} misión(es) completada(s)
                  </Text>
                  <Text style={styles.summarySubtitle}>
                    {totalReward} monedas por reclamar
                  </Text>
                </View>
                <Ionicons name="gift" size={32} color="#00FF88" />
              </View>
            </LinearGradient>
          </View>
        )}

        <ScrollView
          style={styles.scrollView}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#FFD700"
            />
          }
        >
          {missions.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="list" size={64} color="#444" />
              <Text style={styles.emptyText}>Cargando misiones...</Text>
            </View>
          ) : (
            missions.map((mission, index) => {
              const icon = MISSION_ICONS[mission.mission_type] || 'checkmark-circle';
              const color = MISSION_COLORS[mission.mission_type] || '#3498db';
              const progressPercent = Math.min((mission.progress / mission.target) * 100, 100);

              return (
                <View key={mission.mission_id} style={styles.missionCard}>
                  <View style={[styles.missionIcon, { backgroundColor: `${color}20` }]}>
                    <Ionicons name={icon} size={28} color={color} />
                  </View>
                  
                  <View style={styles.missionContent}>
                    <Text style={styles.missionDescription}>
                      {mission.description}
                    </Text>
                    
                    <View style={styles.progressContainer}>
                      <View style={styles.progressBar}>
                        <View
                          style={[
                            styles.progressFill,
                            {
                              width: `${progressPercent}%`,
                              backgroundColor: mission.completed ? '#00FF88' : color,
                            },
                          ]}
                        />
                      </View>
                      <Text style={styles.progressText}>
                        {mission.progress}/{mission.target}
                      </Text>
                    </View>
                    
                    <View style={styles.rewardRow}>
                      <Ionicons name="logo-bitcoin" size={16} color="#FFD700" />
                      <Text style={styles.rewardText}>{mission.reward}</Text>
                    </View>
                  </View>

                  {mission.completed && !mission.claimed ? (
                    <TouchableOpacity
                      style={styles.claimButton}
                      onPress={() => handleClaim(mission.mission_id)}
                      activeOpacity={0.7}
                    >
                      <LinearGradient
                        colors={['#00FF88', '#00CC6A']}
                        style={styles.claimGradient}
                      >
                        <Text style={styles.claimText}>Reclamar</Text>
                      </LinearGradient>
                    </TouchableOpacity>
                  ) : mission.claimed ? (
                    <View style={styles.claimedBadge}>
                      <Ionicons name="checkmark-circle" size={24} color="#00FF88" />
                    </View>
                  ) : (
                    <View style={styles.pendingBadge}>
                      <Text style={styles.pendingText}>{Math.round(progressPercent)}%</Text>
                    </View>
                  )}
                </View>
              );
            })
          )}
          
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
    padding: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
  },
  timerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  timerText: {
    color: '#888',
    fontSize: 14,
    marginLeft: 6,
  },
  summaryCard: {
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 16,
    overflow: 'hidden',
  },
  summaryGradient: {
    padding: 16,
  },
  summaryContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  summaryTitle: {
    color: '#00FF88',
    fontSize: 16,
    fontWeight: '700',
  },
  summarySubtitle: {
    color: '#888',
    fontSize: 14,
    marginTop: 4,
  },
  scrollView: {
    flex: 1,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    color: '#888',
    fontSize: 16,
    marginTop: 16,
  },
  missionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  missionIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  missionContent: {
    flex: 1,
    marginLeft: 12,
  },
  missionDescription: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  progressBar: {
    flex: 1,
    height: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  progressText: {
    color: '#888',
    fontSize: 12,
    marginLeft: 8,
    minWidth: 50,
    textAlign: 'right',
  },
  rewardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  rewardText: {
    color: '#FFD700',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 4,
  },
  claimButton: {
    marginLeft: 12,
    borderRadius: 12,
    overflow: 'hidden',
  },
  claimGradient: {
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  claimText: {
    color: '#0a0a0a',
    fontSize: 14,
    fontWeight: '700',
  },
  claimedBadge: {
    marginLeft: 12,
  },
  pendingBadge: {
    marginLeft: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  pendingText: {
    color: '#888',
    fontSize: 12,
    fontWeight: '600',
  },
  bottomPadding: {
    height: 40,
  },
});

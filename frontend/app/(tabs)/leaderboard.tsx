import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  RefreshControl,
  Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useGame } from '../../src/context/GameContext';
import { useAuth } from '../../src/context/AuthContext';

export default function LeaderboardScreen() {
  const { leaderboard, myRank, refreshLeaderboard, progress } = useGame();
  const { user } = useAuth();
  const [refreshing, setRefreshing] = React.useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshLeaderboard();
    setRefreshing(false);
  };

  const getRankColor = (rank: number) => {
    if (rank === 1) return '#FFD700';
    if (rank === 2) return '#C0C0C0';
    if (rank === 3) return '#CD7F32';
    return '#888';
  };

  const getRankIcon = (rank: number): keyof typeof Ionicons.glyphMap => {
    if (rank === 1) return 'trophy';
    if (rank === 2) return 'medal';
    if (rank === 3) return 'ribbon';
    return 'person';
  };

  return (
    <LinearGradient
      colors={['#0a0a0a', '#1a1a2e', '#16213e']}
      style={styles.container}
    >
      <SafeAreaView style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Ranking Global</Text>
          <Text style={styles.subtitle}>Los mejores jugadores de CoinTijuana</Text>
        </View>

        {/* My Rank Card */}
        <View style={styles.myRankCard}>
          <LinearGradient
            colors={['rgba(255, 215, 0, 0.15)', 'rgba(255, 215, 0, 0.05)']}
            style={styles.myRankGradient}
          >
            <View style={styles.myRankContent}>
              <View style={styles.myRankLeft}>
                <Text style={styles.myRankLabel}>Tu Posición</Text>
                <View style={styles.myRankRow}>
                  <Text style={styles.myRankNumber}>#{myRank || '-'}</Text>
                  <View style={styles.myRankStats}>
                    <View style={styles.statBadge}>
                      <Ionicons name="logo-bitcoin" size={14} color="#FFD700" />
                      <Text style={styles.statBadgeText}>
                        {progress?.coins?.toLocaleString() || 0}
                      </Text>
                    </View>
                    <View style={styles.statBadge}>
                      <Ionicons name="trending-up" size={14} color="#00FF88" />
                      <Text style={styles.statBadgeText}>Lv.{progress?.level || 1}</Text>
                    </View>
                  </View>
                </View>
              </View>
              {user?.picture ? (
                <Image source={{ uri: user.picture }} style={styles.myAvatar} />
              ) : (
                <View style={styles.myAvatarPlaceholder}>
                  <Ionicons name="person" size={24} color="#FFD700" />
                </View>
              )}
            </View>
          </LinearGradient>
        </View>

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
          {/* Top 3 Podium */}
          {leaderboard.length >= 3 && (
            <View style={styles.podium}>
              {/* 2nd Place */}
              <View style={[styles.podiumItem, styles.podiumSecond]}>
                <View style={[styles.podiumAvatar, { borderColor: '#C0C0C0' }]}>
                  {leaderboard[1]?.picture ? (
                    <Image source={{ uri: leaderboard[1].picture }} style={styles.podiumAvatarImage} />
                  ) : (
                    <Ionicons name="person" size={24} color="#C0C0C0" />
                  )}
                </View>
                <Text style={styles.podiumRank}>2</Text>
                <Text style={styles.podiumName} numberOfLines={1}>
                  {leaderboard[1]?.name?.split(' ')[0] || 'Player'}
                </Text>
                <Text style={styles.podiumCoins}>
                  {leaderboard[1]?.coins?.toLocaleString()}
                </Text>
              </View>

              {/* 1st Place */}
              <View style={[styles.podiumItem, styles.podiumFirst]}>
                <Ionicons name="trophy" size={32} color="#FFD700" style={styles.crown} />
                <View style={[styles.podiumAvatar, styles.podiumAvatarFirst, { borderColor: '#FFD700' }]}>
                  {leaderboard[0]?.picture ? (
                    <Image source={{ uri: leaderboard[0].picture }} style={styles.podiumAvatarImage} />
                  ) : (
                    <Ionicons name="person" size={28} color="#FFD700" />
                  )}
                </View>
                <Text style={[styles.podiumRank, styles.podiumRankFirst]}>1</Text>
                <Text style={[styles.podiumName, styles.podiumNameFirst]} numberOfLines={1}>
                  {leaderboard[0]?.name?.split(' ')[0] || 'Player'}
                </Text>
                <Text style={[styles.podiumCoins, styles.podiumCoinsFirst]}>
                  {leaderboard[0]?.coins?.toLocaleString()}
                </Text>
              </View>

              {/* 3rd Place */}
              <View style={[styles.podiumItem, styles.podiumThird]}>
                <View style={[styles.podiumAvatar, { borderColor: '#CD7F32' }]}>
                  {leaderboard[2]?.picture ? (
                    <Image source={{ uri: leaderboard[2].picture }} style={styles.podiumAvatarImage} />
                  ) : (
                    <Ionicons name="person" size={24} color="#CD7F32" />
                  )}
                </View>
                <Text style={styles.podiumRank}>3</Text>
                <Text style={styles.podiumName} numberOfLines={1}>
                  {leaderboard[2]?.name?.split(' ')[0] || 'Player'}
                </Text>
                <Text style={styles.podiumCoins}>
                  {leaderboard[2]?.coins?.toLocaleString()}
                </Text>
              </View>
            </View>
          )}

          {/* Remaining Players List */}
          <View style={styles.listSection}>
            <Text style={styles.listTitle}>Clasificación Completa</Text>
            {leaderboard.slice(3).map((player, index) => (
              <View
                key={player.user_id}
                style={[
                  styles.playerRow,
                  player.user_id === user?.user_id && styles.playerRowHighlight,
                ]}
              >
                <Text style={styles.playerRank}>{index + 4}</Text>
                <View style={styles.playerAvatar}>
                  {player.picture ? (
                    <Image source={{ uri: player.picture }} style={styles.playerAvatarImage} />
                  ) : (
                    <Ionicons name="person" size={18} color="#888" />
                  )}
                </View>
                <View style={styles.playerInfo}>
                  <Text style={styles.playerName} numberOfLines={1}>
                    {player.name}
                  </Text>
                  <Text style={styles.playerLevel}>Nivel {player.level}</Text>
                </View>
                <View style={styles.playerCoins}>
                  <Ionicons name="logo-bitcoin" size={16} color="#FFD700" />
                  <Text style={styles.playerCoinsText}>
                    {player.coins?.toLocaleString()}
                  </Text>
                </View>
              </View>
            ))}

            {leaderboard.length === 0 && (
              <View style={styles.emptyState}>
                <Ionicons name="trophy-outline" size={64} color="#444" />
                <Text style={styles.emptyText}>El ranking está vacío</Text>
                <Text style={styles.emptySubtext}>¡Sé el primero en subir!</Text>
              </View>
            )}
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
    padding: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
  },
  subtitle: {
    color: '#888',
    fontSize: 14,
    marginTop: 4,
  },
  myRankCard: {
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.3)',
  },
  myRankGradient: {
    padding: 16,
  },
  myRankContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  myRankLeft: {
    flex: 1,
  },
  myRankLabel: {
    color: '#888',
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  myRankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  myRankNumber: {
    color: '#FFD700',
    fontSize: 36,
    fontWeight: 'bold',
  },
  myRankStats: {
    marginLeft: 16,
  },
  statBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  statBadgeText: {
    color: '#fff',
    fontSize: 14,
    marginLeft: 6,
  },
  myAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: '#FFD700',
  },
  myAvatarPlaceholder: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255, 215, 0, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFD700',
  },
  scrollView: {
    flex: 1,
  },
  podium: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-end',
    paddingHorizontal: 16,
    marginBottom: 24,
  },
  podiumItem: {
    alignItems: 'center',
    flex: 1,
  },
  podiumFirst: {
    marginBottom: 20,
  },
  podiumSecond: {
    marginBottom: 0,
  },
  podiumThird: {
    marginBottom: 0,
  },
  crown: {
    marginBottom: 4,
  },
  podiumAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
  },
  podiumAvatarFirst: {
    width: 72,
    height: 72,
    borderRadius: 36,
  },
  podiumAvatarImage: {
    width: '100%',
    height: '100%',
    borderRadius: 50,
  },
  podiumRank: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 8,
  },
  podiumRankFirst: {
    fontSize: 22,
    color: '#FFD700',
  },
  podiumName: {
    color: '#888',
    fontSize: 12,
    marginTop: 4,
    maxWidth: 80,
    textAlign: 'center',
  },
  podiumNameFirst: {
    color: '#fff',
    fontSize: 14,
  },
  podiumCoins: {
    color: '#FFD700',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  podiumCoinsFirst: {
    fontSize: 14,
  },
  listSection: {
    paddingHorizontal: 16,
  },
  listTitle: {
    color: '#888',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
  },
  playerRowHighlight: {
    backgroundColor: 'rgba(255, 215, 0, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.3)',
  },
  playerRank: {
    color: '#888',
    fontSize: 16,
    fontWeight: 'bold',
    width: 32,
    textAlign: 'center',
  },
  playerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  playerAvatarImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  playerInfo: {
    flex: 1,
  },
  playerName: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  playerLevel: {
    color: '#888',
    fontSize: 12,
  },
  playerCoins: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  playerCoinsText: {
    color: '#FFD700',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 4,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    color: '#888',
    fontSize: 16,
    marginTop: 16,
  },
  emptySubtext: {
    color: '#666',
    fontSize: 14,
    marginTop: 4,
  },
  bottomPadding: {
    height: 40,
  },
});

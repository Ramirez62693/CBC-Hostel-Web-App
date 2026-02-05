import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { useAuth } from './AuthContext';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL || '';

interface ActiveBoost {
  boost_id: string;
  name: string;
  effect_type: string;
  effect_value: number;
  expires_at: string;
}

interface GameProgress {
  user_id: string;
  coins: number;
  total_taps: number;
  level: number;
  experience: number;
  coins_per_tap: number;
  tap_multiplier: number;
  active_boosts: ActiveBoost[];
  permanent_upgrades: Record<string, number>;
}

interface Boost {
  boost_id: string;
  name: string;
  description: string;
  boost_type: 'temporary' | 'permanent';
  effect_type: string;
  effect_value: number;
  duration?: number;
  cost: number;
  icon: string;
}

interface Mission {
  mission_id: string;
  mission_type: string;
  description: string;
  target: number;
  progress: number;
  reward: number;
  completed: boolean;
  claimed: boolean;
}

interface LeaderboardEntry {
  user_id: string;
  name: string;
  picture?: string;
  coins: number;
  level: number;
  rank: number;
}

interface TapResult {
  coins_earned: number;
  total_coins: number;
  total_taps: number;
  level: number;
  experience: number;
  exp_for_next_level: number;
  level_up: boolean;
  active_boosts: ActiveBoost[];
}

interface GameContextType {
  progress: GameProgress | null;
  boosts: Boost[];
  missions: Mission[];
  leaderboard: LeaderboardEntry[];
  myRank: number;
  isLoading: boolean;
  expForNextLevel: number;
  tap: (count?: number) => Promise<TapResult | null>;
  purchaseBoost: (boostId: string) => Promise<boolean>;
  claimMissionReward: (missionId: string) => Promise<boolean>;
  claimAdReward: (adType: 'coins' | 'boost') => Promise<{ reward_type: string; amount: number } | null>;
  logInterstitialAd: () => Promise<number>;
  refreshProgress: () => Promise<void>;
  refreshMissions: () => Promise<void>;
  refreshLeaderboard: () => Promise<void>;
}

const GameContext = createContext<GameContextType | undefined>(undefined);

export function GameProvider({ children }: { children: ReactNode }) {
  const { sessionToken, isAuthenticated } = useAuth();
  const [progress, setProgress] = useState<GameProgress | null>(null);
  const [boosts, setBoosts] = useState<Boost[]>([]);
  const [missions, setMissions] = useState<Mission[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [myRank, setMyRank] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [expForNextLevel, setExpForNextLevel] = useState(100);

  const headers = useCallback(() => ({
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${sessionToken}`,
  }), [sessionToken]);

  const refreshProgress = useCallback(async () => {
    if (!sessionToken) return;
    try {
      const response = await fetch(`${BACKEND_URL}/api/game/progress`, {
        headers: headers(),
      });
      if (response.ok) {
        const data = await response.json();
        setProgress(data);
        setExpForNextLevel(Math.floor(100 * Math.pow(data.level, 1.5)));
      }
    } catch (error) {
      console.error('Error fetching progress:', error);
    }
  }, [sessionToken, headers]);

  const refreshBoosts = useCallback(async () => {
    if (!sessionToken) return;
    try {
      const response = await fetch(`${BACKEND_URL}/api/boosts`, {
        headers: headers(),
      });
      if (response.ok) {
        const data = await response.json();
        setBoosts(data);
      }
    } catch (error) {
      console.error('Error fetching boosts:', error);
    }
  }, [sessionToken, headers]);

  const refreshMissions = useCallback(async () => {
    if (!sessionToken) return;
    try {
      const response = await fetch(`${BACKEND_URL}/api/missions`, {
        headers: headers(),
      });
      if (response.ok) {
        const data = await response.json();
        setMissions(data);
      }
    } catch (error) {
      console.error('Error fetching missions:', error);
    }
  }, [sessionToken, headers]);

  const refreshLeaderboard = useCallback(async () => {
    if (!sessionToken) return;
    try {
      const [boardRes, rankRes] = await Promise.all([
        fetch(`${BACKEND_URL}/api/leaderboard`, { headers: headers() }),
        fetch(`${BACKEND_URL}/api/leaderboard/me`, { headers: headers() }),
      ]);
      
      if (boardRes.ok) {
        const boardData = await boardRes.json();
        setLeaderboard(boardData);
      }
      
      if (rankRes.ok) {
        const rankData = await rankRes.json();
        setMyRank(rankData.rank);
      }
    } catch (error) {
      console.error('Error fetching leaderboard:', error);
    }
  }, [sessionToken, headers]);

  useEffect(() => {
    if (isAuthenticated && sessionToken) {
      setIsLoading(true);
      Promise.all([
        refreshProgress(),
        refreshBoosts(),
        refreshMissions(),
        refreshLeaderboard(),
      ]).finally(() => setIsLoading(false));
    }
  }, [isAuthenticated, sessionToken]);

  const tap = useCallback(async (count: number = 1): Promise<TapResult | null> => {
    if (!sessionToken) return null;
    try {
      const response = await fetch(`${BACKEND_URL}/api/game/tap`, {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({ tap_count: count }),
      });
      
      if (response.ok) {
        const result: TapResult = await response.json();
        
        // Update local state optimistically
        setProgress(prev => prev ? {
          ...prev,
          coins: result.total_coins,
          total_taps: result.total_taps,
          level: result.level,
          experience: result.experience,
          active_boosts: result.active_boosts,
        } : null);
        
        setExpForNextLevel(result.exp_for_next_level);
        
        return result;
      }
    } catch (error) {
      console.error('Error tapping:', error);
    }
    return null;
  }, [sessionToken, headers]);

  const purchaseBoost = useCallback(async (boostId: string): Promise<boolean> => {
    if (!sessionToken) return false;
    try {
      const response = await fetch(`${BACKEND_URL}/api/boosts/purchase/${boostId}`, {
        method: 'POST',
        headers: headers(),
      });
      
      if (response.ok) {
        await refreshProgress();
        await refreshMissions();
        return true;
      }
    } catch (error) {
      console.error('Error purchasing boost:', error);
    }
    return false;
  }, [sessionToken, headers, refreshProgress, refreshMissions]);

  const claimMissionReward = useCallback(async (missionId: string): Promise<boolean> => {
    if (!sessionToken) return false;
    try {
      const response = await fetch(`${BACKEND_URL}/api/missions/${missionId}/claim`, {
        method: 'POST',
        headers: headers(),
      });
      
      if (response.ok) {
        await Promise.all([refreshProgress(), refreshMissions()]);
        return true;
      }
    } catch (error) {
      console.error('Error claiming mission:', error);
    }
    return false;
  }, [sessionToken, headers, refreshProgress, refreshMissions]);

  const claimAdReward = useCallback(async (adType: 'coins' | 'boost'): Promise<{ reward_type: string; amount: number } | null> => {
    if (!sessionToken) return null;
    try {
      const response = await fetch(`${BACKEND_URL}/api/ads/rewarded`, {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({ ad_type: adType }),
      });
      
      if (response.ok) {
        const result = await response.json();
        await refreshProgress();
        return result;
      }
    } catch (error) {
      console.error('Error claiming ad reward:', error);
    }
    return null;
  }, [sessionToken, headers, refreshProgress]);

  const logInterstitialAd = useCallback(async (): Promise<number> => {
    if (!sessionToken) return 0;
    try {
      const response = await fetch(`${BACKEND_URL}/api/ads/interstitial`, {
        method: 'POST',
        headers: headers(),
      });
      
      if (response.ok) {
        const result = await response.json();
        await refreshProgress();
        return result.bonus_coins;
      }
    } catch (error) {
      console.error('Error logging interstitial:', error);
    }
    return 0;
  }, [sessionToken, headers, refreshProgress]);

  return (
    <GameContext.Provider
      value={{
        progress,
        boosts,
        missions,
        leaderboard,
        myRank,
        isLoading,
        expForNextLevel,
        tap,
        purchaseBoost,
        claimMissionReward,
        claimAdReward,
        logInterstitialAd,
        refreshProgress,
        refreshMissions,
        refreshLeaderboard,
      }}
    >
      {children}
    </GameContext.Provider>
  );
}

export function useGame() {
  const context = useContext(GameContext);
  if (context === undefined) {
    throw new Error('useGame must be used within a GameProvider');
  }
  return context;
}

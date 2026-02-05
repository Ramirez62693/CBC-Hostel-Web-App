// AdMob Configuration for CoinTijuana
// These are REAL Ad Unit IDs - replace with test IDs for development

import { Platform } from 'react-native';

// Test Ad Unit IDs (use these during development)
const TEST_IDS = {
  REWARDED: Platform.select({
    android: 'ca-app-pub-3940256099942544/5224354917',
    ios: 'ca-app-pub-3940256099942544/1712485313',
    default: 'ca-app-pub-3940256099942544/5224354917',
  }),
  INTERSTITIAL: Platform.select({
    android: 'ca-app-pub-3940256099942544/1033173712',
    ios: 'ca-app-pub-3940256099942544/4411468910',
    default: 'ca-app-pub-3940256099942544/1033173712',
  }),
};

// Production Ad Unit IDs (your real AdMob IDs)
const PRODUCTION_IDS = {
  REWARDED: 'ca-app-pub-9298920949738613/3807814531',
  INTERSTITIAL: 'ca-app-pub-9298920949738613/2383778573',
};

// App ID
export const ADMOB_APP_ID = 'ca-app-pub-9298920949738613~2451227188';

// Set to true when ready for production
const USE_PRODUCTION_ADS = true;

// Export the appropriate IDs based on environment
export const AD_UNIT_IDS = USE_PRODUCTION_ADS ? PRODUCTION_IDS : TEST_IDS;

// Ad configuration
export const AD_CONFIG = {
  // Request configuration
  requestNonPersonalizedAdsOnly: false,
  
  // Rewarded ad settings
  rewarded: {
    unitId: AD_UNIT_IDS.REWARDED,
    // Rewards
    coinsReward: { min: 50, max: 150 },
    boostDuration: 60, // seconds
  },
  
  // Interstitial ad settings
  interstitial: {
    unitId: AD_UNIT_IDS.INTERSTITIAL,
    // Show after every X level ups
    showAfterLevelUps: 1,
    // Bonus coins for watching
    bonusCoins: { min: 5, max: 15 },
  },
};

export default AD_CONFIG;

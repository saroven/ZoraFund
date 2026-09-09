import { create } from 'zustand';
import NetInfo from '@react-native-community/netinfo';

interface NetworkState {
  isConnected: boolean;
  isInternetReachable: boolean | null;
  setNetworkStatus: (connected: boolean, reachable: boolean | null) => void;
  initializeNetworkListener: () => () => void;
}

export const useNetworkStore = create<NetworkState>((set) => ({
  isConnected: true,
  isInternetReachable: true,

  setNetworkStatus: (isConnected, isInternetReachable) => {
    set({ isConnected, isInternetReachable });
  },

  initializeNetworkListener: () => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      set({
        isConnected: state.isConnected ?? true,
        isInternetReachable: state.isInternetReachable,
      });
    });

    return unsubscribe;
  },
}));

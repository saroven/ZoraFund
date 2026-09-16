import { Platform } from 'react-native';

/**
 * Standard layout heights and offsets across the ZoraFund mobile application.
 */
export const TAB_BAR_HEIGHT = Platform.OS === 'ios' ? 76 : 64;
export const FAB_HEIGHT = 44;
export const FAB_BOTTOM_OFFSET = 12;

/**
 * Total height occupied from the bottom of the screen to the top of the FAB button.
 * iOS: 76 + 12 + 44 = 132px
 * Android: 64 + 12 + 44 = 120px
 */
export const FAB_TOTAL_BOTTOM = TAB_BAR_HEIGHT + FAB_BOTTOM_OFFSET + FAB_HEIGHT;

/**
 * Recommended bottom padding for scroll containers on tab screens so that the
 * lowest item, card, or CTA button scrolls completely clear of the floating
 * action button (FAB) and bottom tab bar.
 */
export const TAB_SCROLL_PADDING_BOTTOM = FAB_TOTAL_BOTTOM + 20; // 152 on iOS, 140 on Android


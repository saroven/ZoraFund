import { useAuthStore } from '../store/authStore';

export type FeatureKey =
  | 'receipt_upload'
  | 'health_diagnostics'
  | 'insights'
  | 'recurring_rules'
  | 'export_data'
  | 'unlimited_accounts';

export interface Entitlements {
  tier: string;
  isPro: boolean;
  features: Record<FeatureKey, boolean>;
  hasFeature: (feature: FeatureKey) => boolean;
}

/**
 * Clean Feature Entitlement Hook for ZoraFund.
 * Maps features strictly to specific backend subscription keys returned by UserResource.
 */
export function useEntitlements(): Entitlements {
  const user = useAuthStore((state) => state.user);
  const sub = user?.subscription;

  const slug = (sub?.slug || 'free').toLowerCase();
  const isPro = slug !== 'free';

  const features: Record<FeatureKey, boolean> = {
    receipt_upload: !!sub?.receipt_uploads_enabled,
    health_diagnostics: !!sub?.health_diagnostics_enabled,
    insights: !!sub?.ai_insights_enabled,
    recurring_rules: !!sub?.recurring_rules_enabled,
    export_data: !!sub?.report_exports_enabled,
    unlimited_accounts: sub?.max_accounts === -1,
  };

  const hasFeature = (feature: FeatureKey): boolean => {
    return !!features[feature];
  };

  return {
    tier: slug,
    isPro,
    features,
    hasFeature,
  };
}

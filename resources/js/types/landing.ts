export interface AssetDistributionItem {
    name: string;
    amount: number;
    share: string;
    category?: string;
}

export interface TimelineDataPoint {
    period: string;
    amount: string;
    fullAmount?: string;
    isCurrent?: boolean;
}

export interface InsightQuote {
    category: string;
    quote: string;
    context: string;
    metricBadge?: string;
}

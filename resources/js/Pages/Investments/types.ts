export interface Summary {
    invested: number;
    market_value: number;
    unrealized: number;
    realized: number;
    income: number;
    total_gain: number;
    roi_pct: number;
    xirr_pct?: number;
}

export interface BrokerAccount {
    id: string;
    label: string;
    broker_name: string | null;
    client_code: string | null;
    bo_id: string | null;
    fee_rate: number;
}

export interface Trade {
    id: string;
    side: string;
    qty: number;
    price: number;
    net_amount: number;
    executed_at: string;
}

export interface Holding {
    instrument_id: string; symbol: string; exchange: string;
    category: string; sector: string | null; is_z: boolean;
    qty: number; avg_cost: number; price: number; cost: number;
    value: number; gain: number; gain_pct: number; lot_count: number;
}

export interface Instrument {
    id: string; symbol: string; exchange: string; category: string; sector: string | null; name: string | null;
}

export interface LiquidAccount { id: string; name: string; balance: number }

export interface MarketConfig { ait_rate: number; laga_rate: number; laga_block_rate: number; bond_fee_flat: number }

export const selectClass =
    'h-9 border border-slate-300 bg-white px-2.5 text-xs font-bold text-slate-900 focus:border-slate-900 outline-none cursor-pointer';

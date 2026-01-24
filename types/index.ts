export interface Asset {
  id: string;
  type: 'crypto' | 'stock';
  symbol: string;
  name: string;
  quantity: number;
  buyPrice: number;
  currentPrice?: number;
  apiId?: string;
}

export interface Transaction {
  id: string;
  assetId: string;
  type: 'buy' | 'sell';
  quantity: number;
  price: number;
  date: string; // ISO 8601 format
  symbol: string;
  name: string;
  assetType: 'crypto' | 'stock';
}

export interface PriceAlert {
  id: string;
  assetId: string;
  symbol: string;
  targetPrice: number;
  isActive: boolean;
  assetType: 'crypto' | 'stock';
  condition: 'above' | 'below';
  createdAt: string;
  triggeredAt?: string;
  lastPrice?: number;
  pushToken?: string | null;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export type MainStackParamList = {
MainTabs: undefined; // MainTabs screen takes no parameters
AddAsset: {
symbol: string;
name: string;
id?: string;
type?: 'crypto' | 'stock';
};
Settings: undefined;
History: undefined;
Notifications: undefined;
};
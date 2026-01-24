import { Asset, ChatMessage } from '../types';

interface PortfolioInsightPayload {
  assets: Array<{
    symbol: string;
    allocation: number;
    profitLossPercent: number;
  }>;
  totalValue: number;
  profitLossPercent: number;
}

interface PortfolioContext {
  assets: Array<{
    symbol: string;
    name: string;
    quantity: number;
    currentPrice: number;
    buyPrice: number;
    profitLoss: number;
    profitLossPercent: number;
  }>;
  totalValue: number;
  totalCost: number;
  overallProfitLoss: number;
  overallProfitLossPercent: number;
}

const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent';

export const getPortfolioInsights = async (
  payload: PortfolioInsightPayload
): Promise<string | null> => {
  const apiKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }

  try {
    const response = await fetch(`${GEMINI_ENDPOINT}?key=${apiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `You are a financial assistant. Provide a concise diversification summary and up to three actionable insights for this portfolio. Portfolio data: ${JSON.stringify(
                  payload
                )}. Focus on risk, diversification, and rebalancing opportunities.`,
              },
            ],
          },
        ],
      }),
    });

    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts
      ?.map((part: { text?: string }) => part.text)
      .filter(Boolean)
      .join('\n');

    return text ?? null;
  } catch (error) {
    console.warn('Gemini insights unavailable:', error);
    return null;
  }
};

export const chatWithAI = async (
  userMessage: string,
  portfolioContext?: PortfolioContext | null,
  conversationHistory: ChatMessage[] = []
): Promise<string | null> => {
  const apiKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
  if (!apiKey) {
    console.error('❌ Gemini API key not found');
    throw new Error('Gemini API key is not configured');
  }

  console.log('🔑 API Key present:', apiKey.substring(0, 10) + '...');

  try {
    // Build context-aware system message
    let systemContext = 'You are FinBot, a helpful financial assistant for the FinTrack app. ';
    
    if (portfolioContext && portfolioContext.assets.length > 0) {
      systemContext += `The user has a portfolio worth $${portfolioContext.totalValue.toFixed(2)} `;
      systemContext += `with ${portfolioContext.overallProfitLossPercent >= 0 ? 'gains' : 'losses'} of ${portfolioContext.overallProfitLossPercent.toFixed(2)}%. `;
      systemContext += `Assets: ${portfolioContext.assets.map(a => 
        `${a.symbol} (${a.quantity} units @ $${a.currentPrice.toFixed(2)}, ${a.profitLossPercent >= 0 ? '+' : ''}${a.profitLossPercent.toFixed(2)}%)`
      ).join(', ')}. `;
    } else {
      systemContext += 'The user does not have any assets in their portfolio yet. ';
    }
    
    systemContext += 'Provide helpful, concise financial advice. Be friendly and informative. Keep responses under 200 words.';

    // Build conversation contents for Gemini
    const contents = [
      {
        role: 'user',
        parts: [{ text: systemContext }],
      },
      // Add conversation history
      ...conversationHistory.slice(-6).map(msg => ({
        role: msg.role === 'user' ? 'user' : 'model',
        parts: [{ text: msg.content }],
      })),
      // Add current message
      {
        role: 'user',
        parts: [{ text: userMessage }],
      },
    ];

    console.log('📡 Sending request to Gemini API...');
    
    const response = await fetch(`${GEMINI_ENDPOINT}?key=${apiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ contents }),
    });

    console.log('📊 Response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ API Error Response:', errorText);
      throw new Error(`Gemini API error: ${response.status} - ${errorText.substring(0, 100)}`);
    }

    const data = await response.json();
    console.log('✅ API Response received');
    
    const text = data?.candidates?.[0]?.content?.parts
      ?.map((part: { text?: string }) => part.text)
      .filter(Boolean)
      .join('\n');

    if (!text) {
      console.warn('⚠️ No text in response:', JSON.stringify(data).substring(0, 200));
      throw new Error('No response from AI');
    }

    return text;
  } catch (error: any) {
    console.error('❌ AI chat error:', error);
    throw error;
  }
};

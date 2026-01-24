import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
  Keyboard,
  Dimensions,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useStore } from '../../store/useStore';
import { getTheme } from '../../theme/theme';
import { ChatMessage as ChatMessageType } from '../../types';
import ChatMessage from '../../components/ChatMessage';
import { chatWithAI } from '../../services/gemini';
import { auth, getUserCollectionRef } from '../../services/firebase';
import { onSnapshot } from 'firebase/firestore';

const CHAT_STORAGE_KEY = 'fintrack-chat-history';

const AIAssistantScreen = () => {
  const theme = useStore((state) => state.theme);
  const colors = getTheme(theme);
  const flatListRef = useRef<FlatList>(null);
  const insets = useSafeAreaInsets();

  const [messages, setMessages] = useState<ChatMessageType[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [portfolioContext, setPortfolioContext] = useState<any>(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [inputBarHeight, setInputBarHeight] = useState(56);
  const [contentHeight, setContentHeight] = useState(0);
  const baseHeightRef = useRef<number | null>(null);
  const [isAndroidResize, setIsAndroidResize] = useState(false);
  const [lastShrink, setLastShrink] = useState(0);

  // Load chat history
  useEffect(() => {
    const loadHistory = async () => {
      try {
        const stored = await AsyncStorage.getItem(CHAT_STORAGE_KEY);
        if (stored) {
          setMessages(JSON.parse(stored));
        } else {
          // Welcome message
          setMessages([
            {
              id: 'welcome',
              role: 'assistant',
              content: '👋 Hi! I\'m FinBot, your AI financial assistant. Ask me anything about your portfolio, investments, or financial strategies!',
              timestamp: new Date().toISOString(),
            },
          ]);
        }
      } catch (error) {
        console.error('Failed to load chat history:', error);
      }
    };
    loadHistory();
  }, []);

  // Track keyboard height to position input above it
  useEffect(() => {
    const showEvent = Platform.OS === 'android' ? 'keyboardDidShow' : 'keyboardWillShow';
    const hideEvent = Platform.OS === 'android' ? 'keyboardDidHide' : 'keyboardWillHide';

    const onShow = (e: any) => {
      const rawHeight = e?.endCoordinates?.height ?? 0;
      // Derive height from screenY as fallback (more robust across keyboards)
      const winH = Dimensions.get('window').height;
      const screenY = e?.endCoordinates?.screenY ?? (winH - rawHeight);
      const derivedHeight = Math.max(0, winH - screenY);
      const h = Math.max(rawHeight, derivedHeight);
      setKeyboardHeight(h);
      if (Platform.OS === 'android') {
        // Defer resize detection to next frame so layout is updated
        requestAnimationFrame(() => {
          if (baseHeightRef.current && contentHeight > 0) {
            const shrunkBy = baseHeightRef.current - contentHeight;
            // If shrink roughly equals keyboard height, we're in adjustResize
            const resizeDetected = Math.abs(shrunkBy - h) < 60;
            setIsAndroidResize(resizeDetected);
            setLastShrink(shrunkBy);
          }
        });
      }
      // Ensure the list scrolls to bottom when keyboard opens
      requestAnimationFrame(() => flatListRef.current?.scrollToEnd({ animated: true }));
    };
    const onHide = () => setKeyboardHeight(0);

    const subShow = Keyboard.addListener(showEvent, onShow);
    const subHide = Keyboard.addListener(hideEvent, onHide);
    return () => {
      subShow.remove();
      subHide.remove();
    };
  }, [contentHeight]);

  // Load portfolio context
  useEffect(() => {
    if (!auth.currentUser) return;

    const portfolioRef = getUserCollectionRef(auth.currentUser.uid, 'portfolio');
    const unsubscribe = onSnapshot(portfolioRef, (snapshot) => {
      const assets = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as any[];

      if (assets.length > 0) {
        const context = {
          assets: assets.map((asset) => ({
            symbol: asset.symbol,
            name: asset.name,
            quantity: asset.quantity || 0,
            currentPrice: asset.currentPrice || asset.buyPrice || 0,
            buyPrice: asset.buyPrice || 0,
            profitLoss: ((asset.currentPrice || asset.buyPrice) - asset.buyPrice) * asset.quantity,
            profitLossPercent: asset.buyPrice > 0
              ? (((asset.currentPrice || asset.buyPrice) - asset.buyPrice) / asset.buyPrice) * 100
              : 0,
          })),
          totalValue: assets.reduce(
            (sum, a) => sum + (a.currentPrice || a.buyPrice || 0) * (a.quantity || 0),
            0
          ),
          totalCost: assets.reduce((sum, a) => sum + (a.buyPrice || 0) * (a.quantity || 0), 0),
          overallProfitLoss: 0,
          overallProfitLossPercent: 0,
        };

        context.overallProfitLoss = context.totalValue - context.totalCost;
        context.overallProfitLossPercent =
          context.totalCost > 0 ? (context.overallProfitLoss / context.totalCost) * 100 : 0;

        setPortfolioContext(context);
      }
    });

    return () => unsubscribe();
  }, []);

  // Save chat history
  useEffect(() => {
    if (messages.length > 1) {
      AsyncStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(messages)).catch(console.error);
    }
  }, [messages]);

  const handleSend = async () => {
    const trimmed = input.trim();
    if (!trimmed || loading) return;

    const userMessage: ChatMessageType = {
      id: Date.now().toString(),
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const response = await chatWithAI(trimmed, portfolioContext, messages);

      const assistantMessage: ChatMessageType = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response || 'Sorry, I couldn\'t process that. The AI service might be unavailable. Please check your internet connection and try again.',
        timestamp: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error: any) {
      console.error('❌ Chat error:', error);
      console.error('Error details:', error.message);
      const errorMessage: ChatMessageType = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `Error: ${error.message || 'Something went wrong'}. Please check your internet connection and Gemini API key.`,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleClearChat = async () => {
    await AsyncStorage.removeItem(CHAT_STORAGE_KEY);
    setMessages([
      {
        id: 'welcome',
        role: 'assistant',
        content: '👋 Hi! I\'m FinBot, your AI financial assistant. Ask me anything about your portfolio, investments, or financial strategies!',
        timestamp: new Date().toISOString(),
      },
    ]);
  };

  const suggestedQuestions = [
    'What\'s my best performing asset?',
    'Should I diversify more?',
    'Is my portfolio balanced?',
    'When should I sell?',
  ];

  const handleSuggestion = (question: string) => {
    setInput(question);
  };

  // Establish base content height when keyboard is hidden
  useEffect(() => {
    if (keyboardHeight === 0 && contentHeight > 0) {
      if (baseHeightRef.current === null) baseHeightRef.current = contentHeight;
      setIsAndroidResize(false);
    }
  }, [keyboardHeight, contentHeight]);

  // Compute bottom offset per platform/mode
  // Small nudge helps eliminate tiny visual gaps on some keyboards
  const ANDROID_NUDGE = 20;
  const androidBottomOffset = isAndroidResize
    ? 0 // in resize mode, window bottom is already above keyboard
    : Math.max(keyboardHeight - Math.max(lastShrink, 0) - insets.bottom - ANDROID_NUDGE, 0);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <View style={styles.headerContent}>
          <View style={[styles.iconCircle, { backgroundColor: colors.primary }]}>
            <Ionicons name="sparkles" size={24} color="#FFFFFF" />
          </View>
          <View style={styles.headerText}>
            <Text style={[styles.title, { color: colors.text }]}>AI Assistant</Text>
            <Text style={styles.subtitle}>Powered by Gemini</Text>
          </View>
          <TouchableOpacity onPress={handleClearChat} style={styles.clearButton}>
            <Ionicons name="trash-outline" size={20} color={colors.error} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Content area with absolute input bar */}
      <View style={styles.content} onLayout={(e) => setContentHeight(e.nativeEvent.layout.height)}>
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <ChatMessage message={item} />}
          contentContainerStyle={[
            styles.messageList,
            Platform.OS === 'android'
              ? { paddingBottom: inputBarHeight + androidBottomOffset + 4 }
              : { paddingBottom: inputBarHeight + keyboardHeight + 8 },
          ]}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          ListFooterComponent={
            loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator color={colors.primary} />
                <Text style={[styles.loadingText, { color: colors.text }]}>Thinking...</Text>
              </View>
            ) : messages.length === 1 ? (
              <View style={styles.suggestionsContainer}>
                <Text style={[styles.suggestionsTitle, { color: colors.text }]}>Try asking:</Text>
                {suggestedQuestions.map((question, index) => (
                  <TouchableOpacity
                    key={index}
                    style={[styles.suggestionButton, { backgroundColor: colors.card, borderColor: colors.border }]}
                    onPress={() => handleSuggestion(question)}
                  >
                    <Text style={[styles.suggestionText, { color: colors.text }]}>{question}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            ) : null
          }
        />

        <View
          style={[
            styles.inputContainer,
            { backgroundColor: colors.card, borderTopColor: colors.border },
            Platform.OS === 'android'
              ? { bottom: androidBottomOffset }
              : { bottom: keyboardHeight },
          ]}
          onLayout={(e) => setInputBarHeight(e.nativeEvent.layout.height)}
        >
          <TextInput
            style={[styles.input, { color: colors.text, backgroundColor: colors.background }]}
            placeholder="Ask me anything..."
            placeholderTextColor="gray"
            value={input}
            onChangeText={setInput}
            onSubmitEditing={handleSend}
            multiline
            maxLength={500}
          />
          <TouchableOpacity
            style={[
              styles.sendButton,
              { backgroundColor: input.trim() && !loading ? colors.primary : colors.border },
            ]}
            onPress={handleSend}
            disabled={!input.trim() || loading}
          >
            <Ionicons name="send" size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  headerText: {
    flex: 1,
    marginRight: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 12,
    color: 'gray',
  },
  clearButton: {
    padding: 8,
    marginLeft: 8,
  },
  messageList: {
    paddingVertical: 16,
    paddingBottom: 8,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
  },
  loadingText: {
    marginLeft: 8,
    fontSize: 14,
  },
  suggestionsContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  suggestionsTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 12,
  },
  suggestionButton: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },
  suggestionText: {
    fontSize: 14,
  },
  inputContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderTopWidth: 1,
    // Shadow/elevation to float
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: -2 },
  },
  input: {
    flex: 1,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    maxHeight: 100,
    marginRight: 8,
    fontSize: 15,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default AIAssistantScreen;

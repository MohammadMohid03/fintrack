import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useStore } from '../store/useStore';
import { getTheme } from '../theme/theme';
import { ChatMessage as ChatMessageType } from '../types';

interface ChatMessageProps {
  message: ChatMessageType;
}

const ChatMessage: React.FC<ChatMessageProps> = ({ message }) => {
  const theme = useStore((state) => state.theme);
  const colors = getTheme(theme);
  
  const isUser = message.role === 'user';
  const time = new Date(message.timestamp).toLocaleTimeString([], { 
    hour: '2-digit', 
    minute: '2-digit' 
  });

  return (
    <View style={[
      styles.container,
      isUser ? styles.userContainer : styles.assistantContainer
    ]}>
      <View style={[
        styles.bubble,
        {
          backgroundColor: isUser ? colors.primary : colors.card,
          borderColor: isUser ? colors.primary : colors.border,
        }
      ]}>
        <Text style={[
          styles.content,
          { color: isUser ? '#FFFFFF' : colors.text }
        ]}>
          {message.content}
        </Text>
        <Text style={[
          styles.time,
          { color: isUser ? 'rgba(255,255,255,0.7)' : 'gray' }
        ]}>
          {time}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 4,
    paddingHorizontal: 12,
  },
  userContainer: {
    alignItems: 'flex-end',
  },
  assistantContainer: {
    alignItems: 'flex-start',
  },
  bubble: {
    maxWidth: '80%',
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
  },
  content: {
    fontSize: 15,
    lineHeight: 20,
    marginBottom: 4,
  },
  time: {
    fontSize: 11,
    alignSelf: 'flex-end',
  },
});

export default ChatMessage;

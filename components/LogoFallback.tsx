import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface LogoFallbackProps {
  symbol: string;
}

// A simple hash function to generate a color from the symbol string
const stringToColor = (str: string) => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  let color = '#';
  for (let i = 0; i < 3; i++) {
    const value = (hash >> (i * 8)) & 0xff;
    color += ('00' + value.toString(16)).substr(-2);
  }
  return color;
};

const LogoFallback: React.FC<LogoFallbackProps> = ({ symbol }) => {
  const backgroundColor = stringToColor(symbol);
  
  return (
    <View style={[styles.container, { backgroundColor }]}>
      <Text style={styles.text}>{symbol.slice(0, 3).toUpperCase()}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  text: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
});

export default LogoFallback;
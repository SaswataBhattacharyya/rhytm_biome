/**
 * Instance types for refs to core components. Since React Native 0.88 the
 * core components are function components, so `useRef<View>` no longer
 * names the native instance; use these instead.
 */
import type { ComponentRef } from 'react';
import type { ScrollView, Text, TextInput, View } from 'react-native';

export type ViewRef = ComponentRef<typeof View>;
export type ScrollViewRef = ComponentRef<typeof ScrollView>;
export type TextInputRef = ComponentRef<typeof TextInput>;
export type TextRef = ComponentRef<typeof Text>;

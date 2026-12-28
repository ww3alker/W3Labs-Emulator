import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';

// Sends button events to the native core via the JSI contract callback.
// No emulation happens in JS.
const BUTTONS = ['up', 'left', 'right', 'down', 'a', 'b', 'x', 'y', 'l', 'r', 'start', 'select'];
export default function VirtualGamepad({onButton}: {onButton: (button: string, pressed: boolean) => void}) {
  return (<View style={styles.row}>
    {BUTTONS.map(b => (
      <Pressable key={b} style={styles.btn}
        onPressIn={() => onButton(b, true)} onPressOut={() => onButton(b, false)}>
        <Text style={styles.label}>{b.toUpperCase()}</Text>
      </Pressable>))}
  </View>);
}
const styles = StyleSheet.create({
  row: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', padding: 12},
  btn: {minWidth: 52, paddingVertical: 14, borderRadius: 12, backgroundColor: '#222', alignItems: 'center'},
  label: {color: '#fff', fontWeight: '600'}});

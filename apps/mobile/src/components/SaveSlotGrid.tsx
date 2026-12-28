import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';

export default function SaveSlotGrid({slots = 8, filled = [], onSave, onLoad}: {
  slots?: number; filled?: number[];
  onSave: (slot: number) => void; onLoad: (slot: number) => void;
}) {
  return (<View style={styles.grid}>
    {Array.from({length: slots}, (_, i) => (
      <View key={i} style={styles.cell}>
        <Text>Slot {i + 1}{filled.includes(i) ? ' ●' : ' ○'}</Text>
        <Pressable onPress={() => onSave(i)}><Text style={styles.link}>Salvar</Text></Pressable>
        <Pressable onPress={() => onLoad(i)}><Text style={styles.link}>Carregar</Text></Pressable>
      </View>))}
  </View>);
}
const styles = StyleSheet.create({
  grid: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  cell: {borderWidth: 1, borderColor: '#ccc', borderRadius: 10, padding: 10, minWidth: 96},
  link: {color: '#175cd3', marginTop: 4}});

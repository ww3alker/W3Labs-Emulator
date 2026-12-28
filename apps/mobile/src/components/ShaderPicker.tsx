import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {useStore} from '../store/useStore';

export const SHADERS = [
  {id: 'none', name: 'Nenhum'}, {id: 'crt', name: 'CRT'}, {id: 'lcd', name: 'LCD'},
  {id: 'sharp', name: 'Sharp bilinear'}, {id: 'smooth', name: 'Suave'}];
export default function ShaderPicker({onSelect}: {onSelect?: (id: string) => void}) {
  const {shaderId, setShader} = useStore();
  return (<View style={styles.row}>{SHADERS.map(s => (
    <Pressable key={s.id} style={[styles.chip, shaderId === s.id && styles.active]}
      onPress={() => { setShader(s.id); onSelect?.(s.id); }}>
      <Text style={shaderId === s.id ? styles.activeText : undefined}>{s.name}</Text>
    </Pressable>))}</View>);
}
const styles = StyleSheet.create({
  row: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  chip: {borderWidth: 1, borderColor: '#999', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6},
  active: {backgroundColor: '#111'}, activeText: {color: '#fff'}});

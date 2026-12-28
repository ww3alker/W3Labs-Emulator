import React from 'react';
import {StyleSheet, Text, View} from 'react-native';

const LABELS: Record<string, {text: string; color: string}> = {
  verified: {text: 'BIOS verificada', color: '#1a7f37'},
  missing: {text: 'BIOS faltando (BYOB)', color: '#b42318'},
  corrupted_or_unknown: {text: 'BIOS corrompida/desconhecida', color: '#b42318'},
  size_mismatch: {text: 'BIOS tamanho incorreto', color: '#b54708'},
  unverifiable_no_reference_hash: {text: 'BIOS sem hash de referência', color: '#b54708'},
  unknown_file: {text: 'Arquivo desconhecido', color: '#666'},
  not_required: {text: 'BIOS não requerida', color: '#1a7f37'},
  hle: {text: 'HLE', color: '#b54708'},
};
export default function BiosStatusBadge({status}: {status: string}) {
  const l = LABELS[status] ?? {text: status, color: '#666'};
  return (<View style={[styles.badge, {borderColor: l.color}]}>
    <Text style={{color: l.color, fontSize: 12}}>{l.text}</Text></View>);
}
const styles = StyleSheet.create({badge: {borderWidth: 1, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2, alignSelf: 'flex-start'}});

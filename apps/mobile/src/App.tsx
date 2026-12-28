import React, {useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import LibraryScreen from './screens/LibraryScreen';
import BiosManagerScreen from './screens/BiosManagerScreen';
import EmulatorViewportScreen from './screens/EmulatorViewportScreen';
import SettingsScreen from './screens/SettingsScreen';
import EmulAIScreen from './screens/EmulAIScreen';

const TABS = ['Biblioteca', 'BIOS', 'Jogar', 'EmulAI', 'Ajustes'] as const;
export default function App() {
  const [tab, setTab] = useState<(typeof TABS)[number]>('Biblioteca');
  return (<View style={styles.root}>
    <View style={styles.body}>
      {tab === 'Biblioteca' && <LibraryScreen onPlay={() => setTab('Jogar')} />}
      {tab === 'BIOS' && <BiosManagerScreen />}
      {tab === 'Jogar' && <EmulatorViewportScreen />}
      {tab === 'EmulAI' && <EmulAIScreen />}
      {tab === 'Ajustes' && <SettingsScreen />}
    </View>
    <View style={styles.tabs}>
      {TABS.map(t => (
        <Pressable key={t} style={styles.tab} onPress={() => setTab(t)}>
          <Text style={tab === t ? styles.active : undefined}>{t}</Text>
        </Pressable>))}
    </View>
  </View>);
}
const styles = StyleSheet.create({root: {flex: 1}, body: {flex: 1},
  tabs: {flexDirection: 'row', borderTopWidth: 1, borderTopColor: '#ddd'},
  tab: {flex: 1, paddingVertical: 14, alignItems: 'center'},
  active: {fontWeight: '700'}});

import React from 'react';
import {StyleSheet, Switch, Text, View} from 'react-native';
import ShaderPicker from '../components/ShaderPicker';
import {useStore} from '../store/useStore';

export default function SettingsScreen() {
  const {profiles, activeProfileId} = useStore();
  const [sync, setSync] = React.useState(false);
  return (<View style={styles.root}>
    <Text style={styles.title}>Configurações</Text>
    <Text>Perfil ativo: {profiles.find(p => p.id === activeProfileId)?.name}</Text>
    <Text style={styles.label}>Shader</Text>
    <ShaderPicker />
    <View style={styles.row}>
      <Text>Sincronizar saves (ETag/If-Match)</Text>
      <Switch value={sync} onValueChange={setSync} />
    </View>
    <Text style={styles.note}>Backend local padrão: http://127.0.0.1:8000 (services/api.ts).</Text>
  </View>);
}
const styles = StyleSheet.create({root: {flex: 1, padding: 16, gap: 12},
  title: {fontSize: 24, fontWeight: '700'}, label: {fontWeight: '600'},
  row: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'},
  note: {color: '#666'}});

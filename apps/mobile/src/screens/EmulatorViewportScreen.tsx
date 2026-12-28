import React, {useState} from 'react';
import {Button, StyleSheet, Text, View} from 'react-native';
import VirtualGamepad from '../components/VirtualGamepad';
import ShaderPicker from '../components/ShaderPicker';
import SaveSlotGrid from '../components/SaveSlotGrid';

// The viewport surface is rendered by the native core (JSI/TurboModule);
// this screen only hosts controls and sends commands. Until the native
// module is built/registered, it says so plainly.
export default function EmulatorViewportScreen() {
  const [last, setLast] = useState('Core nativo ainda não registrado neste build (ver src/native/).');
  return (<View style={styles.root}>
    <View style={styles.viewport}><Text style={styles.viewportText}>{last}</Text></View>
    <ShaderPicker onSelect={id => setLast(`Shader selecionado: ${id} (aplicado pelo core nativo)`)} />
    <VirtualGamepad onButton={(b, pressed) => setLast(`Botão ${b} ${pressed ? 'pressionado' : 'solto'} → core nativo`)} />
    <SaveSlotGrid onSave={s => setLast(`Salvar slot ${s + 1} → core nativo`)}
                  onLoad={s => setLast(`Carregar slot ${s + 1} → core nativo`)} />
    <Button title="Pausar" onPress={() => setLast('Pausar → core nativo')} />
  </View>);
}
const styles = StyleSheet.create({root: {flex: 1, padding: 12, gap: 12},
  viewport: {aspectRatio: 4 / 3, backgroundColor: '#000', borderRadius: 12,
    alignItems: 'center', justifyContent: 'center', padding: 16},
  viewportText: {color: '#fff', textAlign: 'center'}});

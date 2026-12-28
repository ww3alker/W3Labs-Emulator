import React, {useState} from 'react';
import {Button, StyleSheet, Text, TextInput, View} from 'react-native';
import {api} from '../services/api';
import {useStore} from '../store/useStore';

export default function EmulAIScreen() {
  const {biosStatusFor} = useStore();
  const [text, setText] = useState('');
  const [out, setOut] = useState('');
  const diagnose = async () => {
    try {
      const r = await api.diagnose({system_id: 'ps1', core: 'pcsx-rearmed',
        bios_status: biosStatusFor('ps1') === 'verified' ? 'verified' : 'missing', fps: 60});
      setOut([`Severidade: ${r.severity}`, ...r.findings, ...r.recommendations].join('\n'));
    } catch (e) { setOut(`Backend indisponível: ${String(e)}`); }
  };
  const translate = async () => {
    try {
      const r = await api.ocrTranslate(text);
      setOut(`${r.translated_text}\n(${r.engine}; ${r.note})`);
    } catch (e) { setOut(`Backend indisponível: ${String(e)}`); }
  };
  return (<View style={styles.root}>
    <Text style={styles.title}>EmulAI</Text>
    <Text>Diagnóstico por regras e tradução via adapter local rotulado — sem fingir OCR/IA na nuvem.</Text>
    <Button title="Diagnosticar PS1" onPress={diagnose} />
    <TextInput style={styles.input} value={text} onChangeText={setText}
      placeholder="Texto do OCR no aparelho" multiline />
    <Button title="Traduzir texto" onPress={translate} />
    {out ? <Text style={styles.out}>{out}</Text> : null}
  </View>);
}
const styles = StyleSheet.create({root: {flex: 1, padding: 16, gap: 12},
  title: {fontSize: 24, fontWeight: '700'},
  input: {borderWidth: 1, borderColor: '#ccc', borderRadius: 10, padding: 10, minHeight: 64},
  out: {color: '#222'}});

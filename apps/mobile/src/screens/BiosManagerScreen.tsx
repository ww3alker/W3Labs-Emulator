import React, {useState} from 'react';
import {Button, FlatList, StyleSheet, Text, View} from 'react-native';
import {useStore} from '../store/useStore';
import BiosStatusBadge from '../components/BiosStatusBadge';
import {pickUserFile} from '../services/api';

export default function BiosManagerScreen() {
  const {systems, biosStatusFor} = useStore();
  const [notice, setNotice] = useState('');
  const importBios = async () => {
    const picked = await pickUserFile();
    if (!picked) {
      setNotice('Seletor de documentos ainda não instalado. Importe o dump da SUA BIOS; o app valida só por hash e nunca faz upload do binário.');
    }
  };
  return (<View style={styles.root}>
    <Text style={styles.title}>BIOS (BYOB)</Text>
    <Text>O app não inclui nem baixa BIOS. Importe o dump do seu próprio console; a validação é por hash (md5/sha256) contra o manifesto.</Text>
    <Button title="Importar BIOS" onPress={importBios} />
    {notice ? <Text style={styles.notice}>{notice}</Text> : null}
    <FlatList data={systems} keyExtractor={s => s.system_id}
      renderItem={({item}) => (<View style={styles.card}>
        <Text style={styles.name}>{item.display_name}</Text>
        <BiosStatusBadge status={biosStatusFor(item.system_id)} />
        {item.accepted_files.map(f => (
          <Text key={f.canonical_name} style={styles.file}>
            {f.canonical_name}{f.region ? ` · ${f.region}` : ''}{f.size_bytes ? ` · ${f.size_bytes} bytes` : ''}
          </Text>))}
        {item.hle_warning ? <Text style={styles.warn}>{item.hle_warning}</Text> : null}
      </View>)} />
  </View>);
}
const styles = StyleSheet.create({root: {flex: 1, padding: 16, gap: 10},
  title: {fontSize: 24, fontWeight: '700'}, notice: {color: '#b54708'},
  card: {borderWidth: 1, borderColor: '#ddd', borderRadius: 12, padding: 12, marginTop: 10, gap: 6},
  name: {fontSize: 16, fontWeight: '600'}, file: {color: '#444'}, warn: {color: '#b54708', fontSize: 12}});

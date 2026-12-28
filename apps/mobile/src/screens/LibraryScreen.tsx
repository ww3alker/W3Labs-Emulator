import React, {useState} from 'react';
import {Button, FlatList, StyleSheet, Text, View} from 'react-native';
import {useStore} from '../store/useStore';
import BiosStatusBadge from '../components/BiosStatusBadge';
import {pickUserFile} from '../services/api';

export default function LibraryScreen({onPlay}: {onPlay?: (gameId: string) => void}) {
  const {games, addGame, biosStatusFor} = useStore();
  const [notice, setNotice] = useState('');
  const importGame = async () => {
    const picked = await pickUserFile();
    if (!picked) { setNotice('Seletor de documentos ainda não instalado (ver services/api.ts). Nenhum arquivo foi importado.'); return; }
    addGame({id: picked.uri, title: picked.name, systemId: 'ps1', uri: picked.uri, verified: null});
  };
  return (<View style={styles.root}>
    <Text style={styles.title}>Biblioteca</Text>
    <Text>Importe apenas dumps dos seus próprios jogos (BYOB). Nada é baixado pelo app.</Text>
    <Button title="Importar jogo" onPress={importGame} />
    {notice ? <Text style={styles.notice}>{notice}</Text> : null}
    <FlatList data={games} keyExtractor={g => g.id}
      ListEmptyComponent={<Text style={styles.empty}>Nenhum jogo importado ainda.</Text>}
      renderItem={({item}) => (<View style={styles.card}>
        <Text style={styles.game}>{item.title}</Text>
        <Text>{item.systemId.toUpperCase()}{item.verified === null ? '' : item.verified ? ' · verificado' : ' · não verificado'}</Text>
        <BiosStatusBadge status={biosStatusFor(item.systemId)} />
        <Button title="Jogar" onPress={() => onPlay?.(item.id)} />
      </View>)} />
  </View>);
}
const styles = StyleSheet.create({root: {flex: 1, padding: 16, gap: 10},
  title: {fontSize: 24, fontWeight: '700'}, notice: {color: '#b54708'},
  empty: {color: '#666', marginTop: 16},
  card: {borderWidth: 1, borderColor: '#ddd', borderRadius: 12, padding: 12, marginTop: 10, gap: 6},
  game: {fontSize: 16, fontWeight: '600'}});

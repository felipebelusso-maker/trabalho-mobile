//Felipe Prestes Belusso//
import React, { useState, useEffect } from 'react';
import {
  Text,
  View,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  ActivityIndicator,
  Platform,
  TouchableOpacity,
  Alert,
  Button,
} from 'react-native';

import * as Database from './Services/Database';
import Formulario from './components/Formulario';
import ListaRegistros from './components/ListaRegistros';
import Grafico from './components/Grafico';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';

const fileUri = FileSystem.documentDirectory + 'dados.json';

export default function App() {
  const [registros, setRegistros] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [registroEmEdicao, setRegistroEmEdicao] = useState(null);
  const [ordenacao, setOrdenacao] = useState('recentes');

  useEffect(() => {
    const init = async () => {
      const dados = await Database.carregarDados();
      setRegistros(dados);
      setCarregando(false);
    };
    init();
  }, []);

  useEffect(() => {
    if (!carregando) {
      Database.salvarDados(registros);
    }
  }, [registros, carregando]);

  const handleIniciarEdicao = (registro) => {
    setRegistroEmEdicao(registro);
  };

  const handleCancelarEdicao = () => {
    setRegistroEmEdicao(null);
  };

  const handleSave = (horasJogos, niveis, jogosDiferentes) => {
    const horaJogosNum = parseFloat(String(horasJogos).replace(',', '.'));
    const niveisNum = parseFloat(String(niveis).replace(',', '.'));
    const jogosDiferentesNum = parseFloat(String(jogosDiferentes).replace(',', '.'));
    
    if (isNaN(horaJogosNum) || isNaN(niveisNum) || isNaN(jogosDiferentesNum)) {
      return Alert.alert(
        'Erro',
        'Por favor, insira valores numéricos válidos.'
      );
    }

    if (registroEmEdicao) {
      const registrosAtualizados = registros.map((reg) =>
        reg.id === registroEmEdicao.id
          ? { ...reg, horasJogos: horaJogosNum, niveis: niveisNum, jogosDiferentes: jogosDiferentesNum }
          : reg
      );
      setRegistros(registrosAtualizados);
      Alert.alert('Sucesso!', 'Registro atualizado!');
    } else {
      const novoRegistro = {
        id: new Date().getTime(),
        horasJogos: horaJogosNum,
        niveis: niveisNum,
        jogosDiferentes: jogosDiferentesNum,
      };
      setRegistros([...registros, novoRegistro]);
      Alert.alert('Sucesso!', 'Registro salvo!');
    }
    setRegistroEmEdicao(null);
  };

  const handleDelete = (id) => {
    setRegistros(registros.filter((reg) => reg.id !== id));
  };

  const exportarDados = async () => {
    if (Platform.OS === 'web') {
      const jsonString = JSON.stringify(registros, null, 2);
      if (registros.length === 0) {
        return Alert.alert('Aviso', 'Nenhum dado para exportar.');
      }
      const blob = new Blob([jsonString], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'dados.json';
      a.click();
      URL.revokeObjectURL(url);
    } else {
      const fileInfo = await FileSystem.getInfoAsync(fileUri);
      if (!fileInfo.exists) {
        return Alert.alert('Aviso', 'Nenhum dado para exportar.');
      }
      if (!(await Sharing.isAvailableAsync())) {
        return Alert.alert('Erro', 'Compartilhamento não disponível.');
      }
      await Sharing.shareAsync(fileUri);
    }
  };

  let registrosExibidos = [...registros];
  if (ordenacao === 'maior_horasJogos') {
    registrosExibidos.sort((a, b) => b.horasJogos - a.horasJogos);
  } else if (ordenacao === 'maior_niveis') {
    registrosExibidos.sort((a, b) => b.niveis - a.niveis);
  } else if (ordenacao === 'maior_jogosDiferentes') {
    registrosExibidos.sort((a, b) => b.jogosDiferentes - a.jogosDiferentes);
  } else {
    registrosExibidos.sort((a, b) => b.id - a.id);
  }

  if (carregando) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#FF0004" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView>
        <Text style={styles.titulo}>Minha Vida em Números</Text>
        <Text style={styles.subtituloApp}>App Componentizado</Text>

        <Grafico registros={registrosExibidos} />

        <Formulario
          onSave={handleSave}
          onCancel={handleCancelarEdicao}
          registroEmEdicao={registroEmEdicao}
        />

        <View style={{ flexDirection: 'row', justifyContent: 'center', marginBottom: 10, gap: 10 }}>
          <Button title="Mais Recentes" onPress={() => setOrdenacao('recentes')} color="#002CFF" />
          <Button title="Maior Horas Jogos" onPress={() => setOrdenacao('maior_horasJogos')} color="#FF7E00" />
          <Button title="Maior Níveis" onPress={() => setOrdenacao('maior_niveis')} color="#FFFF00" />
          <Button title="Maior Jogos Diferentes" onPress={() => setOrdenacao('maior_jogosDiferentes')} color="#30C030" />
        </View>

        <ListaRegistros
          registros={registrosExibidos}
          onEdit={handleIniciarEdicao}
          onDelete={handleDelete}
        />

        <View style={styles.card}>
          <Text style={styles.subtitulo}>Exportar "Banco de Dados"</Text>
          <TouchableOpacity
            style={styles.botaoExportar}
            onPress={exportarDados}>
            <Text style={styles.botaoTexto}>Exportar arquivo dados.json</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: Platform.OS === 'android' ? 25 : 0,
    backgroundColor: '#00008B', // Azul escuro (DarkBlue) como fundo principal para tema retro
  },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#00008B' },
  titulo: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginVertical: 20,
    color: '#FFFF00', // Amarelo vibrante
  },
  subtituloApp: {
    textAlign: 'center',
    fontSize: 16,
    color: '#30C030', // Verde limão
    marginTop: -20,
    marginBottom: 20,
    fontStyle: 'italic',
  },
  card: {
    backgroundColor: '#1a1a1a', // Cinza escuro para os cartões
    borderRadius: 8,
    padding: 15,
    marginHorizontal: 15,
    marginBottom: 20,
    elevation: 3,
  },
  subtitulo: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#FF7E00', // Laranja âmbar
  },
  botaoExportar: {
    backgroundColor: '#7A0080', // Roxo
    padding: 15,
    borderRadius: 5,
    alignItems: 'center',
    marginTop: 5,
  },
  botaoTexto: { color: '#FFFF00', fontSize: 16, fontWeight: 'bold' }, // Texto amarelo
});
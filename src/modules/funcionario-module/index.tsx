import React, { useEffect, useState, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import 'react-native-get-random-values';
import { Platform, Alert } from 'react-native';
import * as NavigationBar from 'expo-navigation-bar';
import { Box, VStack, Text, HStack, FlatList, Pressable, Divider } from '@gluestack-ui/themed';
import { FabButtom } from '../../core/components/fab-buttom';
import InputText from '../../core/components/input-text';
import InputPesquisa from '../../core/components/input-pesquisa';
import ButtonSave from '../../core/components/button-save';
import ButtonCancelar from '../../core/components/button-cancelar';
import { Ionicons } from '@expo/vector-icons';
import { v4 as uuidv4 } from 'uuid';
import { getRealm } from '../../database/init-database';
import { Funcionario as FuncionarioSchema } from '../../database/schemas/funcionario';
import { ParticipanteReuniao } from '../../database/schemas/participante-reuniao';
import { showMessage } from 'react-native-flash-message';
import { CORES } from '../../core/theme/cores';

export default function Funcionario() {
  useEffect(() => {
    if (Platform.OS === 'android') {
      NavigationBar.setVisibilityAsync('hidden');
    }
  }, []);

  interface FuncionarioGroup {
    _id: string;
    nome: string;
    matricula: string;
  }

  const [nome, setNome] = useState('');
  const [matricula, setMatricula] = useState('');
  const [modal, setModal] = useState(false);
  const [listGroupFuncionario, setListGroupFuncionario] = useState<FuncionarioGroup[]>([]);
  const [idEditando, setIdEditando] = useState<string | null>(null);
  const [pesquisa, setPesquisa] = useState('');

  function cancelar() {
    setNome('');
    setMatricula('');
    setModal(false);
    setIdEditando(null);
    console.log('cancelar');
  }

  async function Loading() {
    const realm = await getRealm();
    try {
      const funcionarios = realm.objects(FuncionarioSchema);

      const listFuncionario = funcionarios.map((item) => ({
        _id: item._id,
        nome: item.nome,
        matricula: item.matricula,
      }));

      setListGroupFuncionario(listFuncionario);
    } catch (error) {
      console.log('Erro ao carregar funcionários:', error);
    } finally {
      realm.close();
    }
  }

  useFocusEffect(
    useCallback(() => {
      Loading();
    }, [])
  );

  const listaFiltrada = listGroupFuncionario.filter((item) => {
    const termo = pesquisa.trim().toLowerCase();
    if (!termo) return true;

    return (
      item.nome.toLocaleLowerCase().includes(termo) ||
      item.matricula.toLocaleLowerCase().includes(termo)
    );
  });

  async function salvar() {
    const realm = await getRealm();
    try {
      if (nome.trim() && matricula.trim()) {
        const existente = realm
          .objects(FuncionarioSchema)
          .filtered('matricula ==[c] $0', matricula.trim());

        if (existente.length > 0) {
          showMessage({
            message: 'MATRÍCULA JÁ EXISTE',
            description: 'Já existe um funcionário cadastrado com essa matrícula.',
            type: 'warning',
            icon: 'warning',
            duration: 4000,
            animationDuration: 300,
          });
          return;
        }

        realm.write(() => {
          realm.create(FuncionarioSchema, {
            _id: uuidv4(),
            nome: nome.trim(),
            matricula: matricula.trim(),
          });
        });
        console.log('Passsou por aqui');

        showMessage({
          message: 'SUCESSO!',
          description: 'Funcionário cadastrado com sucesso.',
          type: 'success',
          icon: 'success',
          duration: 3000,
          animationDuration: 300,
        });

        setNome('');
        setMatricula('');
        setModal(false);

        const funcionarios = realm.objects(FuncionarioSchema);
        const listFuncionario = funcionarios.map((item) => ({
          _id: item._id,
          nome: item.nome,
          matricula: item.matricula,
        }));
        setListGroupFuncionario(listFuncionario);
      } else {
        showMessage({
          message: 'PREENCHA OS CAMPOS',
          description: 'Nome e matrícula são obrigatórios.',
          type: 'danger',
          icon: 'danger',
          duration: 4000,
          animationDuration: 300,
        });
      }
    } catch (error) {
      console.log('deu erro : ' + error);
      showMessage({
        message: 'NÃO FOI POSSÍVEL CADASTRAR',
        description: 'ERRO NO SISTEMA',
        type: 'danger',
        icon: 'warning',
        duration: 4000,
        animationDuration: 300,
      });
    } finally {
      realm.close();
    }
  }

  function confirmarExclusao(id: string) {
    Alert.alert(
      'Confirmar exclusão',
      'Tem certeza que deseja excluir este funcionário?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Excluir', style: 'destructive', onPress: () => deletar(id) },
      ]
    );
  }

  async function deletar(id: string) {
    const realm = await getRealm();
    try {
      const registro = realm.objectForPrimaryKey(FuncionarioSchema, id);
      const reunioesVinculadas = realm
        .objects(ParticipanteReuniao)
        .filtered('funcionario._id == $0', id);

      if (reunioesVinculadas.length > 0) {
        showMessage({
          message: 'NÃO É POSSÍVEL DELETAR',
          description: `Este funcionário está vinculado a ${reunioesVinculadas.length} reunião(ões).`,
          type: 'warning',
          icon: 'warning',
          duration: 4000,
        });
        return;
      }

      if (registro) {
        realm.write(() => {
          realm.delete(registro);
        });
      }

      setListGroupFuncionario((listaAtual) =>
        listaAtual.filter((item) => item._id !== id)
      );

      showMessage({
        message: 'DELETADO!',
        description: 'Funcionário removido com sucesso.',
        type: 'success',
        icon: 'success',
        duration: 3000,
      });
    } catch (error) {
      console.log('Erro ao deletar:', error);
      showMessage({
        message: 'NÃO FOI POSSÍVEL DELETAR',
        description: 'ERRO NO SISTEMA',
        type: 'danger',
        icon: 'warning',
        duration: 4000,
      });
    } finally {
      realm.close();
    }
  }

  function abrirEdicao(item: FuncionarioGroup) {
    setIdEditando(item._id);
    setNome(item.nome);
    setMatricula(item.matricula);
    setModal(true);
  }

  async function editar() {
    if (!idEditando) {
      return;
    }

    if (!nome.trim() || !matricula.trim()) {
      showMessage({
        message: 'PREENCHA OS CAMPOS',
        description: 'Nome e matrícula são obrigatórios.',
        type: 'danger',
        icon: 'danger',
        duration: 4000,
        animationDuration: 300,
      });
      return;
    }

    const realm = await getRealm();

    try {
      const existente = realm
        .objects(FuncionarioSchema)
        .filtered('matricula ==[c] $0 AND _id != $1', matricula.trim(), idEditando);

      if (existente.length > 0) {
        showMessage({
          message: 'MATRÍCULA JÁ EXISTE',
          description: 'Já existe outro funcionário cadastrado com essa matrícula.',
          type: 'warning',
          icon: 'warning',
          duration: 4000,
          animationDuration: 300,
        });
        return;
      }

      const registro = realm.objectForPrimaryKey(FuncionarioSchema, idEditando);

      if (registro) {
        realm.write(() => {
          registro.nome = nome.trim();
          registro.matricula = matricula.trim();
        });
      }

      setListGroupFuncionario((listaAtual: FuncionarioGroup[]) =>
        listaAtual.map((item) => {
          if (item._id === idEditando) {
            return {
              ...item,
              nome: nome.trim(),
              matricula: matricula.trim(),
            };
          }
          return item;
        })
      );

      showMessage({
        message: 'ATUALIZADO!',
        description: 'Funcionário modificado com sucesso.',
        type: 'success',
        icon: 'success',
        duration: 3000,
        animationDuration: 300,
      });

      setIdEditando(null);
      setNome('');
      setMatricula('');
      setModal(false);
    } catch (error) {
      console.log('Erro ao editar:', error);
      showMessage({
        message: 'NÃO FOI POSSÍVEL EDITAR',
        description: 'ERRO NO SISTEMA',
        type: 'danger',
        icon: 'warning',
        duration: 4000,
        animationDuration: 300,
      });
    } finally {
      realm.close();
    }
  }

  return (
    <Box flex={1} bg={CORES.brancoCurto} justifyContent="center" alignItems="center" pt={56}>
      <Box w="$full" flex={1} px="$4">
        <VStack gap="$4" mb="$4">
          <Text fontSize="$2xl" fontWeight="$bold" color={CORES.textoEscuro}>
            Funcionários
          </Text>

          <InputPesquisa placeholder="Pesquisar por nome ou matrícula" value={pesquisa} onChangeText={setPesquisa} />
        </VStack>

        <FlatList
          data={listaFiltrada}
          keyExtractor={(item) => (item as FuncionarioGroup)._id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 120 }}
          renderItem={({ item }) => {
            const func = item as FuncionarioGroup;

            return (
              <Box bg={CORES.branco} borderRadius={16} borderWidth={1} borderColor={CORES.bordaCard} p="$4" mb="$4" gap="$3" elevation={4}>
                <HStack justifyContent="space-between" alignItems="center">
                  <HStack alignItems="center" gap="$2">
                    <Ionicons name="person-outline" size={20} color={CORES.textoEscuro} />
                    <Text fontSize="$xl" fontWeight="$bold" color={CORES.textoEscuro}>
                      {func.nome}
                    </Text>
                  </HStack>

                  <HStack gap="$1" px="$3" py="$1" borderRadius="$full" bg={CORES.azulBadge} flexShrink={0} alignItems="center">
                    <Ionicons name="card-outline" size={14} color={CORES.azulPrincipal} />
                    <Text fontSize="$xs" fontWeight="$bold" color={CORES.azulPrincipal}>
                      {func.matricula}
                    </Text>
                  </HStack>
                </HStack>

                <Divider bg={CORES.bordaCard} />

                <HStack justifyContent="flex-end" alignItems="center" gap="$2">
                  <Pressable onPress={() => abrirEdicao(func)} w={40} h={40} borderRadius={10} borderWidth={1} borderColor={CORES.bordaCard} justifyContent="center" alignItems="center">
                    <Ionicons name="create-outline" size={20} color={CORES.textoEscuro} />
                  </Pressable>

                  <Pressable onPress={() => confirmarExclusao(func._id)} w={40} h={40} borderRadius={10} borderWidth={1} borderColor={CORES.bordaCard} justifyContent="center" alignItems="center">
                    <Ionicons name="trash-outline" size={20} color={CORES.vermelhoBotao} />
                  </Pressable>
                </HStack>
              </Box>
            );
          }}
        />
      </Box>

      <FabButtom isOpen={modal} onOpen={() => setModal(true)} onClose={() => cancelar()}>
        <Box bg={CORES.branco} pt="$2" pb="$4" px="$1" gap="$5">
          <HStack justifyContent="space-between" alignItems="center">
            <Text fontSize="$2xl" fontWeight="$bold" color={CORES.textoEscuro}>
              {idEditando ? 'Editar funcionário' : 'Novo funcionário'}
            </Text>
          </HStack>

          <VStack gap="$2">
            <HStack alignItems="center" gap="$2">
              <Ionicons name="person-outline" size={20} color={CORES.textoSecundario} />
              <Text fontSize="$md" fontWeight="$bold" color={CORES.textoSecundario}>
                Nome :
              </Text>
            </HStack>

            <InputText placeholder="Nome completo" value={nome} onChangeText={(valor) => setNome(valor)} />
          </VStack>

          <VStack gap="$2">
            <HStack alignItems="center" gap="$2">
              <Ionicons name="card-outline" size={20} color={CORES.textoSecundario} />
              <Text fontSize="$md" fontWeight="$bold" color={CORES.textoSecundario}>
                Matrícula :
              </Text>
            </HStack>

            <InputText placeholder="Ex.: NW1231" value={matricula} onChangeText={(valor) => setMatricula(valor)} />

            <Text fontSize="$sm" color={CORES.textoSecundario} mt="$1">
              Cada matrícula é única.
            </Text>
          </VStack>

          <Divider bg={CORES.bordaCard} />

          <HStack gap={20}>
            <ButtonCancelar onPress={() => cancelar()} />
            <ButtonSave onPress={() => (idEditando ? editar() : salvar())} />
          </HStack>
        </Box>
      </FabButtom>
    </Box>
  );
}
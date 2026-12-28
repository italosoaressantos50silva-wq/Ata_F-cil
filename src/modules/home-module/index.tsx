import React, { useEffect, useState, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import 'react-native-get-random-values';
import { Platform, Alert } from 'react-native';
import * as NavigationBar from 'expo-navigation-bar';
import { Box, VStack, Text, HStack, Switch, FlatList, Pressable, Divider } from '@gluestack-ui/themed';
import { FabButtom } from '../../core/components/fab-buttom';
import InputText from '../../core/components/input-text';
import InputTextDesc from '../../core/components/input-text-descricao';
import { Ionicons } from '@expo/vector-icons';
import { v4 as uuidv4 } from 'uuid';
import ButtonSave from '../../core/components/button-save';
import ButtonCancelar from '../../core/components/button-cancelar';
import { getRealm } from '../../database/init-database';
import { TipoReuniao } from '../../database/schemas/tipo-reuniao';
import { Reuniao } from '../../database/schemas/reuniao';
import { showMessage } from "react-native-flash-message";
import { Item } from 'react-stately';
import { CORES } from '../../core/theme/cores';
import Opcao from './components/switch-opcao';
import InputPesquisa from '../../core/components/input-pesquisa';

export default function Home() {
  useEffect(() => {
    if (Platform.OS === 'android') {
      NavigationBar.setVisibilityAsync('hidden');
    }
  }, []);

  interface TipoGroup {
    _id: string;
    nome: string;
    descricao?: string;
    ativo: boolean;
    assinatura: boolean;
    selfie: boolean;
    foto: boolean;
  }

  const [nome, setNome] = useState('');
  const [desc, setDesc] = useState('');
  const [assinatura, setAssinatura] = useState<boolean>(false);
  const [foto, setFoto] = useState<boolean>(false);
  const [selfie, setSelfie] = useState<boolean>(false);
  const [modal, setModal] = useState(false);
  const [listGroupReuniao, setListGroupReuniao] = useState<TipoGroup[]>([]);
  const [idEditando, setIdEditando] = useState<string | null>(null);
  const [pesquisa, setPesquisa] = useState('');

  function cancelar() {
    setNome('');
    setDesc('');
    setFoto(false);
    setAssinatura(false);
    setSelfie(false);
    setModal(false);
    setIdEditando(null);
    console.log("cancelar");
  }

  async function Loading() {
    const realm = await getRealm();
    try {
      const tipoReuniao = realm.objects(TipoReuniao);

      const listTipoReuniao = tipoReuniao.map((item) => ({
        _id: item._id,
        nome: item.nome,
        descricao: item.descricao,
        ativo: item.ativo,
        assinatura: item.assinatura,
        selfie: item.selfie,
        foto: item.foto,
      }));

      setListGroupReuniao(listTipoReuniao);
    } catch (error) {
      console.log('Erro ao carregar reuniões:', error);
    } finally {
      realm.close();
    }
  }

  useFocusEffect(
    useCallback(() => {
      Loading();
    }, [])
  );

  const listaFiltrada = listGroupReuniao.filter((item) => {
    const termo = pesquisa.trim().toLowerCase();
    if (!termo) return true;

    return item.nome.toLocaleLowerCase().includes(termo);
  });

  async function salvar() {
    const realm = await getRealm();
    try {
      if (nome.trim() && desc.trim()) {
        realm.write(() => {
          realm.create(TipoReuniao, {
            _id: uuidv4(),
            nome: nome,
            descricao: desc,
            ativo: true,
            assinatura: assinatura,
            selfie: selfie,
            foto: foto,
          });
        });

        showMessage({
          message: "SUCESSO!",
          description: "Tipo cadastrado com sucesso.",
          type: 'success',
          icon: 'success',
          duration: 3000,
          animationDuration: 300,
        });

        setNome('');
        setDesc('');
        setFoto(false);
        setAssinatura(false);
        setSelfie(false);
        setModal(false);

        let tipoReuniao = realm.objects(TipoReuniao);

        let listTipoReuniao = tipoReuniao.map((item) => ({
          _id: item._id,
          nome: item.nome,
          descricao: item.descricao,
          ativo: item.ativo,
          assinatura: item.assinatura,
          selfie: item.selfie,
          foto: item.foto,
        }));
        setListGroupReuniao(listTipoReuniao);
      } else if (!desc.trim()) {
        showMessage({
          message: "ADICIONE UMA DESCRIÇÃO",
          description: "Só é possivel cadastra um tipo se ele houver descrição",
          type: 'danger',
          icon: 'danger',
          duration: 4000,
          animationDuration: 300,
        });
      } else {
        showMessage({
          message: "ADICIONE UM NOME",
          description: "Só é possivel cadastra um tipo se ele houver nome",
          type: 'danger',
          icon: 'danger',
          duration: 4000,
          animationDuration: 300,
        });
      }
    } catch (error) {
      console.log("deu erro : " + error);
      showMessage({
        message: "NÃO FOI POSSÍVEL CADASTRAR",
        description: "ERRO NO SISTEMA",
        type: 'danger',
        icon: 'warning',
        duration: 4000,
        animationDuration: 300,
      });
    } finally {
      realm.close();
      console.log("salvar");
    }
  }

  async function alternarAtivo(id: string, novoValor: boolean) {
    const realm = await getRealm();
    try {
      const registro = realm.objectForPrimaryKey(TipoReuniao, id);
      realm.write(() => {
        if (registro) {
          registro.ativo = novoValor;
        }
      });

      setListGroupReuniao((listaAtual) =>
        listaAtual.map((item) =>
          item._id === id ? { ...item, ativo: novoValor } : item
        )
      );
    } catch (error) {
      console.log('Erro ao atualizar ativo:', error);
    } finally {
      realm.close();
    }
  }

  function confirmarExclusao(id: string) {
    Alert.alert(
      'Confirmar exclusão',
      'Tem certeza que deseja excluir este tipo de reunião?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Excluir', style: 'destructive', onPress: () => deletar(id) },
      ]
    );
  }

  async function deletar(id: string) {
    const realm = await getRealm();
    try {
      const registro = realm.objectForPrimaryKey(TipoReuniao, id);
      const reunioesVinculadas = realm.objects(Reuniao).filtered('tipo._id == $0', id);

      if (reunioesVinculadas.length > 0) {
        showMessage({
          message: "NÃO É POSSÍVEL DELETAR",
          description: `Existem ${reunioesVinculadas.length} reunião(ões) vinculada(s) a este tipo.`,
          type: "warning",
          icon: "warning",
          duration: 4000,
        });
        return;
      }

      realm.write(() => {
        realm.delete(registro);
      });

      setListGroupReuniao((listaAtual) =>
        listaAtual.filter((item) => item._id !== id)
      );

      showMessage({
        message: "DELETADO!",
        description: "Tipo de reunião removido com sucesso.",
        type: "success",
        icon: "success",
        duration: 3000,
      });
    } catch (error) {
      console.log("Erro ao deletar:", error);
      showMessage({
        message: "NÃO FOI POSSÍVEL DELETAR",
        description: "ERRO NO SISTEMA",
        type: "danger",
        icon: "warning",
        duration: 4000,
      });
    } finally {
      realm.close();
    }
  }

  function abrirEdicao(item: TipoGroup) {
    setIdEditando(item._id);
    setNome(item.nome);
    setDesc(item.descricao || '');
    setAssinatura(item.assinatura);
    setFoto(item.foto);
    setSelfie(item.selfie);
    setModal(true);
  }

  async function editar() {
    if (!idEditando) {
      return;
    }

    if (!nome.trim() || !desc.trim()) {
      showMessage({
        message: "ADICIONE UM NOME E UMA DESCRIÇÃO",
        description: "Só é possível editar um tipo se ele houver nome",
        type: 'danger',
        icon: 'danger',
        duration: 4000,
        animationDuration: 300,
      });
      return;
    }

    const realm = await getRealm();

    try {
      const registro = realm.objectForPrimaryKey(TipoReuniao, idEditando);

      if (registro) {
        realm.write(() => {
          registro.nome = nome;
          registro.descricao = desc;
          registro.assinatura = assinatura;
          registro.selfie = selfie;
          registro.foto = foto;
        });
      }

      setListGroupReuniao((listaAtual: TipoGroup[]) => {
        return listaAtual.map((item) => {
          if (item._id === idEditando) {
            return {
              ...item,
              nome: nome,
              descricao: desc,
              assinatura: assinatura,
              selfie: selfie,
              foto: foto,
            };
          }
          return item;
        });
      });

      showMessage({
        message: "ATUALIZADO!",
        description: "Tipo de reunião modificado com sucesso.",
        type: 'success',
        icon: 'success',
        duration: 3000,
        animationDuration: 300,
      });

      setIdEditando(null);
      setNome('');
      setDesc('');
      setFoto(false);
      setAssinatura(false);
      setSelfie(false);
      setModal(false);
    } catch (error) {
      console.log("Erro ao editar:", error);
      showMessage({
        message: "NÃO FOI POSSÍVEL EDITAR",
        description: "ERRO NO SISTEMA",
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
            Tipos de reunião
          </Text>

          <InputPesquisa placeholder="Pesquisar pelo nome" value={pesquisa} onChangeText={setPesquisa} />
        </VStack>

        <FlatList
          data={listaFiltrada}
          keyExtractor={(item) => (item as TipoGroup)._id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 120 }}
          renderItem={({ item }) => {
            const reuniao = item as TipoGroup;

            return (
              <Box bg={CORES.branco} borderRadius={16} borderWidth={1} borderColor={CORES.bordaCard} p="$4" mb="$4" gap="$3" elevation={4}>
                <HStack justifyContent="space-between">
                  <Text fontSize="$xl" fontWeight="$bold" color={CORES.textoEscuro}>
                    {reuniao.nome}
                  </Text>

                  <HStack gap="$1" px="$3" py="$1" borderRadius="$full" bg={reuniao.ativo ? CORES.verdeAtivoFundo : CORES.cinzaFundoInativo} flexShrink={0}>
                    <Ionicons name={reuniao.ativo ? 'checkmark' : 'power'} size={14} color={reuniao.ativo ? CORES.verdeAtivo : CORES.textoSecundario} />
                    <Text fontSize="$xs" fontWeight="$bold" color={reuniao.ativo ? CORES.verdeAtivo : CORES.textoSecundario}>
                      {reuniao.ativo ? 'Ativo' : 'Inativo'}
                    </Text>
                  </HStack>
                </HStack>

                <Text fontSize="$md" color={CORES.textoSecundario} lineHeight={22}>
                  {reuniao.descricao}
                </Text>

                <HStack flexWrap="wrap" gap="$2">
                  <HStack alignItems="center" gap="$1" px="$3" py="$1" borderRadius="$full" bg={reuniao.assinatura ? CORES.azulBadge : CORES.cinzaFundoTag}>
                    <Ionicons name={reuniao.assinatura ? 'analytics-outline' : 'close'} size={15} color={reuniao.assinatura ? CORES.azulPrincipal : CORES.textoDesabilitado} />
                    <Text fontSize="$xs" fontWeight="$semibold" color={reuniao.assinatura ? CORES.azulPrincipal : CORES.textoDesabilitado}>
                      Assinatura
                    </Text>
                  </HStack>

                  <HStack alignItems="center" gap="$1" px="$3" py="$1" borderRadius="$full" bg={reuniao.foto ? CORES.azulBadge : CORES.cinzaFundoTag}>
                    <Ionicons name={reuniao.foto ? 'camera-outline' : 'close'} size={15} color={reuniao.foto ? CORES.azulPrincipal : CORES.textoDesabilitado} />
                    <Text fontSize="$xs" fontWeight="$semibold" color={reuniao.foto ? CORES.azulPrincipal : CORES.textoDesabilitado}>
                      Foto
                    </Text>
                  </HStack>

                  <HStack alignItems="center" gap="$1" px="$3" py="$1" borderRadius="$full" bg={reuniao.selfie ? CORES.azulBadge : CORES.cinzaFundoTag}>
                    <Ionicons name={reuniao.selfie ? 'happy-outline' : 'close'} size={15} color={reuniao.selfie ? CORES.azulPrincipal : CORES.textoDesabilitado} />
                    <Text fontSize="$xs" fontWeight="$semibold" color={reuniao.selfie ? CORES.azulPrincipal : CORES.textoDesabilitado}>
                      Selfie
                    </Text>
                  </HStack>
                </HStack>

                <Divider bg={CORES.bordaCard} />

                <HStack justifyContent="space-between" alignItems="center">
                  <HStack alignItems="center" gap="$2">
                    <Switch size="lg" value={reuniao.ativo} trackColor={{ false: CORES.borda, true: CORES.azulPrincipal }} thumbColor={CORES.branco} onValueChange={(novoValor) => alternarAtivo(reuniao._id, novoValor)} />
                  </HStack>

                  <HStack gap="$2">
                    <Box w={40} h={40} borderRadius={10} borderWidth={1} borderColor={CORES.bordaCard} justifyContent="center" alignItems="center">
                      <Pressable onPress={() => { abrirEdicao(reuniao); }}>
                        <Ionicons name="create-outline" size={20} color={CORES.textoEscuro} />
                      </Pressable>
                    </Box>

                    <Pressable onPress={() => confirmarExclusao(reuniao._id)} w={40} h={40} borderRadius={10} borderWidth={1} borderColor={CORES.bordaCard} justifyContent="center" alignItems="center">
                      <Ionicons name="trash-outline" size={20} color={CORES.vermelhoBotao} />
                    </Pressable>
                  </HStack>
                </HStack>
              </Box>
            );
          }}
        />
      </Box>

      <FabButtom isOpen={modal} onOpen={() => { setModal(true); }} onClose={() => { setModal(false); }}>
        <Text color={CORES.preto} size="3xl" fontWeight={'bold'} letterSpacing={2}>
          Novo tipo:
        </Text>

        <Box gap={7}>
          <Text padding={2} fontSize="$md" fontWeight="$bold" color={CORES.textoSecundario}>Nome :</Text>
          <InputText placeholder='DSS' value={nome} onChangeText={(nome) => setNome(nome)} maxLength={15} />
        </Box>

        <Box gap={7}>
          <Text padding={2} fontSize="$md" fontWeight="$bold" color={CORES.textoSecundario}>Descrição :</Text>
          <InputTextDesc value={desc} onChangeText={(value) => { setDesc(value); }} />
        </Box>

        <Opcao icone="create-outline" label="Assinatura obrigatória" valor={assinatura} onChange={setAssinatura} />
        <Opcao icone="camera-outline" label="Foto obrigatória" valor={foto} onChange={setFoto} />
        <Opcao icone="happy-outline" label="Selfie obrigatória" valor={selfie} onChange={setSelfie} />

        <Divider height={7} />

        <HStack gap={20}>
          <ButtonCancelar onPress={() => { cancelar(); }} />
          <ButtonSave onPress={() => { idEditando ? editar() : salvar(); }} />
        </HStack>
      </FabButtom>
    </Box>
  );
}
import React, { useState, useEffect } from 'react';
import { Alert, ScrollView } from 'react-native';
import { Box, VStack, HStack, Text, Pressable, Button, ButtonText, Image, Select, SelectTrigger, SelectInput, SelectIcon, SelectPortal, SelectBackdrop, SelectContent, SelectDragIndicatorWrapper, SelectDragIndicator, SelectItem, ChevronDownIcon } from '@gluestack-ui/themed';
import { Ionicons } from '@expo/vector-icons';
import InputTextDesc from '../../../core/components/input-text-descricao';
import BackButton from '../../../core/components/back-button';
import { useNavigation, useRoute, RouteProp, ParamListBase } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { getRealm } from '../../../database/init-database';
import { TipoReuniao } from '../../../database/schemas/tipo-reuniao';
import { Funcionario } from '../../../database/schemas/funcionario';
import { Reuniao } from '../../../database/schemas/reuniao';
import { ParticipanteReuniao } from '../../../database/schemas/participante-reuniao';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { CORES } from '../../../core/theme/cores';

interface ParametrosRota {
  reuniaoId: string;
}

interface TipoReuniaoItem {
  _id: string;
  nome: string;
  descricao: string;
  ativo: boolean;
  assinatura: boolean;
  selfie: boolean;
  foto: boolean;
}

interface FuncionarioItem {
  _id: string;
  nome: string;
  matricula: string;
}

interface ParticipanteItem {
  funcionario: FuncionarioItem;
  assinatura: string | null;
  selfie: string | null;
}

export default function DetalhesReuniao() {

  const navegacao = useNavigation<NativeStackNavigationProp<ParamListBase>>();
  const rota = useRoute<RouteProp<{ params: ParametrosRota }, 'params'>>();
  const idReuniao = rota.params.reuniaoId;

  const [listaTiposReuniao, setListaTiposReuniao] = useState<TipoReuniaoItem[]>([]);
  const [tipoReuniaoSelecionado, setTipoReuniaoSelecionado] = useState<TipoReuniaoItem | null>(null);
  const [listaFuncionarios, setListaFuncionarios] = useState<FuncionarioItem[]>([]);
  const [listaParticipantes, setListaParticipantes] = useState<ParticipanteItem[]>([]);
  const [fotoReuniao, setFotoReuniao] = useState<string | null>(null);
  const [descricao, setDescricao] = useState('');
  const [observacoes, setObservacoes] = useState('');
  const [ata, setAta] = useState('');
  const [resumo, setResumo] = useState('');
  const [dataInicio, setDataInicio] = useState<Date>(new Date());
  const [dataFim, setDataFim] = useState<Date | null>(null);
  const [usuarioCadastro, setUsuarioCadastro] = useState('Usuário Logado');
  const [dataInsercao, setDataInsercao] = useState<Date>(new Date());
  const [seletorDataHora, setSeletorDataHora] = useState<{ campo: 'inicio' | 'fim'; mode: 'date' | 'time' } | null>(null);

  useEffect(() => {

    async function carregarReuniao() {
      const realm = await getRealm();

      const tiposAtivos: TipoReuniaoItem[] = Array.from(realm.objects(TipoReuniao).filtered('ativo == true')).map((tipo) => ({
        _id: tipo._id,
        nome: tipo.nome,
        descricao: tipo.descricao,
        ativo: tipo.ativo,
        assinatura: tipo.assinatura,
        selfie: tipo.selfie,
        foto: tipo.foto,
      }));

      setListaFuncionarios(Array.from(realm.objects(Funcionario)).map((funcionario) => ({
        _id: funcionario._id,
        nome: funcionario.nome,
        matricula: funcionario.matricula,
      })));

      const reuniaoEncontrada = realm.objectForPrimaryKey(Reuniao, idReuniao);

      if (!reuniaoEncontrada) {
        Alert.alert('Erro', 'Reunião não encontrada.');
        navegacao.goBack();
        return;
      }

      if (reuniaoEncontrada.tipo && !tiposAtivos.some((tipo) => tipo._id === reuniaoEncontrada.tipo?._id)) {
        tiposAtivos.unshift({
          _id: reuniaoEncontrada.tipo._id,
          nome: reuniaoEncontrada.tipo.nome,
          descricao: reuniaoEncontrada.tipo.descricao,
          ativo: reuniaoEncontrada.tipo.ativo,
          assinatura: reuniaoEncontrada.tipo.assinatura,
          selfie: reuniaoEncontrada.tipo.selfie,
          foto: reuniaoEncontrada.tipo.foto,
        });
      }

      setListaTiposReuniao(tiposAtivos);

      setTipoReuniaoSelecionado(reuniaoEncontrada.tipo ? {
        _id: reuniaoEncontrada.tipo._id,
        nome: reuniaoEncontrada.tipo.nome,
        descricao: reuniaoEncontrada.tipo.descricao,
        ativo: reuniaoEncontrada.tipo.ativo,
        assinatura: reuniaoEncontrada.tipo.assinatura,
        selfie: reuniaoEncontrada.tipo.selfie,
        foto: reuniaoEncontrada.tipo.foto,
      } : null);

      setDataInicio(reuniaoEncontrada.date_init);
      setDataFim(reuniaoEncontrada.date_end ?? null);
      setDescricao(reuniaoEncontrada.descricao ?? '');
      setObservacoes(reuniaoEncontrada.observacoes ?? '');
      setAta(reuniaoEncontrada.ata ?? '');
      setResumo(reuniaoEncontrada.resumo ?? '');
      setUsuarioCadastro(reuniaoEncontrada.usuario_cadastro ?? 'Usuário Logado');
      setDataInsercao(reuniaoEncontrada.data_insercao ?? reuniaoEncontrada.date_init);

      const participantesSalvos = Array.from(realm.objects(ParticipanteReuniao).filtered('reuniao._id == $0', idReuniao));

      setFotoReuniao(participantesSalvos.find((participante) => Boolean(participante.foto))?.foto ?? null);

      setListaParticipantes(participantesSalvos.filter((participante) => Boolean(participante.funcionario)).map((participante) => ({
        funcionario: {
          _id: participante.funcionario!._id,
          nome: participante.funcionario!.nome,
          matricula: participante.funcionario!.matricula,
        },
        assinatura: participante.assinatura ?? null,
        selfie: participante.selfie ?? null,
      })));
    }

    carregarReuniao();
  }, [idReuniao, navegacao]);

  function formatarDataHora(data: Date): string {
    return `${String(data.getDate()).padStart(2, '0')}/${String(data.getMonth() + 1).padStart(2, '0')}/${data.getFullYear()} ${String(data.getHours()).padStart(2, '0')}:${String(data.getMinutes()).padStart(2, '0')}`;
  }

  function formatarDataCurta(data: Date): string {
    return `${String(data.getDate()).padStart(2, '0')}/${String(data.getMonth() + 1).padStart(2, '0')}/${data.getFullYear()}`;
  }

  function selecionarDataHora(evento: DateTimePickerEvent, dataSelecionada?: Date) {

    if (!seletorDataHora) return;

    const { campo, mode } = seletorDataHora;

    if (evento.type === 'dismissed' || !dataSelecionada) { setSeletorDataHora(null); return; }
    if (campo === 'inicio') setDataInicio(dataSelecionada); else setDataFim(dataSelecionada);
    if (mode === 'date') setSeletorDataHora({ campo, mode: 'time' }); else setSeletorDataHora(null);

  }

  function selecionarTipoReuniao(idTipo: string) {

    setTipoReuniaoSelecionado(listaTiposReuniao.find((tipo) => tipo._id === idTipo) ?? null);

  }

  function adicionarParticipante(idFuncionario: string) {

    if (listaParticipantes.some((participante) => participante.funcionario._id === idFuncionario)) return;
    const funcionarioEncontrado = listaFuncionarios.find((funcionario) => funcionario._id === idFuncionario);

    if (!funcionarioEncontrado) return;

    setListaParticipantes((listaAnterior) => [...listaAnterior, { funcionario: funcionarioEncontrado, assinatura: null, selfie: null }]);

  }

  function removerParticipante(idFuncionario: string) {

    setListaParticipantes((listaAnterior) => listaAnterior.filter((participante) => participante.funcionario._id !== idFuncionario));

  }

  function validarEdicao(): boolean {

    if (!tipoReuniaoSelecionado) {

      Alert.alert('Atenção', 'Selecione o tipo de reunião.');
      return false;

    }

    if (listaParticipantes.length === 0) {

      Alert.alert('Atenção', 'Adicione pelo menos um participante.');
      return false;

    }

    const dataAtual = new Date();

    if (dataInicio > dataAtual || (dataFim && dataFim > dataAtual)) {

      Alert.alert('Data inválida', 'As datas de início e fim não podem estar no futuro.');
      return false;

    }

    if (dataFim && dataFim < dataInicio) {

      Alert.alert('Data inválida', 'A data de fim não pode ser anterior à data de início.');
      return false;

    }

    return true;
  }

  async function atualizarReuniao() {

    if (!validarEdicao() || !tipoReuniaoSelecionado) return;

    const realm = await getRealm();
    const reuniaoBanco = realm.objectForPrimaryKey(Reuniao, idReuniao);
    const tipoBanco = realm.objectForPrimaryKey(TipoReuniao, tipoReuniaoSelecionado._id);

    if (!reuniaoBanco || !tipoBanco) return;

    realm.write(() => {

      reuniaoBanco.tipo = tipoBanco;
      reuniaoBanco.date_init = dataInicio;
      reuniaoBanco.date_end = dataFim ?? undefined;
      reuniaoBanco.descricao = descricao.trim() || undefined;
      reuniaoBanco.observacoes = observacoes.trim() || undefined;
      reuniaoBanco.ata = ata.trim() || undefined;

      realm.delete(realm.objects(ParticipanteReuniao).filtered('reuniao._id == $0', idReuniao));

      listaParticipantes.forEach((participante, indice) => {

        const funcionarioBanco = realm.objectForPrimaryKey(Funcionario, participante.funcionario._id);

        if (!funcionarioBanco) return;

        realm.create(ParticipanteReuniao, {
          _id: `${idReuniao}-${indice}-${Date.now()}`,
          reuniao: reuniaoBanco,
          funcionario: funcionarioBanco,
          assinatura: participante.assinatura ?? undefined,
          foto: fotoReuniao ?? undefined,
          selfie: participante.selfie ?? undefined,
        });

      });

    });

    Alert.alert('Sucesso', 'Alterações salvas com sucesso!');
    navegacao.goBack();
  }

  function confirmarExclusao() {

    Alert.alert('Excluir reunião', 'Tem certeza que deseja excluir esta reunião? Essa ação não pode ser desfeita.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: async () => {

          const realm = await getRealm();
          const reuniaoBanco = realm.objectForPrimaryKey(Reuniao, idReuniao);

          if (!reuniaoBanco) return;

          realm.write(() => {
            realm.delete(realm.objects(ParticipanteReuniao).filtered('reuniao._id == $0', idReuniao));
            realm.delete(reuniaoBanco);
          });

          Alert.alert('Sucesso', 'Reunião excluída.');
          navegacao.goBack();
        },
      },
    ]);

  }

  return (
    <Box flex={1} bg={CORES.fundo} pt={56}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40 }}>
        <HStack alignItems="center" mb="$6" gap="$6">
          <BackButton onPress={() => navegacao.goBack()} />
          <VStack flex={1}>
            <Text fontSize="$2xl" fontWeight="$bold" color={CORES.textoEscuro} lineHeight={28}>Detalhes da reunião</Text>
            <Text fontSize="$sm" color={CORES.textoSecundario} lineHeight={18}>Cadastrada por {usuarioCadastro} em {formatarDataCurta(dataInsercao)}</Text>
          </VStack>
        </HStack>

        <VStack gap="$5">
          <VStack gap="$2">
            <HStack alignItems="center" gap="$2">
              <Ionicons name="pricetag-outline" size={16} color={CORES.textoSecundario} />
              <Text fontSize="$sm" fontWeight="$bold" color={CORES.textoSecundario}>
                Tipo de reunião
              </Text>
            </HStack>

            <Select selectedValue={tipoReuniaoSelecionado?.nome ?? ''} onValueChange={selecionarTipoReuniao}>
              <SelectTrigger variant="outline" h={52} borderRadius={14} borderWidth={1} borderColor={CORES.borda} bg={CORES.branco} px="$3">
                <SelectInput placeholder="Selecione o tipo" placeholderTextColor={CORES.textoEscuro} color={CORES.textoEscuro} fontSize="$md" />
                <SelectIcon mr="$1" as={ChevronDownIcon} color={CORES.textoSecundario} />
              </SelectTrigger>

              <SelectPortal>
                <SelectBackdrop />
                <SelectContent>
                  <SelectDragIndicatorWrapper><SelectDragIndicator /></SelectDragIndicatorWrapper>
                  {listaTiposReuniao.map((tipo) =>
                    <SelectItem key={tipo._id} label={tipo.nome} value={tipo._id} />)}
                </SelectContent>
              </SelectPortal>
            </Select>
          </VStack>

          <VStack gap="$2">
            <HStack alignItems="center" gap="$2">
              <Ionicons name="image-outline" size={16} color={CORES.textoSecundario} />
              <Text fontSize="$sm" fontWeight="$bold" color={CORES.textoSecundario}>
                Foto da reunião
              </Text>
            </HStack>

            {fotoReuniao ? (
              <Image source={{ uri: fotoReuniao }} alt="Foto da reunião" w="$full" h={160} borderRadius={12} resizeMode="cover" />
            ) : (
              <Text fontSize="$sm" color={CORES.textoSecundario}>Nenhuma foto registrada.</Text>
            )}
          </VStack>

          <VStack gap="$2">
            <HStack alignItems="center" gap="$2">
              <Ionicons name="people-outline" size={16} color={CORES.textoSecundario} />
              <Text fontSize="$sm" fontWeight="$bold" color={CORES.textoSecundario}>
                Participantes ({listaParticipantes.length})
              </Text>
            </HStack>

            <Select key={listaParticipantes.length} selectedValue="" onValueChange={adicionarParticipante}>
              <SelectTrigger variant="outline" h={52} borderRadius={14} borderWidth={1} borderColor={CORES.borda} bg={CORES.branco} px="$3">
                <SelectInput placeholder="Adicionar funcionário" placeholderTextColor={CORES.textoEscuro} color={CORES.textoEscuro} fontSize="$md" />
                <SelectIcon mr="$1" as={ChevronDownIcon} color={CORES.textoSecundario} />
              </SelectTrigger>

              <SelectPortal>
                <SelectBackdrop />
                <SelectContent>
                  <SelectDragIndicatorWrapper><SelectDragIndicator /></SelectDragIndicatorWrapper>
                  {listaFuncionarios.filter((funcionario) => !listaParticipantes.some((participante) => participante.funcionario._id === funcionario._id)).map((funcionario) =>
                    <SelectItem key={funcionario._id} label={`${funcionario.nome} (${funcionario.matricula})`} value={funcionario._id} />)}
                </SelectContent>
              </SelectPortal>
            </Select>

            {listaParticipantes.map((participante) => (
              <VStack key={participante.funcionario._id} bg={CORES.branco} p="$3" borderRadius={14} borderWidth={1} borderColor={CORES.borda} gap="$2">
                <HStack justifyContent="space-between" alignItems="center">
                  <VStack>
                    <Text fontSize="$md" fontWeight="$bold" color={CORES.textoEscuro}>{participante.funcionario.nome}</Text>
                    <Text fontSize="$xs" color={CORES.textoSecundario}>Matrícula {participante.funcionario.matricula}</Text>
                  </VStack>
                  <Pressable onPress={() => removerParticipante(participante.funcionario._id)}>
                    <Ionicons name="trash-outline" size={18} color={CORES.vermelho} />
                  </Pressable>
                </HStack>

                {(participante.selfie || participante.assinatura) && (
                  <HStack gap="$2" mt="$1">
                    {participante.selfie && <Image source={{ uri: participante.selfie }} alt="Selfie" w={64} h={64} borderRadius={8} resizeMode="cover" />}

                    {participante.assinatura && <Image source={{ uri: participante.assinatura }} alt="Assinatura" flex={1} h={64} borderRadius={8} bg={CORES.fundo} resizeMode="contain" />}
                  </HStack>
                )}
              </VStack>
            ))}
          </VStack>

          <VStack gap="$2">
            <HStack alignItems="center" gap="$2">
              <Ionicons name="calendar-outline" size={16} color={CORES.textoSecundario} />
              <Text fontSize="$sm" fontWeight="$bold" color={CORES.textoSecundario}>
                Início
              </Text>
            </HStack>

            <Pressable h={52} borderRadius={14} borderWidth={1} borderColor={CORES.borda} bg={CORES.branco} justifyContent="center" px="$4" onPress={() => setSeletorDataHora({ campo: 'inicio', mode: 'date' })}>
              <Text fontSize="$md" color={CORES.textoEscuro}>
                {formatarDataHora(dataInicio)}
              </Text>
            </Pressable>
          </VStack>

          <VStack gap="$2">
            <HStack alignItems="center" gap="$2">
              <Ionicons name="calendar-outline" size={16} color={CORES.textoSecundario} />
              <Text fontSize="$sm" fontWeight="$bold" color={CORES.textoSecundario}>
                Fim
              </Text>
            </HStack>

            <Pressable h={52} borderRadius={14} borderWidth={1} borderColor={CORES.borda} bg={CORES.branco} justifyContent="center" px="$4" onPress={() => setSeletorDataHora({ campo: 'fim', mode: 'date' })}>
              <Text fontSize="$md" color={dataFim ? CORES.textoEscuro : CORES.amareloTexto}>
                {dataFim ? formatarDataHora(dataFim) : 'Em andamento (toque para definir)'}
              </Text>
            </Pressable>
          </VStack>

          {seletorDataHora && <DateTimePicker value={seletorDataHora.campo === 'inicio' ? dataInicio : dataFim ?? new Date()} mode={seletorDataHora.mode} is24Hour={true} maximumDate={new Date()} onChange={selecionarDataHora} />}

          <VStack gap="$2">
            <HStack alignItems="center" gap="$2">
              <Ionicons name="reorder-three-outline" size={18} color={CORES.textoSecundario} />
              <Text fontSize="$sm" fontWeight="$bold" color={CORES.textoSecundario}>
                Descrição
              </Text>
            </HStack>
            <InputTextDesc placeholder="Ex.: DDS - trabalho em altura" value={descricao} onChangeText={setDescricao} />
          </VStack>

          <VStack gap="$2">
            <HStack alignItems="center" gap="$2">
              <Ionicons name="document-text-outline" size={16} color={CORES.textoSecundario} />
              <Text fontSize="$sm" fontWeight="$bold" color={CORES.textoSecundario}>
                Observações
              </Text>
            </HStack>
            <InputTextDesc placeholder="Opcional" value={observacoes} onChangeText={setObservacoes} />
          </VStack>

          <VStack gap="$2">
            <HStack alignItems="center" gap="$2">
              <Ionicons name="reader-outline" size={16} color={CORES.textoSecundario} />
              <Text fontSize="$sm" fontWeight="$bold" color={CORES.textoSecundario}>
                Ata
              </Text>
            </HStack>
            <InputTextDesc placeholder="Opcional - resumo ou pauta da reunião" value={ata} onChangeText={setAta} />
          </VStack>

          <VStack gap="$2">
            <HStack alignItems="center" gap="$2">
              <Ionicons name="sparkles-outline" size={16} color={CORES.azulPrincipal} />
              <Text fontSize="$sm" fontWeight="$bold" color={CORES.textoSecundario}>
                Resumo (somente leitura)
              </Text>
            </HStack>
            <Box bg={CORES.branco} borderRadius={14} borderWidth={1} borderColor={CORES.borda} p="$4">
              <Text fontSize="$sm" color={resumo ? CORES.textoEscuro : CORES.textoSecundario}>
                {resumo || 'Nenhum resumo gerado para esta reunião.'}
              </Text>
            </Box>
          </VStack>

          <Button h={56} mt="$3" borderRadius={16} bg={CORES.azulPrincipal} justifyContent="center" alignItems="center" gap="$2" onPress={atualizarReuniao}>
            <Ionicons name="checkmark" size={20} color={CORES.branco} />
            <ButtonText fontSize="$md" fontWeight="$bold" color={CORES.branco}>
              Salvar alterações
            </ButtonText>
          </Button>

          <Button h={52} borderRadius={14} bg={CORES.vermelhoFundo} justifyContent="center" alignItems="center" gap="$2" onPress={confirmarExclusao}>
            <Ionicons name="trash-outline" size={18} color={CORES.vermelhoBotao} />
            <ButtonText fontSize="$md" fontWeight="$bold" color={CORES.vermelhoBotao}>
              Excluir reunião
            </ButtonText>
          </Button>
        </VStack>
      </ScrollView>
    </Box>
  );
}
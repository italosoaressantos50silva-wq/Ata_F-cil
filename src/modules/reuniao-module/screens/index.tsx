import React, { useEffect, useState, useCallback } from 'react';
import 'react-native-get-random-values';
import { Platform, FlatList } from 'react-native';
import * as NavigationBar from 'expo-navigation-bar';
import { Box, VStack, HStack, Text, Pressable, Button, ButtonText, Modal, ModalBackdrop, ModalContent, ModalHeader, ModalBody, ModalFooter, ModalCloseButton, Select, SelectTrigger, SelectInput, SelectIcon, SelectPortal, SelectBackdrop, SelectContent, SelectDragIndicatorWrapper, SelectDragIndicator, SelectItem, ChevronDownIcon } from '@gluestack-ui/themed';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useNavigation, useFocusEffect, ParamListBase } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import ButtomAdd from '../components/adicionar-buttom';
import { getRealm } from '../../../database/init-database';
import { Reuniao as ReuniaoSchema } from '../../../database/schemas/reuniao';
import { ParticipanteReuniao } from '../../../database/schemas/participante-reuniao';
import { TipoReuniao } from '../../../database/schemas/tipo-reuniao';
import { CORES } from '../../../core/theme/cores';

interface OpcaoTipoFiltro {
  _id: string;
  nome: string;
}

interface CartaoReuniao {
  _id: string;
  idTipo: string;
  nomeTipo: string;
  dataInicio: Date;
  dataFim: Date | null;
  descricao: string | null;
  resumo: string | null;
  observacoes: string | null;
  usuarioCadastro: string;
  dataInsercao: Date;
  quantidadeParticipantes: number;
  nomesParticipantes: string[];
  coletaCompleta: boolean;
}

export default function Reuniao() {

  const navegacao = useNavigation<NativeStackNavigationProp<ParamListBase>>();
  const [listaReunioes, setListaReunioes] = useState<CartaoReuniao[]>([]);
  const [listaTipos, setListaTipos] = useState<OpcaoTipoFiltro[]>([]);
  const [modalFiltroAberto, setModalFiltroAberto] = useState(false);
  const [idTipoFiltrado, setIdTipoFiltrado] = useState<string>('');
  const [dataInicioFiltro, setDataInicioFiltro] = useState<Date | null>(null);
  const [dataFimFiltro, setDataFimFiltro] = useState<Date | null>(null);
  const [campoSeletorData, setCampoSeletorData] = useState<'inicio' | 'fim' | null>(null);

  useEffect(() => {

    if (Platform.OS === 'android') {
      NavigationBar.setVisibilityAsync('hidden');
    }

  }, []);

  const carregarReunioes = useCallback(async () => {

    const realm = await getRealm();
    const tiposBanco = Array.from(realm.objects(TipoReuniao));

    setListaTipos(tiposBanco.map((tipo) => ({ _id: tipo._id, nome: tipo.nome })));

    const reunioesBanco = Array.from(realm.objects(ReuniaoSchema).sorted('date_init', true));
    const participantesBanco = Array.from(realm.objects(ParticipanteReuniao));

    const reunioesFormatadas: CartaoReuniao[] = reunioesBanco.map((reuniao) => {

      const participantesDaReuniao = participantesBanco.filter((participante) => participante.reuniao?._id === reuniao._id);
      const exigeAssinatura = Boolean(reuniao.tipo?.assinatura);
      const exigeFoto = Boolean(reuniao.tipo?.foto);
      const exigeSelfie = Boolean(reuniao.tipo?.selfie);

      const coletaCompleta = participantesDaReuniao.length > 0 && participantesDaReuniao.every((participante) => (!exigeAssinatura || Boolean(participante.assinatura)) && (!exigeFoto || Boolean(participante.foto)) && (!exigeSelfie || Boolean(participante.selfie)));

      const nomesParticipantes = participantesDaReuniao
        .map((participante) => participante.funcionario?.nome)
        .filter((nome): nome is string => Boolean(nome));

      return {
        _id: reuniao._id,
        idTipo: reuniao.tipo?._id ?? '',
        nomeTipo: reuniao.tipo?.nome ?? 'Sem tipo',
        dataInicio: reuniao.date_init,
        dataFim: reuniao.date_end ?? null,
        descricao: reuniao.descricao ?? null,
        observacoes: reuniao.observacoes ?? null,
        resumo: reuniao.resumo ?? null,
        usuarioCadastro: reuniao.usuario_cadastro ?? 'Usuário Logado',
        dataInsercao: reuniao.data_insercao ?? reuniao.date_init,
        quantidadeParticipantes: participantesDaReuniao.length,
        nomesParticipantes,
        coletaCompleta,
      };
    });

    setListaReunioes(reunioesFormatadas);

  }, []);

  useFocusEffect(
    useCallback(() => { carregarReunioes(); }, [carregarReunioes])
  );

  function formatarDataHora(data: Date): string {

    const dia = String(data.getDate()).padStart(2, '0');
    const mes = String(data.getMonth() + 1).padStart(2, '0');
    const ano = data.getFullYear();
    const hora = String(data.getHours()).padStart(2, '0');
    const minuto = String(data.getMinutes()).padStart(2, '0');

    return `${dia}/${mes}/${ano} ${hora}:${minuto}`;
  }

  function formatarDataCurta(data: Date): string {

    const dia = String(data.getDate()).padStart(2, '0');
    const mes = String(data.getMonth() + 1).padStart(2, '0');
    const ano = data.getFullYear();

    return `${dia}/${mes}/${ano}`;
  }

  function selecionarDataFiltro(evento: DateTimePickerEvent, dataSelecionada?: Date) {

    const campoAtual = campoSeletorData;
    setCampoSeletorData(null);

    if (evento.type === 'dismissed' || !dataSelecionada || !campoAtual) return;

    if (campoAtual === 'inicio') {

      const inicioDoDia = new Date(dataSelecionada);
      inicioDoDia.setHours(0, 0, 0, 0);
      setDataInicioFiltro(inicioDoDia);

    } 
    else {

      const fimDoDia = new Date(dataSelecionada);
      fimDoDia.setHours(23, 59, 59, 999);
      setDataFimFiltro(fimDoDia);

    }
  }

  function limparFiltros() {

    setIdTipoFiltrado('');
    setDataInicioFiltro(null);
    setDataFimFiltro(null);

  }

  const reunioesFiltradas = listaReunioes.filter((reuniao) => {

    if (idTipoFiltrado && reuniao.idTipo !== idTipoFiltrado) return false;
    if (dataInicioFiltro && reuniao.dataInicio < dataInicioFiltro) return false;
    if (dataFimFiltro && reuniao.dataInicio > dataFimFiltro) return false;

    return true;
  });

  const temFiltroAtivo = Boolean(idTipoFiltrado || dataInicioFiltro || dataFimFiltro);
  const nomeTipoFiltrado = listaTipos.find((tipo) => tipo._id === idTipoFiltrado)?.nome ?? 'Todos os tipos';

  return (
    <Box flex={1} bg={CORES.fundo} pt={56}>
      <VStack flex={1} px="$4">

        <HStack justifyContent="space-between" alignItems="center" mb="$4">
          <VStack>
            <Text fontSize="$2xl" fontWeight="$bold" color={CORES.textoEscuro}>
              Reuniões
            </Text>
            <Text fontSize="$sm" color={CORES.textoSecundario}>
              {reunioesFiltradas.length} {reunioesFiltradas.length === 1 ? 'registro' : 'registros'}
            </Text>
          </VStack>

          <Pressable w={44} h={44} borderRadius={12} borderWidth={1} borderColor={CORES.borda} bg={CORES.branco} justifyContent="center" alignItems="center">
            <Ionicons name="information-circle-outline" size={22} color={CORES.textoEscuro} />
          </Pressable>
        </HStack>

        <HStack mb="$4" gap="$2" alignItems="center">
          <Pressable px="$4" h={44} borderRadius={14} borderWidth={1} borderColor={temFiltroAtivo ? CORES.azulPrincipal : CORES.borda} bg={temFiltroAtivo ? CORES.azulClaro : CORES.branco} flexDirection="row" alignItems="center" gap="$2" onPress={() => setModalFiltroAberto(true)}>
            <Ionicons name="funnel-outline" size={18} color={temFiltroAtivo ? CORES.azulPrincipal : CORES.textoEscuro} />
            <Text fontSize="$sm" fontWeight="$semibold" color={temFiltroAtivo ? CORES.azulPrincipal : CORES.textoEscuro}>
              {temFiltroAtivo ? 'Filtros ativos' : 'Filtrar'}
            </Text>
          </Pressable>

          {temFiltroAtivo && (
            <Pressable px="$3" h={44} justifyContent="center" onPress={limparFiltros}>
              <Text fontSize="$sm" color={CORES.vermelho} fontWeight="$medium">
                Limpar
              </Text>
            </Pressable>
          )}
        </HStack>

        <FlatList
          data={reunioesFiltradas}
          keyExtractor={(item) => item._id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 100, gap: 12 }}
          ListEmptyComponent={
            <VStack py="$10" alignItems="center" gap="$2">
              <Ionicons name="calendar-clear-outline" size={40} color={CORES.textoDesabilitado} />
              <Text fontSize="$md" color={CORES.textoSecundario} textAlign="center">
                Nenhuma reunião encontrada.
              </Text>
            </VStack>
          }
          renderItem={({ item }) => (
            <Pressable bg={CORES.branco} p="$4" borderRadius={16} borderWidth={1} borderColor={CORES.borda} onPress={() => navegacao.navigate('DetalhesReuniao', { reuniaoId: item._id })}>
              <VStack gap="$2">

                <HStack justifyContent="space-between" alignItems="center">
                  <Box bg={CORES.azulBadgeTipo} px="$3" py="$1" borderRadius={12}>
                    <Text fontSize="$xs" fontWeight="$bold" color={CORES.azulPrincipal}>
                      {item.nomeTipo}
                    </Text>
                  </Box>
                  <Ionicons name="chevron-forward" size={20} color={CORES.textoEscuro} />
                </HStack>

                <HStack alignItems="center" gap="$2" flexWrap="wrap">
                  <Ionicons name="time-outline" size={16} color={CORES.textoEscuro} />
                  <Text fontSize="$sm" fontWeight="$semibold" color={CORES.textoEscuro}>
                    {formatarDataHora(item.dataInicio)}
                  </Text>
                  <Text fontSize="$sm" color={CORES.textoSecundario}>
                    até
                  </Text>
                  <Text fontSize="$sm" fontWeight="$semibold" color={item.dataFim ? CORES.textoEscuro : CORES.amareloTexto}>
                    {item.dataFim ? formatarDataHora(item.dataFim) : 'Em andamento'}
                  </Text>
                </HStack>

                <HStack alignItems="center" gap="$2" flexWrap="wrap">
                  <HStack bg={CORES.azulClaro} px="$2.5" py="$1" borderRadius={10} alignItems="center" gap="$1.5">
                    <Ionicons name="people-outline" size={14} color={CORES.textoSecundario} />
                    <Text fontSize="$xs" fontWeight="$medium" color={CORES.textoSecundario}>
                      {item.quantidadeParticipantes} {item.quantidadeParticipantes === 1 ? 'participante' : 'participantes'}
                    </Text>
                  </HStack>

                  {!item.dataFim && (
                    <HStack bg={CORES.amareloFundo} px="$2.5" py="$1" borderRadius={10} alignItems="center" gap="$1">
                      <Ionicons name="radio-outline" size={14} color={CORES.amareloTexto} />
                      <Text fontSize="$xs" fontWeight="$bold" color={CORES.amareloTexto}>
                        Em andamento
                      </Text>
                    </HStack>
                  )}

                  {item.quantidadeParticipantes > 0 && item.coletaCompleta && (
                    <HStack bg={CORES.verdeColetaFundo} px="$2.5" py="$1" borderRadius={10} alignItems="center" gap="$1">
                      <Ionicons name="checkmark" size={14} color={CORES.verdeColetaTexto} />
                      <Text fontSize="$xs" fontWeight="$bold" color={CORES.verdeColetaTexto}>
                        Coleta completa
                      </Text>
                    </HStack>
                  )}

                  {item.quantidadeParticipantes > 0 && !item.coletaCompleta && (
                    <HStack bg={CORES.amareloPendenteFundo} px="$2.5" py="$1" borderRadius={10} alignItems="center" gap="$1">
                      <Ionicons name="alert-circle-outline" size={14} color={CORES.amareloPendenteTexto} />
                      <Text fontSize="$xs" fontWeight="$bold" color={CORES.amareloPendenteTexto}>
                        Coleta pendente
                      </Text>
                    </HStack>
                  )}
                </HStack>

                {item.nomesParticipantes.length > 0 && (
                  <Text fontSize="$xs" color={CORES.textoSecundario} numberOfLines={2}>
                    <Text fontSize="$xs" fontWeight="$bold" color={CORES.textoSecundario}>
                      Participantes:{' '}
                    </Text>
                    {item.nomesParticipantes.join(', ')}
                  </Text>
                )}

                {item.descricao && (
                  <Text fontSize="$sm" color={CORES.textoEscuro} numberOfLines={2}>
                    {item.descricao}
                  </Text>
                )}

                {item.observacoes && (
                  <Text fontSize="$xs" color={CORES.textoSecundario} numberOfLines={2}>
                    Obs.: {item.observacoes}
                  </Text>
                )}

                {item.resumo && (
                  <HStack alignItems="flex-start" gap="$1.5" mt="$0.5">
                    <Ionicons name="sparkles-outline" size={14} color={CORES.azulPrincipal} style={{ marginTop: 2 }} />
                    <Text flex={1} fontSize="$xs" color={CORES.textoEscuro} numberOfLines={3}>
                      <Text fontSize="$xs" fontWeight="$bold" color={CORES.azulPrincipal}>
                        Resumo:{' '}
                      </Text>
                      {item.resumo}
                    </Text>
                  </HStack>
                )}

                <HStack alignItems="center" gap="$1.5" mt="$0.5">
                  <Ionicons name="person-outline" size={14} color={CORES.textoSecundario} />
                  <Text fontSize="$xs" color={CORES.textoSecundario}>
                    Cadastrado por {item.usuarioCadastro} em {formatarDataCurta(item.dataInsercao)}
                  </Text>
                </HStack>

              </VStack>
            </Pressable>
          )}
        />
      </VStack>

      <ButtomAdd onPress={() => navegacao.navigate('Addreuniao')} />

      <Modal isOpen={modalFiltroAberto} onClose={() => setModalFiltroAberto(false)}>
        <ModalBackdrop />
        <ModalContent w="92%" bg={CORES.branco} borderRadius={16}>

          <ModalHeader borderBottomWidth={1} borderColor={CORES.divisor}>
            <Text fontSize="$lg" fontWeight="$bold" color={CORES.textoEscuro}>
              Filtrar reuniões
            </Text>
            <ModalCloseButton>
              <Ionicons name="close" size={24} color={CORES.textoSecundario} />
            </ModalCloseButton>
          </ModalHeader>

          <ModalBody py="$4">
            <VStack gap="$4">

              <VStack gap="$2">
                <Text fontSize="$sm" fontWeight="$bold" color={CORES.textoSecundario}>
                  Tipo de reunião
                </Text>

                <Select selectedValue={nomeTipoFiltrado} onValueChange={(idSelecionado) => setIdTipoFiltrado(idSelecionado)}>
                  <SelectTrigger variant="outline" h={48} borderRadius={12} borderColor={CORES.borda} px="$3">
                    <SelectInput placeholder="Todos os tipos" color={CORES.textoEscuro} />
                    <SelectIcon mr="$1" as={ChevronDownIcon} color={CORES.textoSecundario} />
                  </SelectTrigger>

                  <SelectPortal>
                    <SelectBackdrop />
                    <SelectContent>
                      <SelectDragIndicatorWrapper>
                        <SelectDragIndicator />
                      </SelectDragIndicatorWrapper>

                      <SelectItem label="Todos os tipos" value="" />
                      {listaTipos.map((tipo) => (
                        <SelectItem key={tipo._id} label={tipo.nome} value={tipo._id} />
                      ))}
                    </SelectContent>
                  </SelectPortal>
                </Select>
              </VStack>

              <HStack gap="$3">
                <VStack flex={1} gap="$2">
                  <Text fontSize="$sm" fontWeight="$bold" color={CORES.textoSecundario}>
                    Data inicial
                  </Text>
                  <Pressable h={48} borderRadius={12} borderWidth={1} borderColor={CORES.borda} justifyContent="center" px="$3" onPress={() => setCampoSeletorData('inicio')}>
                    <Text fontSize="$sm" color={dataInicioFiltro ? CORES.textoEscuro : CORES.textoDesabilitado}>
                      {dataInicioFiltro ? formatarDataCurta(dataInicioFiltro) : 'Qualquer'}
                    </Text>
                  </Pressable>
                </VStack>

                <VStack flex={1} gap="$2">
                  <Text fontSize="$sm" fontWeight="$bold" color={CORES.textoSecundario}>
                    Data final
                  </Text>
                  <Pressable h={48} borderRadius={12} borderWidth={1} borderColor={CORES.borda} justifyContent="center" px="$3" onPress={() => setCampoSeletorData('fim')}>
                    <Text fontSize="$sm" color={dataFimFiltro ? CORES.textoEscuro : CORES.textoDesabilitado}>
                      {dataFimFiltro ? formatarDataCurta(dataFimFiltro) : 'Qualquer'}
                    </Text>
                  </Pressable>
                </VStack>
              </HStack>

            </VStack>
          </ModalBody>

          <ModalFooter gap="$3" borderTopWidth={1} borderColor={CORES.divisor}>
            <Button flex={1} variant="outline" borderColor={CORES.borda} borderRadius={12} onPress={limparFiltros}>
              <ButtonText color={CORES.textoSecundario}>
                Limpar
              </ButtonText>
            </Button>
            <Button flex={1} bg={CORES.azulPrincipal} borderRadius={12} onPress={() => setModalFiltroAberto(false)}>
              <ButtonText color={CORES.branco}>
                Aplicar
              </ButtonText>
            </Button>
          </ModalFooter>

        </ModalContent>
      </Modal>

      {campoSeletorData && (
        <DateTimePicker
          value={campoSeletorData === 'inicio' ? dataInicioFiltro ?? new Date() : dataFimFiltro ?? new Date()}
          mode="date"
          onChange={selecionarDataFiltro}
        />
      )}
    </Box>
  );
}
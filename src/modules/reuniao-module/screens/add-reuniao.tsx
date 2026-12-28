import React, { useState, useEffect, useRef } from 'react';
import { Alert, ScrollView } from 'react-native';
import { Box, VStack, HStack, Text, Pressable, Button, ButtonText, Image, Modal, ModalBackdrop, ModalContent, ModalHeader, ModalBody, ModalFooter, ModalCloseButton, Select, SelectTrigger, SelectInput, SelectIcon, SelectPortal, SelectBackdrop, SelectContent, SelectDragIndicatorWrapper, SelectDragIndicator, SelectItem, ChevronDownIcon, Icon } from '@gluestack-ui/themed';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import SignatureScreen, { SignatureViewRef } from 'react-native-signature-canvas';
import InputTextDesc from '../../../core/components/input-text-descricao';
import { useNavigation, ParamListBase } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { getRealm } from '../../../database/init-database';
import { TipoReuniao } from '../../../database/schemas/tipo-reuniao';
import { Funcionario } from '../../../database/schemas/funcionario';
import { Reuniao } from '../../../database/schemas/reuniao';
import { ParticipanteReuniao } from '../../../database/schemas/participante-reuniao';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { showMessage } from 'react-native-flash-message';
import { CORES } from '../../../core/theme/cores';
import BackButton from '../../../core/components/back-button';
import {useAudioRecorder,AudioModule,RecordingPresets,setAudioModeAsync} from 'expo-audio';
import * as DocumentPicker from 'expo-document-picker';
import { processarAudio } from '../../../core/services/geminiService';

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

export default function AddReuniao() {
  const navegacao = useNavigation<NativeStackNavigationProp<ParamListBase>>();
  const [modoCadastro, setModoCadastro] = useState<'retroativa' | 'tempo_real'>('retroativa');
  const [listaTiposReuniao, setListaTiposReuniao] = useState<TipoReuniaoItem[]>([]);
  const [tipoReuniaoSelecionado, setTipoReuniaoSelecionado] = useState<TipoReuniaoItem | null>(null);
  const [listaFuncionarios, setListaFuncionarios] = useState<FuncionarioItem[]>([]);
  const [listaParticipantes, setListaParticipantes] = useState<ParticipanteItem[]>([]);
  const [fotoReuniao, setFotoReuniao] = useState<string | null>(null);
  const [descricao, setDescricao] = useState('');
  const [observacoes, setObservacoes] = useState('');
  const [ata, setAta] = useState('');
  const [dataInicio, setDataInicio] = useState<Date>(new Date());
  const [dataFim, setDataFim] = useState<Date>(new Date());
  const [idReuniaoEmAndamento, setIdReuniaoEmAndamento] = useState<string | null>(null);
  const [dataInicioTempoReal, setDataInicioTempoReal] = useState<Date | null>(null);
  const [idParticipanteAssinando, setIdParticipanteAssinando] = useState<string | null>(null);
  const [gravandoAudio, setGravandoAudio] = useState(false);
  const [uriAudio, setUriAudio] = useState<string | null>(null);
  const gravadorAudio = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const referenciaAssinatura = useRef<SignatureViewRef>(null);
  const [transcricao, setTranscricao] = useState('');
  const [resumo, setResumo] = useState('');
  const [processandoIA, setProcessandoIA] = useState(false);
  const [seletorDataHora, setSeletorDataHora] = useState<{ campo: 'inicio' | 'fim'; mode: 'date' | 'time' } | null>(null);

  useEffect(() => {
    async function carregarDadosIniciais() {
      const realm = await getRealm();
      setListaTiposReuniao(Array.from(realm.objects(TipoReuniao).filtered('ativo == true')).map((tipo) => ({
        _id: tipo._id,
        nome: tipo.nome,
        descricao: tipo.descricao,
        ativo: tipo.ativo,
        assinatura: tipo.assinatura,
        selfie: tipo.selfie,
        foto: tipo.foto,
      })));

      setListaFuncionarios(Array.from(realm.objects(Funcionario)).map((funcionario) => ({
        _id: funcionario._id,
        nome: funcionario.nome,
        matricula: funcionario.matricula,
      })));
    }

    carregarDadosIniciais();
  }, []);

  function formatarDataHora(data: Date): string {
    return `${String(data.getDate()).padStart(2, '0')}/${String(data.getMonth() + 1).padStart(2, '0')}/${data.getFullYear()} ${String(data.getHours()).padStart(2, '0')}:${String(data.getMinutes()).padStart(2, '0')}`;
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

  async function capturarFotoReuniao() {
    const permissaoCamera = await ImagePicker.requestCameraPermissionsAsync();
    if (!permissaoCamera.granted) {
      Alert.alert('Permissão negada', 'Libere o acesso à câmera para tirar a foto da reunião.');
      return;
    }
    const resultadoCamera = await ImagePicker.launchCameraAsync({ allowsEditing: false, quality: 0.6, base64: false });
    if (!resultadoCamera.canceled) setFotoReuniao(resultadoCamera.assets[0].uri);
  }

  async function capturarSelfieParticipante(idFuncionario: string) {
    const permissaoCamera = await ImagePicker.requestCameraPermissionsAsync();
    if (!permissaoCamera.granted) {
      Alert.alert('Permissão negada', 'Libere o acesso à câmera para tirar a selfie.');
      return;
    }
    const resultadoCamera = await ImagePicker.launchCameraAsync({ cameraType: ImagePicker.CameraType.front, allowsEditing: false, quality: 0.6, base64: false });
    if (!resultadoCamera.canceled) setListaParticipantes((listaAnterior) => listaAnterior.map((participante) => (participante.funcionario._id === idFuncionario ? { ...participante, selfie: resultadoCamera.assets[0].uri } : participante)));
  }

  function confirmarAssinatura(imagemBase64: string) {
    if (!idParticipanteAssinando) return;
    setListaParticipantes((listaAnterior) => listaAnterior.map((participante) => (participante.funcionario._id === idParticipanteAssinando ? { ...participante, assinatura: imagemBase64 } : participante)));
    setIdParticipanteAssinando(null);
  }

  function validarFormulario(exigirEvidencias: boolean): boolean {
    if (!tipoReuniaoSelecionado) {
      Alert.alert('Atenção', 'Selecione o tipo de reunião.');
      return false;
    }

    if (listaParticipantes.length === 0) {
      Alert.alert('Atenção', 'Adicione pelo menos um participante.');
      return false;
    }

    if (modoCadastro === 'retroativa') {
      const dataAtual = new Date();
      if (dataInicio > dataAtual || dataFim > dataAtual) {
        Alert.alert('Data inválida', 'As datas de início e fim não podem estar no futuro.');
        return false;
      }
      if (dataFim <= dataInicio) {
        Alert.alert('Data inválida', 'A data de fim deve ser posterior à data de início.');
        return false;
      }
    }
    if (exigirEvidencias) {

      if (gravandoAudio) {
        Alert.alert('Gravação em andamento', 'Pare a gravação do áudio antes de salvar ou encerrar a reunião.');
        return false;
      }

      if (tipoReuniaoSelecionado.foto && !fotoReuniao) { 
        Alert.alert('Foto pendente', 'Este tipo de reunião exige a foto geral da reunião.');
        return false; 
      }

      for (const participante of listaParticipantes) {

        if (tipoReuniaoSelecionado.assinatura && !participante.assinatura) { 
          Alert.alert('Assinatura pendente', `Falta a assinatura de ${participante.funcionario.nome}.`); return false; 
        }

        if (tipoReuniaoSelecionado.selfie && !participante.selfie) { 
          Alert.alert('Selfie pendente', `Falta a selfie de ${participante.funcionario.nome}.`); 
          return false; 
        }
      }
    }
    return true;
  }

  async function salvarReuniaoRetroativa() {
    if (!validarFormulario(true) || !tipoReuniaoSelecionado) return;
    const realm = await getRealm();
    const tipoBanco = realm.objectForPrimaryKey(TipoReuniao, tipoReuniaoSelecionado._id);


    if (!tipoBanco) return;

    realm.write(() => {
      const idNovaReuniao = String(Date.now());
      const novaReuniao = realm.create(Reuniao, {
        _id: idNovaReuniao,
        tipo: tipoBanco,
        date_init: dataInicio,
        date_end: dataFim,
        usuario_cadastro: 'Usuário Logado',
        descricao: descricao.trim() || undefined,
        observacoes: observacoes.trim() || undefined,
        ata: ata.trim() || undefined,
        transcricao: transcricao.trim() || undefined,
        resumo: resumo.trim() || undefined,
        audio_uri: uriAudio ?? undefined,
        data_insercao: new Date(),
      });

      listaParticipantes.forEach((participante, indice) => {
        const funcionarioBanco = realm.objectForPrimaryKey(Funcionario, participante.funcionario._id);
        if (!funcionarioBanco) return;
        realm.create(ParticipanteReuniao, {
          _id: `${idNovaReuniao}-${indice}`,
          reuniao: novaReuniao,
          funcionario: funcionarioBanco,
          assinatura: participante.assinatura ?? undefined,
          foto: fotoReuniao ?? undefined,
          selfie: participante.selfie ?? undefined,
        });
      });
    });

    Alert.alert('Sucesso', 'Reunião retroativa salva com sucesso!');
    navegacao.goBack();
  }

  async function iniciarReuniaoTempoReal() {
    if (!validarFormulario(false) || !tipoReuniaoSelecionado) return;
    const realm = await getRealm();
    const tipoBanco = realm.objectForPrimaryKey(TipoReuniao, tipoReuniaoSelecionado._id);
    if (!tipoBanco) return;

    const dataAtual = new Date();
    const idNovaReuniao = String(Date.now());

    realm.write(() => {
      const novaReuniao = realm.create(Reuniao, {
        _id: idNovaReuniao,
        tipo: tipoBanco,
        date_init: dataAtual,
        date_end: undefined,
        usuario_cadastro: 'Usuário Logado',
        descricao: descricao.trim() || undefined,
        observacoes: observacoes.trim() || undefined,
        ata: ata.trim() || undefined,
        data_insercao: dataAtual,
      });

      listaParticipantes.forEach((participante, indice) => {
        const funcionarioBanco = realm.objectForPrimaryKey(Funcionario, participante.funcionario._id);
        if (!funcionarioBanco) return;
        realm.create(ParticipanteReuniao, {
          _id: `${idNovaReuniao}-${indice}`,
          reuniao: novaReuniao,
          funcionario: funcionarioBanco,
          assinatura: participante.assinatura ?? undefined,
          foto: fotoReuniao ?? undefined,
          selfie: participante.selfie ?? undefined,
        });
      });
    });

    setIdReuniaoEmAndamento(idNovaReuniao);
    setDataInicioTempoReal(dataAtual);
    Alert.alert('Reunião iniciada', `Iniciada às ${formatarDataHora(dataAtual)}. Colete as evidências e clique em Encerrar ao finalizar.`);
  }

  async function encerrarReuniaoTempoReal() {
    if (!idReuniaoEmAndamento || !validarFormulario(true)) return;
    const realm = await getRealm();
    const reuniaoBanco = realm.objectForPrimaryKey(Reuniao, idReuniaoEmAndamento);
    if (!reuniaoBanco) return;

    const dataEncerramento = new Date();

    realm.write(() => {
      reuniaoBanco.date_end = dataEncerramento;
      reuniaoBanco.descricao = descricao.trim() || undefined;
      reuniaoBanco.observacoes = observacoes.trim() || undefined;
      reuniaoBanco.ata = ata.trim() || undefined;
      reuniaoBanco.transcricao = transcricao.trim() || undefined;
      reuniaoBanco.resumo = resumo.trim() || undefined;
      reuniaoBanco.audio_uri = uriAudio ?? undefined;
      realm.delete(realm.objects(ParticipanteReuniao).filtered('reuniao._id == $0', idReuniaoEmAndamento));

      listaParticipantes.forEach((participante, indice) => {
        const funcionarioBanco = realm.objectForPrimaryKey(Funcionario, participante.funcionario._id);
        if (!funcionarioBanco) return;
        realm.create(ParticipanteReuniao, {
          _id: `${idReuniaoEmAndamento}-${indice}-${Date.now()}`,
          reuniao: reuniaoBanco,
          funcionario: funcionarioBanco,
          assinatura: participante.assinatura ?? undefined,
          foto: fotoReuniao ?? undefined,
          selfie: participante.selfie ?? undefined,
        });
      });
    });

    Alert.alert('Sucesso', `Reunião encerrada às ${formatarDataHora(dataEncerramento)}!`);
    navegacao.goBack();
  }

  function executarAcaoPrincipal() {
    if (modoCadastro === 'retroativa') { salvarReuniaoRetroativa(); return; }
    if (!idReuniaoEmAndamento) { iniciarReuniaoTempoReal(); return; }
    encerrarReuniaoTempoReal();
  }

  function verificaAudio(acao : string){
    if(modoCadastro === 'retroativa'){
      if(acao === 'gravar'){
        trigger()
      }
      else{
        escolherAudio()
      }

    }
    else{

      if(!idReuniaoEmAndamento){
        Alert.alert('Para gravar ou inserir áudio é necessario iniciar a reunião')
        return;
        
      }
      if(acao === 'gravar'){
        trigger()
      }
      else{
        escolherAudio()
      }
    }
 }

  async function escolherAudio(){
    
    const resultado = await DocumentPicker.getDocumentAsync({
      type: 'audio/*',
      copyToCacheDirectory: true,
    })
    if(resultado.canceled || !resultado.assets){
      return;
    }

    const file = resultado.assets[0];
    setUriAudio(file.uri)
    Alert.alert('Áudio selecionado', file.name)

  }

async function trigger() {
  if (gravandoAudio) {
    await gravadorAudio.stop();
    setGravandoAudio(false);
    
    if (gravadorAudio.uri) {
      setUriAudio(gravadorAudio.uri);
    }
    return;
  }
  
  const permicao = await AudioModule.requestRecordingPermissionsAsync();
  console.log('PERMISSAO:', permicao)
  if (!permicao.granted) {
    Alert.alert(
      'Permissão negada',
      'Libere o acesso ao microfone para gravar o áudio da reunião.'
    );
    return;
  }

  await setAudioModeAsync({
    playsInSilentMode: true,
    allowsRecording: true
  })

  try { 
    if(gravadorAudio.isRecording) {
       await gravadorAudio.stop()
    }

    await gravadorAudio.prepareToRecordAsync();
    gravadorAudio.record()
    setGravandoAudio(true)

  } 
  catch (error) {

    console.log('Erro ao preparar gravador: ', error)

    try{

     await gravadorAudio.stop()
     await gravadorAudio.prepareToRecordAsync()
     gravadorAudio.record();
     setGravandoAudio(true);
    }
    catch(erroFinal){
      console.log('Error ao iniciar a gravação: ', erroFinal)
      Alert.alert('Erro, Não possivel iniciar a gravação do áudio.');
    }
  }
}

async function gerarTranscricaoEResumo(){
  if(!uriAudio){
    Alert.alert('Atenção', 'Grave ou envie um áudio primeiro.');
    return;
  }
  try{
    setProcessandoIA(true)
    const resul = await processarAudio(uriAudio)
    setTranscricao(resul.transcricao)
    setResumo(resul.resumo)

    showMessage({
      message: 'Sucesso',
      description: 'Transcrição e resumo gerados com sucesso!',
      type: 'success',
      duration: 3000,
    });
  }
  catch(error){
    const mensagem = error instanceof Error ? error.message : 'Não foi possível processar o áudio com a IA.';

    showMessage({
      message: 'Erro ao processar áudio',
      description: mensagem,
      type: 'danger',
      duration: 3000,
    });
    console.error(error);
  }
  finally{
    setProcessandoIA(false)
  }
}
  return (
    <Box flex={1} bg={CORES.fundo} pt={56}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40 }}>
        <HStack alignItems="center" mb="$6" gap="$6">
          <BackButton onPress={() => navegacao.goBack()} />
          <VStack flex={1}>
            <Text fontSize="$2xl" fontWeight="$bold" color={CORES.textoEscuro} lineHeight={28}>Nova reunião</Text>
            <Text fontSize="$sm" color={CORES.textoSecundario} lineHeight={18}>Registre uma reunião passada ou inicie agora</Text>
          </VStack>
        </HStack>

        <HStack bg={CORES.azulClaro} p="$1" borderRadius={16} mb="$6">
          <Pressable flex={1} bg={modoCadastro === 'retroativa' ? CORES.branco : 'transparent'} py="$3" borderRadius={12} justifyContent="center" alignItems="center" disabled={Boolean(idReuniaoEmAndamento)} onPress={() => setModoCadastro('retroativa')}>
            <HStack alignItems="center" gap="$2">
              <Ionicons name="time-outline" size={18} color={modoCadastro === 'retroativa' ? CORES.azulPrincipal : CORES.textoSecundario} />
              <Text fontSize="$sm" fontWeight={modoCadastro === 'retroativa' ? '$bold' : '$semibold'} color={modoCadastro === 'retroativa' ? CORES.azulPrincipal : CORES.textoSecundario}>
                Retroativa
              </Text>
            </HStack>
          </Pressable>

          <Pressable flex={1} bg={modoCadastro === 'tempo_real' ? CORES.branco : 'transparent'} py="$3" borderRadius={12} justifyContent="center" alignItems="center" disabled={Boolean(idReuniaoEmAndamento)} onPress={() => setModoCadastro('tempo_real')}>
            <HStack alignItems="center" gap="$2">
              <Ionicons name="play-outline" size={18} color={modoCadastro === 'tempo_real' ? CORES.azulPrincipal : CORES.textoSecundario} />
              <Text fontSize="$sm" fontWeight={modoCadastro === 'tempo_real' ? '$bold' : '$semibold'} color={modoCadastro === 'tempo_real' ? CORES.azulPrincipal : CORES.textoSecundario}>
                Em tempo real
              </Text>
            </HStack>
          </Pressable>
        </HStack>

        <VStack gap="$5">
          <VStack gap="$2">
            <HStack alignItems="center" gap="$2">
              <Ionicons name="pricetag-outline" size={16} color={CORES.textoSecundario} />
              <Text fontSize="$sm" fontWeight="$bold" color={CORES.textoSecundario}>
                Tipo de reunião
              </Text>
            </HStack>

            <Select selectedValue={tipoReuniaoSelecionado?.nome ?? ''} onValueChange={selecionarTipoReuniao} isDisabled={Boolean(idReuniaoEmAndamento)}>
              <SelectTrigger variant="outline" h={52} borderRadius={14} borderWidth={1} borderColor={CORES.borda} bg={CORES.branco} px="$3">
                <SelectInput placeholder="Selecione o tipo" placeholderTextColor={CORES.textoEscuro} color={CORES.textoEscuro} fontSize="$md" />
                <SelectIcon mr="$1" as={ChevronDownIcon} color={CORES.textoSecundario} />
              </SelectTrigger>
              <SelectPortal>
                <SelectBackdrop />
                <SelectContent>
                  <SelectDragIndicatorWrapper><SelectDragIndicator /></SelectDragIndicatorWrapper>
                  {listaTiposReuniao.map((tipo) => <SelectItem key={tipo._id} label={tipo.nome} value={tipo._id} />)}
                </SelectContent>
              </SelectPortal>
            </Select>
          </VStack>

          <VStack gap="$2">
            <HStack alignItems="center" gap="$2">
              <Ionicons name="image-outline" size={16} color={CORES.textoSecundario} />
              <Text fontSize="$sm" fontWeight="$bold" color={CORES.textoSecundario}>
                Foto da reunião (única) {tipoReuniaoSelecionado?.foto ? '*' : '(opcional)'}
              </Text>
            </HStack>

            <Pressable h={52} borderRadius={14} borderWidth={1} borderColor={fotoReuniao ? CORES.verdeSucesso : CORES.azulPrincipal} borderStyle="dashed" bg={fotoReuniao ? CORES.verdeFundo : CORES.azulClaro} flexDirection="row" alignItems="center" px="$4" gap="$3" onPress={capturarFotoReuniao}>
              <Ionicons name={fotoReuniao ? 'checkmark-circle' : 'camera-outline'} size={20} color={fotoReuniao ? CORES.verdeSucesso : CORES.azulPrincipal} />
              <Text fontSize="$md" color={fotoReuniao ? CORES.verdeSucesso : CORES.azulPrincipal} fontWeight="$medium">{fotoReuniao ? 'Foto anexada (toque para trocar)' : 'Tirar foto da reunião'}</Text>
            </Pressable>

            {fotoReuniao && <Image source={{ uri: fotoReuniao }} alt="Foto da reunião" w="$full" h={160} borderRadius={12} resizeMode="cover" />}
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
                  {listaFuncionarios.filter((funcionario) => !listaParticipantes.some((participante) => participante.funcionario._id === funcionario._id)).map((funcionario) => <SelectItem key={funcionario._id} label={`${funcionario.nome} (${funcionario.matricula})`} value={funcionario._id} />)}
                </SelectContent>
              </SelectPortal>
            </Select>

            {listaParticipantes.map((participante) => (
              <VStack key={participante.funcionario._id} bg={CORES.branco} p="$3" borderRadius={14} borderWidth={1} borderColor={CORES.borda} gap="$2">
                <HStack justifyContent="space-between" alignItems="center">
                  <Text fontSize="$md" fontWeight="$bold" color={CORES.textoEscuro}>{participante.funcionario.nome}</Text>
                  <Pressable onPress={() => removerParticipante(participante.funcionario._id)}>
                    <Ionicons name="trash-outline" size={18} color={CORES.vermelho} />
                  </Pressable>
                </HStack>

                <HStack gap="$2">
                  <Pressable flex={1} h={42} borderRadius={10} borderWidth={1} borderColor={participante.assinatura ? CORES.verdeSucesso : CORES.azulPrincipal} borderStyle="dashed" bg={participante.assinatura ? CORES.verdeFundo : CORES.azulClaro} flexDirection="row" alignItems="center" justifyContent="center" gap="$2" onPress={() => setIdParticipanteAssinando(participante.funcionario._id)}>
                    <Ionicons name={participante.assinatura ? 'checkmark-circle' : 'pencil-outline'} size={16} color={participante.assinatura ? CORES.verdeSucesso : CORES.azulPrincipal} />
                    <Text fontSize="$sm" fontWeight="$medium" color={participante.assinatura ? CORES.verdeSucesso : CORES.azulPrincipal}>
                      {participante.assinatura ? 'Assinado' : `Assinatura${tipoReuniaoSelecionado?.assinatura ? ' *' : ''}`}
                    </Text>
                  </Pressable>

                  <Pressable flex={1} h={42} borderRadius={10} borderWidth={1} borderColor={participante.selfie ? CORES.verdeSucesso : CORES.azulPrincipal} borderStyle="dashed" bg={participante.selfie ? CORES.verdeFundo : CORES.azulClaro} flexDirection="row" alignItems="center" justifyContent="center" gap="$2" onPress={() => capturarSelfieParticipante(participante.funcionario._id)}>
                    <Ionicons name={participante.selfie ? 'checkmark-circle' : 'camera-outline'} size={16} color={participante.selfie ? CORES.verdeSucesso : CORES.azulPrincipal} />
                    <Text fontSize="$sm" fontWeight="$medium" color={participante.selfie ? CORES.verdeSucesso : CORES.azulPrincipal}>
                      {participante.selfie ? 'Selfie OK' : `Selfie${tipoReuniaoSelecionado?.selfie ? ' *' : ''}`}
                    </Text>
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

          {modoCadastro === 'retroativa' ? (
            <>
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
                  <Text fontSize="$md" color={CORES.textoEscuro}>{formatarDataHora(dataFim)}</Text>
                </Pressable>
              </VStack>
            </>
          ) : idReuniaoEmAndamento && dataInicioTempoReal ? (
            <HStack bg={CORES.amareloFundo} borderRadius={14} borderWidth={1} borderColor={CORES.amareloDestaque} p="$4" alignItems="center" gap="$3">
              <Ionicons name="time" size={20} color={CORES.amareloTexto} />
              <Text flex={1} fontSize="$sm" fontWeight="$bold" color={CORES.amareloTextoEscuro}>
                Reunião em andamento — iniciada em {formatarDataHora(dataInicioTempoReal)}
              </Text>
            </HStack>
          ) : (
            <HStack bg={CORES.azulClaro} borderRadius={14} borderWidth={1} borderColor={CORES.borda} p="$4" alignItems="center" gap="$3">
              <Ionicons name="radio-outline" size={20} color={CORES.azulPrincipal} />
              <Text flex={1} fontSize="$sm" color={CORES.textoEscuro}>
                A data e hora de início serão registradas automaticamente ao iniciar a reunião.
              </Text>
            </HStack>
          )}

          {seletorDataHora && <DateTimePicker value={seletorDataHora.campo === 'inicio' ? dataInicio : dataFim} mode={seletorDataHora.mode} is24Hour={true} maximumDate={new Date()} onChange={selecionarDataHora} />}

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

          <VStack>
            <Box bg={CORES.branco} padding={15} borderRadius={14} elevation={4} borderWidth={1} borderColor={CORES.borda}> 
              <VStack gap={20}>

              <HStack gap={8}>
                <Ionicons name='sparkles-outline' size={20} color={CORES.pretoDestaque}/>
                <Text fontSize={16} fontWeight={'$bold'} color={CORES.pretoDestaque}>Áudio, transcrição e resumo</Text>
              </HStack>

              <HStack gap={10}>

                <Button flex={1} bg={gravandoAudio ? CORES.vermelho : CORES.azulPrincipal} h={50} borderRadius={16} gap={3} onPress={() =>{verificaAudio('gravar')}}> 
                  <Ionicons name={gravandoAudio ? 'stop-outline' : 'mic-outline'} size={19} color={CORES.branco}/> 
                  <ButtonText color={CORES.branco}>
                    {gravandoAudio ? 'Parar áudio' : 'Gravar áudio'}
                  </ButtonText>
                </Button>

                <Button flex={1} h={50} borderRadius={16} gap={3} bg={uriAudio ? CORES.verdeFundo : CORES.branco} borderWidth={1} borderColor={uriAudio ? CORES.verdeSucesso : CORES.preto} onPress={() => {verificaAudio('enviar')}}> 
                  <Ionicons name={uriAudio ? 'checkmark-circle-outline' : 'share-outline'} size={19}color={uriAudio ? CORES.verdeSucesso : CORES.textoEscuro}/>
                  <ButtonText color={uriAudio ? CORES.verdeSucesso : CORES.textoEscuro}>
                    {uriAudio ? 'Áudio anexado' : 'Enviar áudio'}
                  </ButtonText>
                </Button>

              </HStack>
                {uriAudio && ( 
                  <Button h={50} borderRadius={16} bg={CORES.azulPrincipal} isDisabled={processandoIA} onPress={gerarTranscricaoEResumo}>
                    <Ionicons name="sparkles-outline" size={19} color={CORES.branco} />
                    <ButtonText color={CORES.branco} ml="$2">
                      {processandoIA ? 'Processando com IA...' : 'Gerar transcrição e resumo'}
                    </ButtonText>
                  </Button>

                )}


              <VStack gap={8}>
                <HStack gap={7}>
                  <Ionicons name='menu-outline' size={18} />
                  <Text>Transcrição</Text>
                </HStack>
 
                <InputTextDesc placeholder='A transcrição aparecerá aqui...' value={transcricao} onChangeText={setTranscricao}></InputTextDesc>

              </VStack>

              <VStack gap={8}>
                <HStack gap={7} >
                  <Ionicons name='sparkles-outline' size={18}/>
                  <Text>Resumo</Text>
                </HStack>

                <InputTextDesc placeholder='O resumo aparecerá aqui...' value={resumo} onChangeText={setResumo}></InputTextDesc>
              </VStack>

              </VStack>
            </Box>
          </VStack>

          <Button h={56} mt="$3" borderRadius={16} bg={idReuniaoEmAndamento ? CORES.vermelho : CORES.azulPrincipal} justifyContent="center" alignItems="center" gap="$2" onPress={executarAcaoPrincipal}>
            <Ionicons name={modoCadastro === 'retroativa' ? 'checkmark' : idReuniaoEmAndamento ? 'stop' : 'play'} size={20} color={CORES.branco} />
            <ButtonText fontSize="$md" fontWeight="$bold" color={CORES.branco}>
              {modoCadastro === 'retroativa' ? 'Salvar reunião' : idReuniaoEmAndamento ? 'Encerrar reunião' : 'Iniciar reunião'}
            </ButtonText>
          </Button>
        </VStack>
      </ScrollView>

      <Modal isOpen={Boolean(idParticipanteAssinando)} onClose={() => setIdParticipanteAssinando(null)}>
        <ModalBackdrop />
        <ModalContent w="95%" bg={CORES.branco} borderRadius={16}>
          <ModalHeader borderBottomWidth={1} borderColor={CORES.divisor}>
            <Text fontSize="$lg" fontWeight="$bold" color={CORES.textoEscuro}>
              Assinatura do participante
            </Text>
            <ModalCloseButton>
              <Ionicons name="close" size={24} color={CORES.vermelho} />
            </ModalCloseButton>
          </ModalHeader>

          <ModalBody p="$0">
            <Box w="$full" h={320}>
              <SignatureScreen ref={referenciaAssinatura} onOK={confirmarAssinatura} onEmpty={() => Alert.alert('Atenção', 'Faça a assinatura antes de salvar.')} webStyle={`.m-signature-pad--footer {display: none; margin: 0px;} body, html {height: 100%; margin: 0;}`} />
            </Box>
          </ModalBody>
          <ModalFooter gap="$3" borderTopWidth={1} borderColor={CORES.divisor}>
            <Button flex={1} variant="outline" borderColor={CORES.borda} borderRadius={12} onPress={() => referenciaAssinatura.current?.clearSignature()}>
              <ButtonText color={CORES.textoSecundario}>
                Limpar
              </ButtonText>
            </Button>
            <Button flex={1} bg={CORES.azulPrincipal} borderRadius={12} onPress={() => referenciaAssinatura.current?.readSignature()}>
              <ButtonText color={CORES.branco}>
                Salvar assinatura
              </ButtonText>
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Box>
  );
}
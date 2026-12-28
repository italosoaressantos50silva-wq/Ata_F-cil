import React from 'react';
import { HStack, Text, Switch } from '@gluestack-ui/themed';
import { Ionicons } from '@expo/vector-icons';
import { CORES } from '../../../core/theme/cores';

interface ToggleOpcaoProps {
  icone: keyof typeof Ionicons.glyphMap;
  label: string;
  valor: boolean;
  onChange: (novoValor: boolean) => void;
}

export default function Opcao({ icone, label, valor, onChange }: ToggleOpcaoProps) {
  return (
    <HStack paddingTop={5} justifyContent="space-between" alignItems="center">
      <HStack alignItems="center" gap={17}>
        <Ionicons name={icone} size={44} color={CORES.textoIcone} />
        <Text color={CORES.textoEscuro}>{label}</Text>
      </HStack>
      <Switch size="lg" value={valor} onValueChange={onChange} 
      trackColor={{ false: CORES.borda, true: CORES.azulPrincipal }}thumbColor={CORES.branco}/>
    </HStack>
  );
}
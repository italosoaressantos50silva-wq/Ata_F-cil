import React from 'react';
import { Input, InputField } from '@gluestack-ui/themed';
import { Ionicons } from '@expo/vector-icons';
import { CORES } from '../theme/cores';

interface InputPesquisaProps {
  placeholder: string;
  value: string;
  onChangeText: (texto: string) => void;
}

export default function InputPesquisa({placeholder, value, onChangeText,}: InputPesquisaProps) {
    
  return (
    <Input h={50} borderRadius={14} borderWidth={2} borderColor={CORES.azulPrincipal} bg={CORES.branco} alignItems="center" px="$3"
    >
      <Ionicons name="search-outline" size={20} color={CORES.textoSecundario} />
      <InputField placeholder={placeholder} placeholderTextColor={CORES.textoPlaceholder} ml="$2" color={CORES.textoEscuro} value={value} onChangeText={onChangeText}/>
    </Input>
  );
}
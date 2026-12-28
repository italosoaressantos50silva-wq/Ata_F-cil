import React from 'react';
import { Pressable } from '@gluestack-ui/themed';
import { Ionicons } from '@expo/vector-icons';
import { CORES } from '../theme/cores';

interface ButtonVoltarProps {
  onPress: () => void;
}

export default function BackButton({ onPress }: ButtonVoltarProps) {
  return (
    <Pressable onPress={onPress} w={42} h={42} borderRadius={12} bg={CORES.amareloDestaque} justifyContent="center" alignItems="center">
      <Ionicons name="arrow-back" size={22} color={CORES.preto} />
    </Pressable>
  );
}
import React from 'react';
import { Button, ButtonIcon, AddIcon } from '@gluestack-ui/themed';

interface ButtomAddProps{
  onPress: () => void
}

export default function ButtomAdd({onPress}: ButtomAddProps) {
  return (
    <Button position="absolute" bottom={90} right="$6" w={74} h={74} bg="#FFC21A" shadowColor="#FFC21A" shadowRadius={6} elevation={8} shadowOpacity={0.35} borderRadius="$full" justifyContent="center" alignItems="center" $lg-elevation={43} onPress={onPress}>
      <ButtonIcon as={AddIcon} color="#0B1016" w={34} h={34} />
    </Button>
  );
}
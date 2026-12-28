import React, { useEffect, useState, ReactNode } from 'react';
import { Keyboard, Platform } from 'react-native';
import { Button, ButtonIcon, AddIcon, Actionsheet, ActionsheetBackdrop, ActionsheetContent, ActionsheetDragIndicator, VStack, ActionsheetScrollView } from '@gluestack-ui/themed';

interface BotaoComModalProps {
  children: ReactNode;
  isOpen: boolean;
  onClose: () => void;
  onOpen: () => void;
}

export function FabButtom({ children, isOpen, onClose, onOpen }: BotaoComModalProps) {
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    const show = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', 
      (e) => setKeyboardHeight(e.endCoordinates.height));

    const hide = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => setKeyboardHeight(0));
    return () => { show.remove(); hide.remove(); };
    
  }, []);

  return (
    <>
      <Button position="absolute" bottom={90} right="$6" w={74} h={74} bg="#FFC21A" shadowColor="#FFC21A" shadowRadius={6} elevation={8} shadowOpacity={0.35} borderRadius="$full" justifyContent="center" alignItems="center" onPress={onOpen}>
        <ButtonIcon as={AddIcon} color="#0B1016" w={34} h={34} />
      </Button>

      <Actionsheet isOpen={isOpen} onClose={onClose}>
        <ActionsheetBackdrop />
        <ActionsheetContent bg="#FFFF" borderTopLeftRadius={24} borderTopRightRadius={24} p="$5" pb={keyboardHeight > 0 ? keyboardHeight + 16 : '$5'}>
          <ActionsheetDragIndicator bg="#FFC21A" />
          <ActionsheetScrollView width="$full" showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <VStack w="$full" space="xl" mt="$4" justifyContent="center">
              {children}
            </VStack>
          </ActionsheetScrollView>
        </ActionsheetContent>
      </Actionsheet>
    </>
  );
}
import { Button, ButtonIcon, AddIcon, Actionsheet, ActionsheetBackdrop, ActionsheetContent, ActionsheetDragIndicator, VStack, Text, Box, ButtonText} from '@gluestack-ui/themed';
interface Props{
    onPress: () => void;
}
export default function ButtonSave({onPress} : Props){

    return(

       <Button flex={1} width={13} height={55}  bg='#FFC21A' borderRadius={10} onPress={onPress}>
        <ButtonText>Salvar</ButtonText>
       </Button>


    )
}
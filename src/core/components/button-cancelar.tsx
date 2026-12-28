import { Button, ButtonIcon, AddIcon, Actionsheet, ActionsheetBackdrop, ActionsheetContent, ActionsheetDragIndicator, VStack, Text,Box, ButtonText} from '@gluestack-ui/themed';
interface Props{
    onPress: () => void ;

}
export default function ButtonCancelar({onPress} : Props){
    return(

            <Button flex={1} width={13} height={55} action='negative' borderRadius={10} onPress={onPress}>
             <ButtonText>Calcelar</ButtonText>
            </Button>

    )
}
import { Button, ButtonIcon, AddIcon, Actionsheet, ActionsheetBackdrop, ActionsheetContent, ActionsheetDragIndicator, VStack, Text, onChange, } from '@gluestack-ui/themed';
import { Input, InputField } from '@gluestack-ui/themed';

interface Props{
    onChangeText?: (text:string) => void;
    maxLength?: number;
    placeholder?: string;
    value?: string;
}

export default function InputText({onChangeText,maxLength,placeholder,value}: Props){

    return(

        <Input borderWidth={1.6} borderColor="#FFC21A" borderRadius={11} minHeight={54}>
           <InputField placeholder={placeholder} value={value} maxLength={maxLength} onChangeText={ onChangeText}/>
        
        </Input>
        
    )

}
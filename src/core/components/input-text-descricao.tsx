import { Button, ButtonIcon, AddIcon, Actionsheet, ActionsheetBackdrop, ActionsheetContent, ActionsheetDragIndicator, VStack, Text, } from '@gluestack-ui/themed';
import { Textarea, TextareaInput } from '@gluestack-ui/themed'

import { Input, InputField } from '@gluestack-ui/themed';
interface Props{
    onChangeText?: (text:string) => void;
    value?: string;
    placeholder?:string
}

export default function InputTextDesc({value,onChangeText,placeholder}: Props){

    return(

        <Textarea borderWidth={1.5} borderRadius={11} borderColor="#FFC21A">
            <TextareaInput placeholder={placeholder} padding={12} borderColor="#FFC21A"  value={value} onChangeText={onChangeText}/>
        </Textarea>
        
    )

}
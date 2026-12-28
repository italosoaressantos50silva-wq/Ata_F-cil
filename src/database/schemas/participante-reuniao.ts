import Realm from 'realm';
import { Reuniao } from './reuniao';
import { Funcionario } from './funcionario';

export class ParticipanteReuniao extends Realm.Object<ParticipanteReuniao>{
    _id!: string;
    reuniao!: Reuniao;
    funcionario!: Funcionario;
    assinatura?:string;
    foto?: string;
    selfie?: string;

    static primaryKey = '_id'


}
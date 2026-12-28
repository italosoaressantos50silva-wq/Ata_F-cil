import Realm from 'realm';
import { TipoReuniao } from './tipo-reuniao';

export class Reuniao extends Realm.Object<Reuniao>{
    _id!: string;
    tipo!: TipoReuniao;
    date_init!: Date;
    date_end?: Date;
    usuario_cadastro!: string;
    descricao?: string;
    observacoes?: string;
    data_insercao!: Date;
    ata?: string;
    resumo?: string;
    audio_uri?: string;
    transcricao?: string;

    static primaryKey = '_id'
    
}
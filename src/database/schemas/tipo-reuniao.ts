import Realm from 'realm';

export class TipoReuniao extends Realm.Object<TipoReuniao> {

    _id!: string;
    nome!: string;
    descricao!: string;
    ativo: boolean = true;
    assinatura: boolean = false;
    selfie: boolean = false;
    foto: boolean = false ;

    static primaryKey = '_id';

}
import Realm from 'realm';

export class Funcionario  extends Realm.Object<Funcionario>{
    _id!: string;
    nome!:string;
    matricula!:string;

    static primaryKey = '_id';

}
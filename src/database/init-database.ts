import { ParticipanteReuniao } from "./schemas/participante-reuniao";
import { Reuniao } from "./schemas/reuniao";
import { TipoReuniao } from "./schemas/tipo-reuniao";
import { Funcionario } from "./schemas/funcionario";
import Realm from 'realm'


export const getRealm = async () => await Realm.open({

    path:"Ata.realm",
    schema:[ParticipanteReuniao,Reuniao,TipoReuniao,Funcionario],
    schemaVersion: 5
})



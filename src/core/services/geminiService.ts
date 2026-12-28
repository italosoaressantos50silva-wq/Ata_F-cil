import * as FileSystem from 'expo-file-system/legacy';

const GEMINI_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY

interface ResultadoIA {
    transcricao: string;
    resumo: string;
}

function excecao(status : number): string{
   if (status === 429) {
    return 'Limite de uso da IA atingido. Aguarde alguns segundos e tente novamente.';
  }
  if (status === 503 || status === 500 || status === 504) {
    return 'O servidor da IA está cheio no momento. Tente novamente em instantes.';
  }
  if (status === 401 || status === 403) {
    return 'Falha de autenticação com o serviço de IA.';
  }
  if (status === 400) {
    return 'O formato do áudio não é suportado ou os dados enviados são inválidos.';
  }
  return 'Não foi possível processar o áudio agora. Tente novamente mais tarde.';
}
export async function processarAudio(audioURI: string, memeType: string = 'audio/mp4'): Promise<ResultadoIA> {

    const URL_API = `https://generativelanguage.googleapis.com/upload/v1beta/files?key=${GEMINI_KEY}`;

    const uploadResul = await FileSystem.uploadAsync(URL_API, audioURI, {
        httpMethod: 'POST',
        uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
        headers: {
            'Content-Type': memeType,
        },
    });

    if (uploadResul.status < 200 || uploadResul.status >= 300) {
        throw new Error(excecao(uploadResul.status));

    }

    const uploadData = JSON.parse(uploadResul.body);
    const fileUri: string = uploadData.file.uri;

    const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${GEMINI_KEY}`,
        {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                contents: [
                    {
                        parts: [
                            {
                                file_data: {
                                    mime_type: memeType,
                                    file_uri: fileUri,
                                },
                            },
                            {
                                text: 'Ouça este áudio de reunião. Devolva um JSON com exatamente duas chaves: "transcricao" (texto completo e fiel do que foi falado) e "resumo" (tópicos principais, decisões tomadas e próximos passos de forma objetiva).',
                            },
                        ],
                    },
                ],
                generationConfig: {
                    responseMimeType: 'application/json',
                },
            }),
        }
    );

    if(!response.ok) {
        const msgText = await response.text();
        throw new Error(excecao(response.status))
    }

    const resposta = await response.json();
    const textJson = resposta.candidates?.[0]?.content?.parts?.[0]?.text

    if (!textJson) {

        throw new Error('A IA não retornou nenhum conteúdo');
    }
    const resultado : ResultadoIA = JSON.parse(textJson)
    return resultado;
}
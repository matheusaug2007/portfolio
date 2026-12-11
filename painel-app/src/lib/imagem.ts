export const TIPOS_IMAGEM = ['image/jpeg', 'image/png', 'image/webp']

// O bucket aceita até 2 MB. Do aparelho entra mais que isso e a gente reduz antes de enviar.
export const LIMITE_ENVIO = 2 * 1024 * 1024
const LIMITE_ENTRADA = 25 * 1024 * 1024
const LADO_MAXIMO = 1600
const ALVO = 1.8 * 1024 * 1024

export interface ImagemPronta {
  blob: Blob
  extensao: 'jpg' | 'png' | 'webp'
  /** Verdadeiro quando o arquivo foi reduzido. */
  reduzida: boolean
}

const EXTENSAO: Record<string, ImagemPronta['extensao']> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

function codificar(tela: HTMLCanvasElement, tipo: string, qualidade: number) {
  return new Promise<Blob | null>((resolve) => tela.toBlob(resolve, tipo, qualidade))
}

/** Confere o arquivo e, se for grande, reduz para caber no limite do envio. */
export async function prepararImagem(arquivo: File): Promise<ImagemPronta> {
  if (!TIPOS_IMAGEM.includes(arquivo.type)) throw new Error('Use uma imagem JPG, PNG ou WebP.')
  if (arquivo.size > LIMITE_ENTRADA) throw new Error('A imagem passa de 25 MB.')

  let imagem: ImageBitmap
  try {
    imagem = await createImageBitmap(arquivo)
  } catch {
    throw new Error('Não foi possível abrir essa imagem.')
  }

  const maior = Math.max(imagem.width, imagem.height)
  if (arquivo.size <= LIMITE_ENVIO && maior <= LADO_MAXIMO) {
    imagem.close()
    return { blob: arquivo, extensao: EXTENSAO[arquivo.type], reduzida: false }
  }

  // Mais de uma volta: primeiro baixa a qualidade, depois o tamanho.
  let escala = Math.min(1, LADO_MAXIMO / maior)
  for (let tentativa = 0; tentativa < 6; tentativa++) {
    const tela = document.createElement('canvas')
    tela.width = Math.max(1, Math.round(imagem.width * escala))
    tela.height = Math.max(1, Math.round(imagem.height * escala))
    const contexto = tela.getContext('2d')!
    contexto.drawImage(imagem, 0, 0, tela.width, tela.height)

    for (const qualidade of [0.86, 0.76, 0.66, 0.56]) {
      const blob = await codificar(tela, 'image/webp', qualidade)
      // Safari antigo devolve PNG quando não sabe gravar WebP: nesse caso vai de JPEG.
      const resultado = blob?.type === 'image/webp' ? blob : await codificar(tela, 'image/jpeg', qualidade)
      if (resultado && resultado.size <= ALVO) {
        imagem.close()
        return { blob: resultado, extensao: EXTENSAO[resultado.type] ?? 'jpg', reduzida: true }
      }
    }
    escala *= 0.8
  }

  imagem.close()
  throw new Error('Não consegui reduzir essa imagem. Tente outra.')
}

/**
 * Endereço para mostrar a imagem antes de enviar. Tem de ser "data:": a segurança do site
 * (img-src) não aceita "blob:", e a prévia ficaria em branco.
 */
export const comoEndereco = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const leitor = new FileReader()
    leitor.onload = () => resolve(String(leitor.result))
    leitor.onerror = () => reject(new Error('Não foi possível mostrar a imagem.'))
    leitor.readAsDataURL(blob)
  })

export const tamanhoLegivel =(bytes: number) =>
  bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB` : `${Math.round(bytes / 1024)} KB`

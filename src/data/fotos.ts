const LADO_MAXIMO = 1600
const QUALIDADE = 0.8

/** Reduz a foto para caber à vontade no telemóvel: uma foto de 5 MB fica com umas centenas de KB. */
export async function comprimirFoto(ficheiro: Blob): Promise<Blob> {
  const url = URL.createObjectURL(ficheiro)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const escala = Math.min(1, LADO_MAXIMO / Math.max(img.naturalWidth, img.naturalHeight))
    const tela = document.createElement('canvas')
    tela.width = Math.round(img.naturalWidth * escala)
    tela.height = Math.round(img.naturalHeight * escala)
    tela.getContext('2d')!.drawImage(img, 0, 0, tela.width, tela.height)
    return await new Promise<Blob>((resolve, reject) =>
      tela.toBlob((b) => (b ? resolve(b) : reject(new Error('Sem imagem'))), 'image/jpeg', QUALIDADE),
    )
  } finally {
    URL.revokeObjectURL(url)
  }
}

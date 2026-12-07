import janviLogo from '../assets/logo.png'

/** The bundled original logo as a data URL (only used when the Janvi install exports its own setup file). */
export async function janviLogoDataUrl(): Promise<string> {
  const blob = await (await fetch(janviLogo)).blob()
  return await new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result))
    r.onerror = () => reject(r.error)
    r.readAsDataURL(blob)
  })
}

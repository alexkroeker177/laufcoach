import { createHmac, timingSafeEqual } from "node:crypto"

export type SignaturErgebnis =
  | { ok: true }
  | { ok: false; grund: "header-fehlt" | "header-kaputt" | "zu-alt" | "falsch" }

export type SignaturOptionen = {
  jetztSek: number
  toleranzSek: number
}

export function pruefeSignatur(
  rohBody: Uint8Array,
  header: string | null,
  schluessel: string,
  { jetztSek, toleranzSek }: SignaturOptionen,
): SignaturErgebnis {
  if (!header) return { ok: false, grund: "header-fehlt" }

  let t: string | undefined
  const signaturen: string[] = []
  for (const teil of header.split(",")) {
    const [name, ...rest] = teil.trim().split("=")
    const wert = rest.join("=")
    if (name === "t") t = wert
    if (name === "v1" && wert) signaturen.push(wert)
  }

  if (!t || !/^\d+$/.test(t) || signaturen.length === 0) {
    return { ok: false, grund: "header-kaputt" }
  }

  if (toleranzSek > 0 && Math.abs(jetztSek - Number(t)) > toleranzSek) {
    return { ok: false, grund: "zu-alt" }
  }

  const erwartet = createHmac("sha256", schluessel).update(`${t}.`).update(rohBody).digest()

  const passt = signaturen.some((sig) => {
    if (!/^[0-9a-f]+$/i.test(sig)) return false
    const erhalten = Buffer.from(sig, "hex")
    return erhalten.length === erwartet.length && timingSafeEqual(erhalten, erwartet)
  })

  return passt ? { ok: true } : { ok: false, grund: "falsch" }
}

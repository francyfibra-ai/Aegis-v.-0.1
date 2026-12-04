/*
  preferenzeLocali.js
  ---------------------------------------------------------------
  Le impostazioni che riguardano solo l'aspetto dell'app su QUESTO
  telefono (per esempio "mostra la settimana sotto il calendario").
  Restano nella memoria del telefono e non vanno nel database: non
  serve cambiare le tabelle, e ogni dispositivo puo' avere le sue.
*/
import { useState } from 'react'

const CHIAVE = 'aegis.aspetto.v1'

function leggiTutte() {
  try {
    return JSON.parse(localStorage.getItem(CHIAVE)) || {}
  } catch {
    return {}
  }
}

export function leggiPreferenzaLocale(nome, predefinito) {
  const tutte = leggiTutte()
  return nome in tutte ? tutte[nome] : predefinito
}

export function salvaPreferenzaLocale(nome, valore) {
  try {
    localStorage.setItem(CHIAVE, JSON.stringify({ ...leggiTutte(), [nome]: valore }))
  } catch {
    // memoria non disponibile: l'impostazione vale finche' l'app resta aperta
  }
}

/** Come useState, ma il valore resta salvato sul telefono. */
export function usaPreferenzaLocale(nome, predefinito) {
  const [valore, setValore] = useState(() => leggiPreferenzaLocale(nome, predefinito))
  function cambia(nuovo) {
    setValore(nuovo)
    salvaPreferenzaLocale(nome, nuovo)
  }
  return [valore, cambia]
}

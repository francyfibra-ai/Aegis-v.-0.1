/*
  adesso.js
  ---------------------------------------------------------------
  Data e ora attuali come testi ('AAAA-MM-GG' e 'HH:MM'), aggiornate
  ogni mezzo minuto: un evento appena scattato cambia stato senza
  dover ricaricare.
*/
import { useEffect, useState } from 'react'
import { dataInTesto } from './modello.js'

function leggi() {
  const d = new Date()
  return {
    data: dataInTesto(d),
    orario: String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'),
  }
}

export function usaAdesso() {
  const [adesso, setAdesso] = useState(leggi)
  useEffect(() => {
    const timer = setInterval(() => setAdesso(leggi()), 30 * 1000)
    return () => clearInterval(timer)
  }, [])
  return adesso
}

/*
  indietro.js
  ---------------------------------------------------------------
  Il tasto "indietro" di Android chiude il pannello aperto, invece di
  uscire dall'app.

  Come funziona: quando un pannello si apre, aggiungiamo una voce alla
  cronologia del browser. Il tasto indietro toglie quella voce e noi
  chiudiamo il pannello. Se il pannello si chiude in altro modo (X,
  tocco fuori), la voce la togliamo noi, cosi' la cronologia resta
  pulita.

  I pannelli si possono sovrapporre (l'editor sopra il pop-up del
  giorno): una pila tiene l'ordine, e il tasto indietro chiude sempre
  quello in cima.
*/
import { useEffect, useRef } from 'react'

const pila = []

// Quante "indietro" abbiamo fatto noi, da non scambiare per il tasto
let daIgnorare = 0

// Il nostro "indietro" non e' immediato: se nel frattempo si apre un
// altro pannello (chiudo il pop-up e apro il piano settimanale), la sua
// voce va aggiunta DOPO, altrimenti l'indietro in sospeso la cancellerebbe.
let vociInAttesa = 0

function aggiungiVoce() {
  window.history.pushState({ aegisPannello: true }, '')
}

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    if (daIgnorare > 0) {
      daIgnorare--
      if (daIgnorare === 0) {
        for (; vociInAttesa > 0; vociInAttesa--) aggiungiVoce()
      }
      return
    }
    const voce = pila.pop()
    if (voce) {
      voce.chiusoDalTasto = true
      voce.chiudi()
    }
  })
}

/**
 * Finche' `aperto` e' true, il tasto indietro chiama `chiudi`.
 */
export function usaTastoIndietro(aperto, chiudi) {
  const rif = useRef(chiudi)
  rif.current = chiudi

  useEffect(() => {
    if (!aperto) return
    const voce = { chiusoDalTasto: false, chiudi: () => rif.current() }
    pila.push(voce)
    if (daIgnorare > 0) vociInAttesa++
    else aggiungiVoce()

    return () => {
      if (voce.chiusoDalTasto) return
      // Chiuso con la X o toccando fuori: togliamo la nostra voce
      const i = pila.indexOf(voce)
      if (i >= 0) pila.splice(i, 1)
      // Se la sua voce non era ancora stata aggiunta, basta non aggiungerla
      if (vociInAttesa > 0) {
        vociInAttesa--
        return
      }
      daIgnorare++
      window.history.back()
    }
  }, [aperto])
}

/*
  PaginaRiepilogo.jsx
  ---------------------------------------------------------------
  La scheda Riepilogo: il riepilogo di un mese (RiepilogoMese.jsx),
  con le frecce per passare da un mese all'altro.

  Nei primi tre giorni del mese si apre sul mese appena finito: e' il
  momento in cui il suo riepilogo e' completo e vale la pena guardarlo.
*/
import { useMemo, useState } from 'react'
import { testoInData, eventoVisibile } from '../lib/modello.js'
import { usaStoricoEventi, usaRisposte, usaMisurazioni } from '../lib/hooks.js'
import { usaAdesso } from '../lib/adesso.js'
import { indicizza, mesePrecedente, meseSuccessivo, NOMI_MESI } from '../lib/calendario.js'
import RiepilogoMese from './RiepilogoMese.jsx'

export default function PaginaRiepilogo() {
  const { eventi, caricamento } = usaStoricoEventi()
  const { risposte } = usaRisposte()
  const { misurazioni } = usaMisurazioni()
  const adesso = usaAdesso()

  const oggiData = testoInData(adesso.data)
  const meseCorrente = { anno: oggiData.getFullYear(), mese: oggiData.getMonth() }
  const [mostrato, setMostrato] = useState(() =>
    oggiData.getDate() <= 3 ? mesePrecedente(meseCorrente.anno, meseCorrente.mese) : meseCorrente
  )

  const indice = useMemo(() => indicizza(risposte, misurazioni), [risposte, misurazioni])

  if (caricamento) return <p className="nota">Carico il riepilogo…</p>

  const nomeMese = NOMI_MESI[mostrato.mese]
  const eCorrente = mostrato.anno === meseCorrente.anno && mostrato.mese === meseCorrente.mese
  const nelFuturo =
    mostrato.anno > meseCorrente.anno || (mostrato.anno === meseCorrente.anno && mostrato.mese > meseCorrente.mese)
  const nessunPiano = !eventi.some(eventoVisibile)

  return (
    <>
      <div className="riga-titolo">
        <h2>Riepilogo</h2>
        {!eCorrente && (
          <button className="pulsante" onClick={() => setMostrato(meseCorrente)}>
            Mese corrente
          </button>
        )}
      </div>

      <div className="scheda selettore-mese">
        <button
          className="pulsante-tondo"
          onClick={() => setMostrato(mesePrecedente(mostrato.anno, mostrato.mese))}
          aria-label="Mese precedente"
        >
          ‹
        </button>
        <h3 className="calendario-titolo">
          {nomeMese.charAt(0).toUpperCase() + nomeMese.slice(1)} {mostrato.anno}
        </h3>
        <button
          className="pulsante-tondo"
          onClick={() => setMostrato(meseSuccessivo(mostrato.anno, mostrato.mese))}
          disabled={eCorrente || nelFuturo}
          aria-label="Mese successivo"
        >
          ›
        </button>
      </div>

      {nessunPiano ? (
        <div className="scheda vuoto">
          <p>Il piano è vuoto: il riepilogo comincia quando ci sono attività in programma.</p>
        </div>
      ) : (
        <RiepilogoMese eventi={eventi} indice={indice} anno={mostrato.anno} mese={mostrato.mese} adesso={adesso} />
      )}
    </>
  )
}

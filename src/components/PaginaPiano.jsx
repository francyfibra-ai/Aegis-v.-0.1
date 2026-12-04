/*
  PaginaPiano.jsx
  ---------------------------------------------------------------
  La schermata principale: il calendario del mese, e basta.

  - Toccando un giorno sale dal basso il suo pop-up (PannelloGiorno.jsx):
    attivita', orari, Fatto / Saltato, e le modifiche al piano.
  - "Oggi" riporta al mese corrente e apre il pop-up di oggi.
  - Se in Setup e' accesa "Mostra settimana sotto il calendario", sotto
    compare la settimana corrente da oggi in poi; i giorni gia' passati
    stanno in un blocco che si apre a richiesta.

  Il riepilogo del mese ha una scheda tutta sua (PaginaRiepilogo.jsx).
  Il piano che si ripete ogni settimana si vede intero da "Tutto il
  piano settimanale", in fondo al pop-up (PianoSettimanale.jsx).
*/
import { useEffect, useMemo, useState } from 'react'
import { testoInData, eventoVisibile } from '../lib/modello.js'
import { usaStoricoEventi, usaRisposte, usaMisurazioni } from '../lib/hooks.js'
import { iscrittoAllePush } from '../lib/push.js'
import { usaStatoSveglia, daQuanto } from '../lib/sveglia.js'
import { usaAdesso } from '../lib/adesso.js'
import { usaTastoIndietro } from '../lib/indietro.js'
import { leggiPreferenzaLocale } from '../lib/preferenzeLocali.js'
import {
  indicizza,
  esitiDelGiorno,
  coloreGiorno,
  settimanaDi,
  mesePrecedente,
  meseSuccessivo,
} from '../lib/calendario.js'
import Calendario from './Calendario.jsx'
import EsitiDelGiorno from './EsitiDelGiorno.jsx'
import PianoSettimanale from './PianoSettimanale.jsx'
import PannelloGiorno, { nomeData } from './PannelloGiorno.jsx'

export default function PaginaPiano({ vaiAlPeso, eventoDaNotifica, utente }) {
  const { eventi, caricamento } = usaStoricoEventi()
  const { risposte } = usaRisposte()
  const { misurazioni } = usaMisurazioni()
  const adesso = usaAdesso()

  const [vista, setVista] = useState('calendario') // oppure 'piano'
  const [selezionato, setSelezionato] = useState(null)
  const [errore, setErrore] = useState('')

  // Dal piano settimanale, il tasto indietro riporta al calendario
  usaTastoIndietro(vista === 'piano', () => setVista('calendario'))

  // Impostazione di Setup, salvata sul telefono
  const [mostraSettimana] = useState(() => leggiPreferenzaLocale('mostraSettimana', false))

  // Il mese mostrato nel calendario: parte da quello corrente
  const oggiData = testoInData(adesso.data)
  const meseCorrente = { anno: oggiData.getFullYear(), mese: oggiData.getMonth() }
  const [mostrato, setMostrato] = useState(meseCorrente)

  const indice = useMemo(() => indicizza(risposte, misurazioni), [risposte, misurazioni])
  const settimana = settimanaDi(adesso.data)

  // Promemoria accesi su questo dispositivo? E la sveglia gira?
  const [promemoriaAttivi, setPromemoriaAttivi] = useState(true)
  useEffect(() => {
    iscrittoAllePush().then(setPromemoriaAttivi)
  }, [])
  const sveglia = usaStatoSveglia(Boolean(utente) && promemoriaAttivi)

  if (caricamento) return <p className="nota">Carico il piano…</p>

  if (vista === 'piano') return <PianoSettimanale onChiudi={() => setVista('calendario')} />

  const pianoVuoto = !eventi.some((e) => !e.archiviatoIl && eventoVisibile(e))

  function vaiAOggi() {
    setMostrato(meseCorrente)
    setSelezionato(adesso.data)
  }

  // La settimana sotto il calendario: da oggi in poi, i giorni passati a parte
  const giorniPassati = settimana.filter((d) => d < adesso.data)
  const giorniDaOggi = settimana.filter((d) => d >= adesso.data)

  function schedaGiorno(data) {
    const esiti = esitiDelGiorno(eventi, indice, data, adesso)
    const { parti } = coloreGiorno(esiti)
    const eOggi = data === adesso.data
    return (
      <section key={data} className={'scheda giorno' + (eOggi ? ' oggi' : '') + (data > adesso.data ? ' futuro' : '')}>
        <div className="intestazione-giorno">
          <h3>
            {nomeData(data)}
            {eOggi && <span className="pillola">oggi</span>}
            {parti.totale > 0 && (
              <span className="conteggio-oggi">
                {parti.fatti}/{parti.totale} fatti
              </span>
            )}
          </h3>
        </div>
        <EsitiDelGiorno
          data={data}
          esiti={esiti}
          onErrore={setErrore}
          vaiAlPeso={vaiAlPeso}
          eventoInEvidenza={eOggi ? eventoDaNotifica : null}
        />
      </section>
    )
  }

  return (
    <>
      <div className="riga-titolo">
        <h2>Piano</h2>
        <button className="pulsante" onClick={vaiAOggi}>
          Oggi
        </button>
      </div>

      {sveglia.stato === 'ferma' && (
        <div className="avviso-sveglia" role="alert">
          <strong>⚠️ I promemoria non stanno partendo</strong>
          <p>
            La sveglia non risponde {daQuanto(sveglia.minutiDaUltimoOk)}. {sveglia.motivo}
          </p>
        </div>
      )}

      {pianoVuoto && (
        <div className="scheda vuoto">
          <p>Il piano è vuoto. Aggiungi gli allenamenti e il controllo del peso per cominciare.</p>
          <div className="pulsantiera">
            <button className="pulsante primario" onClick={() => setVista('piano')}>
              Prepara il piano
            </button>
          </div>
        </div>
      )}

      <Calendario
        anno={mostrato.anno}
        mese={mostrato.mese}
        eventi={eventi}
        indice={indice}
        adesso={adesso}
        settimanaCorrente={settimana}
        selezionato={selezionato}
        onSeleziona={setSelezionato}
        onMesePrima={() => setMostrato(mesePrecedente(mostrato.anno, mostrato.mese))}
        onMeseDopo={() => setMostrato(meseSuccessivo(mostrato.anno, mostrato.mese))}
      />

      {/* --- La settimana corrente, solo se accesa in Setup --- */}
      {mostraSettimana && !pianoVuoto && (
        <>
          <h3 className="titolo-sezione">Questa settimana</h3>
          {errore && <p className="errore">{errore}</p>}
          {giorniPassati.length > 0 && (
            <details className="giorni-passati">
              <summary>
                Giorni passati ({giorniPassati.length})
              </summary>
              {giorniPassati.map(schedaGiorno)}
            </details>
          )}
          {giorniDaOggi.map(schedaGiorno)}
        </>
      )}

      {/* --- Il pop-up del giorno toccato --- */}
      {selezionato && (
        <PannelloGiorno
          data={selezionato}
          eventi={eventi}
          indice={indice}
          adesso={adesso}
          onChiudi={() => setSelezionato(null)}
          vaiAlPeso={vaiAlPeso}
          onApriPiano={() => {
            setSelezionato(null)
            setVista('piano')
          }}
        />
      )}
    </>
  )
}

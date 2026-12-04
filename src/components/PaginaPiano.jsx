/*
  PaginaPiano.jsx
  ---------------------------------------------------------------
  La schermata principale. Dall'alto:
   1. il calendario del mese, con la settimana corrente in evidenza;
   2. la settimana corrente in dettaglio, giorno per giorno, dove si
      segna Fatto / Saltato;
   3. il riepilogo del mese mostrato.

  Toccando un giorno del calendario si apre il suo dettaglio, dove si
  possono segnare o correggere gli esiti di quella data.

  Il piano che si ripete ogni settimana si modifica a parte, dal
  pulsante "Modifica piano" (PianoSettimanale.jsx).
*/
import { useEffect, useMemo, useState } from 'react'
import { giornoDaDataJs, testoInData, dataInTesto, GIORNI, eventoVisibile } from '../lib/modello.js'
import { usaStoricoEventi, usaRisposte, usaMisurazioni } from '../lib/hooks.js'
import { iscrittoAllePush } from '../lib/push.js'
import { usaStatoSveglia, daQuanto } from '../lib/sveglia.js'
import {
  indicizza,
  esitiDelGiorno,
  coloreGiorno,
  settimanaDi,
  mesePrecedente,
  meseSuccessivo,
  NOMI_MESI,
} from '../lib/calendario.js'
import Calendario from './Calendario.jsx'
import EsitiDelGiorno from './EsitiDelGiorno.jsx'
import RiepilogoMese from './RiepilogoMese.jsx'
import PianoSettimanale from './PianoSettimanale.jsx'

/** Data e ora attuali, aggiornate ogni mezzo minuto. */
function usaAdesso() {
  const leggi = () => {
    const d = new Date()
    return {
      data: dataInTesto(d),
      orario: String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'),
    }
  }
  const [adesso, setAdesso] = useState(leggi)
  useEffect(() => {
    const timer = setInterval(() => setAdesso(leggi()), 30 * 1000)
    return () => clearInterval(timer)
  }, [])
  return adesso
}

/** "Lunedì 2 novembre" */
function nomeData(data) {
  const d = testoInData(data)
  return `${GIORNI[giornoDaDataJs(d)].nome} ${d.getDate()} ${NOMI_MESI[d.getMonth()]}`
}

export default function PaginaPiano({ vaiAlPeso, eventoDaNotifica, utente }) {
  const { eventi, caricamento } = usaStoricoEventi()
  const { risposte } = usaRisposte()
  const { misurazioni } = usaMisurazioni()
  const adesso = usaAdesso()

  const [vista, setVista] = useState('calendario') // oppure 'piano'
  const [selezionato, setSelezionato] = useState(null)
  const [errore, setErrore] = useState('')

  // Il mese mostrato nel calendario: parte da quello corrente
  const oggiData = testoInData(adesso.data)
  const [mostrato, setMostrato] = useState({ anno: oggiData.getFullYear(), mese: oggiData.getMonth() })

  const indice = useMemo(() => indicizza(risposte, misurazioni), [risposte, misurazioni])
  const settimana = settimanaDi(adesso.data)

  // Arrivando da una notifica: l'evento di oggi va a schermo, evidenziato
  useEffect(() => {
    if (!eventoDaNotifica) return
    const elemento = document.getElementById('evento-' + eventoDaNotifica)
    if (elemento) elemento.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [eventoDaNotifica, eventi])

  // Promemoria accesi su questo dispositivo? E la sveglia gira?
  const [promemoriaAttivi, setPromemoriaAttivi] = useState(true)
  useEffect(() => {
    iscrittoAllePush().then(setPromemoriaAttivi)
  }, [])
  const sveglia = usaStatoSveglia(Boolean(utente) && promemoriaAttivi)

  if (caricamento) return <p className="nota">Carico il piano…</p>

  if (vista === 'piano') return <PianoSettimanale onChiudi={() => setVista('calendario')} />

  const pianoVuoto = !eventi.some((e) => !e.archiviatoIl && eventoVisibile(e))
  const meseCorrente = { anno: oggiData.getFullYear(), mese: oggiData.getMonth() }
  const mostraCorrente = mostrato.anno === meseCorrente.anno && mostrato.mese === meseCorrente.mese

  // Nei primi tre giorni del mese: il riepilogo del mese appena finito e' pronto
  const appenaFinito = mesePrecedente(meseCorrente.anno, meseCorrente.mese)
  const avvisoRiepilogo = oggiData.getDate() <= 3 && mostraCorrente && !pianoVuoto

  function apriRiepilogoPrecedente() {
    setMostrato(appenaFinito)
    setTimeout(() => document.getElementById('riepilogo-mese')?.scrollIntoView({ behavior: 'smooth' }), 50)
  }

  return (
    <>
      <div className="riga-titolo">
        <div>
          <h2>Piano</h2>
          <p className="nota">Tocca un giorno per vederlo e correggerlo.</p>
        </div>
        <button className="pulsante" onClick={() => setVista('piano')}>
          ✎ Modifica piano
        </button>
      </div>

      {errore && <p className="errore">{errore}</p>}

      {sveglia.stato === 'ferma' && (
        <div className="avviso-sveglia" role="alert">
          <strong>⚠️ I promemoria non stanno partendo</strong>
          <p>
            La sveglia non risponde {daQuanto(sveglia.minutiDaUltimoOk)}. {sveglia.motivo}
          </p>
        </div>
      )}

      {!pianoVuoto && !promemoriaAttivi && (
        <p className="messaggio tenue">
          ⏰ Gli orari sono salvati ma <strong>non ti avvisa ancora nessuno</strong>: i promemoria si
          attivano dalla schermata Setup.
        </p>
      )}

      {avvisoRiepilogo && (
        <button className="avviso-riepilogo" onClick={apriRiepilogoPrecedente}>
          📊 Il riepilogo di <strong>{NOMI_MESI[appenaFinito.mese]}</strong> è pronto
          <span aria-hidden="true">›</span>
        </button>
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
      {!mostraCorrente && (
        <button className="pulsante torna-oggi" onClick={() => setMostrato(meseCorrente)}>
          Torna a oggi
        </button>
      )}

      {/* --- La settimana corrente, in dettaglio --- */}
      <h3 className="titolo-sezione">Questa settimana</h3>
      {settimana.map((data) => {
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
      })}

      {/* --- Il riepilogo del mese mostrato --- */}
      {!pianoVuoto && (
        <RiepilogoMese eventi={eventi} indice={indice} anno={mostrato.anno} mese={mostrato.mese} adesso={adesso} />
      )}

      {/* --- Il dettaglio del giorno toccato --- */}
      {selezionato && (
        <div className="velo" onClick={() => setSelezionato(null)}>
          <div className="pannello" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="titolo-giorno">
            <div className="maniglia" aria-hidden="true" />
            <div className="riga-titolo">
              <h2 id="titolo-giorno">{nomeData(selezionato)}</h2>
              <button className="pulsante" onClick={() => setSelezionato(null)}>
                Chiudi
              </button>
            </div>
            {selezionato > adesso.data && (
              <p className="nota">È un giorno futuro: gli esiti si segnano quando arriva.</p>
            )}
            {errore && <p className="errore">{errore}</p>}
            <EsitiDelGiorno
              data={selezionato}
              esiti={esitiDelGiorno(eventi, indice, selezionato, adesso)}
              onErrore={setErrore}
              vaiAlPeso={() => {
                setSelezionato(null)
                vaiAlPeso?.()
              }}
            />
          </div>
        </div>
      )}
    </>
  )
}

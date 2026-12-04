/*
  PannelloGiorno.jsx
  ---------------------------------------------------------------
  Il pop-up che sale dal basso toccando un giorno del calendario.

  Mostra la data e le attivita' di quel giorno, con orario ed esito, e i
  pulsanti Fatto / Saltato (regole in EsitiDelGiorno.jsx). Da qui si puo'
  anche modificare un'attivita' (toccandola) o aggiungerne una nuova per
  quel giorno della settimana: le modifiche al piano valgono da oggi in
  poi, il passato resta com'era.

  Si chiude con la X, toccando fuori o con il tasto indietro di Android.
*/
import { useState } from 'react'
import { giornoDaDataJs, testoInData, GIORNI } from '../lib/modello.js'
import { creaEvento, aggiornaEvento, eliminaEvento } from '../lib/archivio.js'
import { esitiDelGiorno, NOMI_MESI } from '../lib/calendario.js'
import { usaTastoIndietro } from '../lib/indietro.js'
import EsitiDelGiorno from './EsitiDelGiorno.jsx'
import EditorEvento from './EditorEvento.jsx'

/** "Venerdì 4 dicembre" */
export function nomeData(data) {
  const d = testoInData(data)
  return `${GIORNI[giornoDaDataJs(d)].nome} ${d.getDate()} ${NOMI_MESI[d.getMonth()]}`
}

export default function PannelloGiorno({ data, eventi, indice, adesso, onChiudi, vaiAlPeso, onApriPiano }) {
  const [errore, setErrore] = useState('')
  // { evento } se stiamo modificando, { giorno } se stiamo creando
  const [editor, setEditor] = useState(null)

  usaTastoIndietro(true, onChiudi)

  const giornoSettimana = giornoDaDataJs(testoInData(data))
  const esiti = esitiDelGiorno(eventi, indice, data, adesso)
  const futuro = data > adesso.data
  const passato = data < adesso.data

  async function esegui(azione) {
    try {
      await azione()
      setEditor(null)
      setErrore('')
    } catch (e) {
      setErrore(e.message)
    }
  }

  return (
    <div className="velo" onClick={onChiudi}>
      <div
        className="pannello"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="titolo-giorno"
      >
        <div className="maniglia" aria-hidden="true" />
        <div className="pannello-testa">
          <h2 id="titolo-giorno">
            {nomeData(data)}
            {data === adesso.data && <span className="pillola">oggi</span>}
          </h2>
          <button className="pulsante-chiudi" onClick={onChiudi} aria-label="Chiudi">
            ✕
          </button>
        </div>

        {futuro && <p className="nota">È un giorno futuro: gli esiti si segnano quando arriva.</p>}
        {errore && <p className="errore">{errore}</p>}

        <EsitiDelGiorno
          data={data}
          esiti={esiti}
          onErrore={setErrore}
          vaiAlPeso={() => {
            onChiudi()
            vaiAlPeso?.()
          }}
          onModifica={(evento) => setEditor({ evento })}
        />

        <div className="pannello-azioni">
          <button className="pulsante" onClick={() => setEditor({ giorno: giornoSettimana })}>
            + Aggiungi attività
          </button>
          <button className="pulsante-link" onClick={onApriPiano}>
            Tutto il piano settimanale ›
          </button>
        </div>
        <p className="nota">
          Le attività si ripetono ogni {GIORNI[giornoSettimana].nome.toLowerCase()}. Aggiungerle o
          modificarle vale da oggi in poi
          {passato ? ': questo giorno resta com’era' : ''}.
        </p>
      </div>

      {editor && (
        // Fuori dal pannello, ma dentro al velo: i tocchi non devono
        // arrivare al velo del giorno e chiudere anche quello
        <div onClick={(e) => e.stopPropagation()}>
          <EditorEvento
            evento={editor.evento}
            giornoIniziale={editor.giorno}
            onSalva={(bozza) =>
              esegui(() => (editor.evento ? aggiornaEvento(editor.evento.id, bozza) : creaEvento(bozza)))
            }
            onElimina={(id) => esegui(() => eliminaEvento(id))}
            onChiudi={() => setEditor(null)}
          />
        </div>
      )}
    </div>
  )
}

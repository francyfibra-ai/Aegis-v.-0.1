/*
  PianoSettimanale.jsx
  ---------------------------------------------------------------
  Il piano che si ripete ogni settimana: i sette giorni con i loro
  eventi, da aggiungere, modificare ed eliminare.

  Si apre dal pulsante "Modifica piano" della schermata Piano. Qui non
  si risponde Fatto/Saltato: quello si fa nel calendario, giorno per
  giorno.

  Modificare il piano NON cambia il passato: vedi le regole in cima a
  src/lib/archivio.js.
*/
import { useState } from 'react'
import { GIORNI, tipoEvento, ordinaPerOrario, giornoDiOggi, pianoDiEsempio, eventoVisibile } from '../lib/modello.js'
import { creaEvento, aggiornaEvento, eliminaEvento, sostituisciTutto, infoArchivio } from '../lib/archivio.js'
import { usaEventi } from '../lib/hooks.js'
import EditorEvento from './EditorEvento.jsx'

export default function PianoSettimanale({ onChiudi }) {
  const { eventi: tutti, caricamento } = usaEventi()
  const eventi = tutti.filter(eventoVisibile)

  // { evento } se stiamo modificando, { giorno } se stiamo creando
  const [editor, setEditor] = useState(null)
  const [errore, setErrore] = useState('')
  const oggi = giornoDiOggi()

  async function esegui(azione) {
    try {
      await azione()
      setEditor(null)
      setErrore('')
    } catch (e) {
      setErrore(e.message)
    }
  }

  if (caricamento) return <p className="nota">Carico il piano…</p>

  return (
    <>
      <div className="riga-titolo">
        <div>
          <h2>Piano settimanale</h2>
          <p className="nota">
            {eventi.length === 0
              ? 'Nessun evento ancora.'
              : `${eventi.length} eventi a settimana · ${infoArchivio().etichetta}`}
          </p>
        </div>
        <button className="pulsante" onClick={onChiudi}>
          ‹ Calendario
        </button>
      </div>

      <p className="nota">
        Le modifiche valgono da oggi in poi: i giorni passati restano com'erano.
      </p>

      {errore && <p className="errore">{errore}</p>}

      {eventi.length === 0 && (
        <div className="scheda vuoto">
          <p>
            Il piano è vuoto. Puoi aggiungere gli eventi uno alla volta, oppure partire da un
            piano di esempio e modificarlo.
          </p>
          <div className="pulsantiera">
            <button className="pulsante" onClick={() => esegui(() => sostituisciTutto(pianoDiEsempio()))}>
              Carica piano di esempio
            </button>
            <button className="pulsante primario" onClick={() => setEditor({ giorno: oggi })}>
              Aggiungi il primo evento
            </button>
          </div>
        </div>
      )}

      {GIORNI.map((giorno) => {
        const delGiorno = ordinaPerOrario(eventi.filter((e) => e.giorno === giorno.numero))
        return (
          <section key={giorno.numero} className={'scheda giorno' + (giorno.numero === oggi ? ' oggi' : '')}>
            <div className="intestazione-giorno">
              <h3>
                {giorno.nome}
                {giorno.numero === oggi && <span className="pillola">oggi</span>}
              </h3>
              <button
                className="pulsante-tondo"
                onClick={() => setEditor({ giorno: giorno.numero })}
                aria-label={'Aggiungi evento di ' + giorno.nome}
                title={'Aggiungi evento di ' + giorno.nome}
              >
                +
              </button>
            </div>

            {delGiorno.length === 0 ? (
              <p className="nota">Niente in programma.</p>
            ) : (
              <ul className="lista-eventi">
                {delGiorno.map((evento) => {
                  const tipo = tipoEvento(evento.tipo)
                  return (
                    <li key={evento.id}>
                      <button className="evento" onClick={() => setEditor({ evento })}>
                        <span className="orario">{evento.orario}</span>
                        <span className="barra-tipo" style={{ background: tipo.colore }} aria-hidden="true" />
                        <span className="testo-evento">
                          <strong>{evento.titolo}</strong>
                          <span className="nota">
                            {tipo.emoji} {tipo.nome}
                          </span>
                        </span>
                        <span className="freccia" aria-hidden="true">›</span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        )
      })}

      {editor && (
        <EditorEvento
          evento={editor.evento}
          giornoIniziale={editor.giorno}
          onSalva={(bozza) =>
            esegui(() => (editor.evento ? aggiornaEvento(editor.evento.id, bozza) : creaEvento(bozza)))
          }
          onElimina={(id) => esegui(() => eliminaEvento(id))}
          onChiudi={() => setEditor(null)}
        />
      )}
    </>
  )
}

/*
  EsitiDelGiorno.jsx
  ---------------------------------------------------------------
  Gli eventi in programma in UNA data, ognuno con il suo esito e i
  pulsanti per segnarlo o correggerlo.

  - Fatto / Saltato: si segnano per la data mostrata, non per il piano
    settimanale. Ripremendo lo stesso pulsante la risposta si annulla;
    premendo l'altro si corregge.
  - Il peso non si segna: e' "fatto" se quel giorno c'e' una pesata, e il
    pulsante porta alla schermata dove scriverla.
  - Gli eventi futuri si vedono ma non si segnano.
  - Se c'e' onModifica, toccando l'attivita' si apre l'editor. Le versioni
    gia' archiviate (il piano com'era in passato) non si modificano.
*/
import { tipoEvento, formattaPeso } from '../lib/modello.js'
import { salvaRisposta, eliminaRisposta } from '../lib/archivio.js'

const ETICHETTE = {
  fatto: '✓ Fatto',
  saltato: '× Saltato',
  'non-segnato': 'Da segnare',
  'in-arrivo': 'In arrivo',
}

export default function EsitiDelGiorno({ data, esiti, onErrore, vaiAlPeso, eventoInEvidenza, onModifica }) {
  const ciSonoEventi = esiti.length > 0

  async function rispondi(evento, statoAttuale, stato) {
    try {
      if (statoAttuale === stato) {
        await eliminaRisposta({ evento: evento.id, data })
      } else {
        await salvaRisposta({
          evento: evento.id,
          titolo: evento.titolo,
          data,
          stato,
          // copia di orario e tipo: servono al riepilogo del mese
          orario: evento.orario,
          tipo: evento.tipo,
        })
      }
      onErrore?.('')
    } catch (e) {
      onErrore?.(e.message)
    }
  }

  if (!ciSonoEventi) return <p className="nota">Niente in programma.</p>

  return (
    <ul className="lista-eventi">
      {esiti.map(({ evento, stato, pesata }) => {
        const tipo = tipoEvento(evento.tipo)
        const futuro = stato === 'in-arrivo'
        const modificabile = Boolean(onModifica) && !evento.archiviatoIl
        return (
          <li
            key={evento.id}
            id={'evento-' + evento.id}
            className={eventoInEvidenza === evento.id ? 'in-evidenza' : undefined}
          >
            <Riga
              className={'evento stato-' + stato}
              onClick={modificabile ? () => onModifica(evento) : undefined}
              aria-label={modificabile ? `Modifica ${evento.titolo}, alle ${evento.orario}` : undefined}
            >
              <span className="orario">{evento.orario}</span>
              <span className="barra-tipo" style={{ background: tipo.colore }} aria-hidden="true" />
              <span className="testo-evento">
                <strong>
                  {evento.titolo}
                  {modificabile && <span className="matita" aria-hidden="true"> ✎</span>}
                </strong>
                <span className="nota">
                  {tipo.emoji} {tipo.nome}
                </span>
              </span>
              <span className={'etichetta-esito ' + stato}>
                {pesata ? '✓ ' + formattaPeso(pesata.peso) : ETICHETTE[stato]}
              </span>
            </Riga>

            {!futuro && (
              <div className="controlli-risposta">
                {evento.tipo === 'peso' ? (
                  !pesata && (
                    <button className="risposta-pulsante peso" onClick={() => vaiAlPeso?.()}>
                      ⚖️ Registra il peso
                    </button>
                  )
                ) : (
                  <>
                    <button
                      className={'risposta-pulsante fatto' + (stato === 'fatto' ? ' scelto' : '')}
                      onClick={() => rispondi(evento, stato, 'fatto')}
                      aria-pressed={stato === 'fatto'}
                    >
                      ✓ Fatto
                    </button>
                    <button
                      className={'risposta-pulsante saltato' + (stato === 'saltato' ? ' scelto' : '')}
                      onClick={() => rispondi(evento, stato, 'saltato')}
                      aria-pressed={stato === 'saltato'}
                    >
                      × Saltato
                    </button>
                    {(stato === 'fatto' || stato === 'saltato') && (
                      <span className="nota annulla-suggerimento">tocca di nuovo per annullare</span>
                    )}
                  </>
                )}
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}

/** Un pulsante se l'attivita' si puo' modificare, altrimenti un riquadro fisso. */
function Riga({ onClick, className, children, ...altro }) {
  if (onClick) {
    return (
      <button type="button" className={className} onClick={onClick} {...altro}>
        {children}
      </button>
    )
  }
  return <div className={className + ' statico'}>{children}</div>
}

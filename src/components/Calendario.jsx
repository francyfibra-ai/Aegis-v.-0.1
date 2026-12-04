/*
  Calendario.jsx
  ---------------------------------------------------------------
  La griglia del mese. Ogni casella e' un giorno, colorato secondo
  com'e' andato (regole in coloreGiorno, src/lib/calendario.js):

    verde    tutto fatto
    rosso    tutto saltato
    diviso   esiti misti, in proporzione: verde, rosso e grigio
             per quelli non segnati
    neutro   giorno vuoto, futuro o senza esiti

  Il colore non e' l'unico segnale: sotto al numero c'e' anche il
  conteggio "2/3", per chi non distingue bene i colori.
*/
import { GIORNI } from '../lib/modello.js'
import { grigliaDelMese, coloreGiorno, esitiDelGiorno, NOMI_MESI } from '../lib/calendario.js'

/** Lo sfondo di una casella divisa: strisce in proporzione. */
function sfondoDiviso({ fatti, saltati, nonSegnati, totale }) {
  const f = (fatti / totale) * 100
  const s = f + (saltati / totale) * 100
  return `linear-gradient(to right,
    var(--cal-verde) 0 ${f}%,
    var(--cal-rosso) ${f}% ${s}%,
    var(--cal-grigio) ${s}% 100%)`
}

export default function Calendario({
  anno,
  mese,
  eventi,
  indice,
  adesso,
  settimanaCorrente,
  selezionato,
  onSeleziona,
  onMesePrima,
  onMeseDopo,
}) {
  const settimane = grigliaDelMese(anno, mese)
  const nomeMese = NOMI_MESI[mese]

  return (
    <section className="scheda calendario">
      <div className="calendario-testa">
        <button className="pulsante-tondo" onClick={onMesePrima} aria-label="Mese precedente">‹</button>
        <h3 className="calendario-titolo">
          {nomeMese.charAt(0).toUpperCase() + nomeMese.slice(1)} {anno}
        </h3>
        <button className="pulsante-tondo" onClick={onMeseDopo} aria-label="Mese successivo">›</button>
      </div>

      <div className="calendario-griglia" role="grid" aria-label={`${nomeMese} ${anno}`}>
        <div className="calendario-riga intestazioni" role="row">
          {GIORNI.map((g) => (
            <div key={g.numero} className="calendario-intestazione" role="columnheader" title={g.nome}>
              {g.breve.charAt(0)}
            </div>
          ))}
        </div>

        {settimane.map((settimana, i) => {
          const eCorrente = settimana.some((d) => d && settimanaCorrente.includes(d))
          return (
            <div key={i} className={'calendario-riga' + (eCorrente ? ' corrente' : '')} role="row">
              {settimana.map((data, j) => {
                if (!data) return <div key={j} className="casella vuota" aria-hidden="true" />

                const esiti = esitiDelGiorno(eventi, indice, data, adesso)
                const { colore, parti } = coloreGiorno(esiti)
                const classi = ['casella', colore]
                if (data === adesso.data) classi.push('oggi')
                if (data === selezionato) classi.push('selezionata')
                const numero = Number(data.slice(8))

                return (
                  <button
                    key={j}
                    className={classi.join(' ')}
                    style={colore === 'diviso' ? { background: sfondoDiviso(parti) } : undefined}
                    onClick={() => onSeleziona(data)}
                    aria-label={`${numero} ${nomeMese}: ${descrivi(colore, parti, esiti.length)}`}
                  >
                    <span className="casella-numero">{numero}</span>
                    {parti.totale > 0 && (parti.fatti + parti.saltati > 0) && (
                      <span className="casella-conto">
                        {parti.fatti}/{parti.totale}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          )
        })}
      </div>

      <div className="calendario-legenda" aria-hidden="true">
        <span><i className="punto verde" /> tutto fatto</span>
        <span><i className="punto rosso" /> tutto saltato</span>
        <span><i className="punto diviso" /> misto</span>
      </div>
    </section>
  )
}

/** Il testo letto dai lettori di schermo per una casella. */
function descrivi(colore, parti, inProgramma) {
  if (inProgramma === 0) return 'niente in programma'
  if (colore === 'neutro') return parti.totale === 0 ? 'ancora da fare' : 'nessun esito segnato'
  return `${parti.fatti} fatti, ${parti.saltati} saltati, ${parti.nonSegnati} non segnati`
}

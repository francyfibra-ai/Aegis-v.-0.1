/*
  RiepilogoMese.jsx
  ---------------------------------------------------------------
  Il riepilogo del mese mostrato nel calendario: quanti fatti, saltati
  e non segnati, la percentuale di completamento, l'andamento per
  giorno della settimana, per fascia oraria e per tipo di allenamento,
  e il confronto con il mese precedente.

  Per il mese in corso e' un parziale: contano solo gli eventi di cui
  e' gia' passato il momento. I conti sono in src/lib/calendario.js.

  Le barre sono divise come le caselle del calendario: verde i fatti,
  rosso i saltati, grigio i non segnati. Accanto c'e' sempre la
  percentuale scritta: il colore da solo non basta.
*/
import { GIORNI } from '../lib/modello.js'
import { riepilogoMese, percentuale, mesePrecedente, FASCE, NOMI_MESI } from '../lib/calendario.js'

function Barra({ etichetta, dettaglio, conto }) {
  const perc = percentuale(conto)
  const largo = (n) => (conto.previsti ? (n / conto.previsti) * 100 : 0) + '%'
  return (
    <div className="riga-barra">
      <div className="riga-barra-testo">
        <span>
          {etichetta}
          {dettaglio && <span className="nota"> · {dettaglio}</span>}
        </span>
        <span className="riga-barra-valore">
          {perc === null ? '—' : perc + '%'}
          <span className="nota"> {conto.fatti}/{conto.previsti}</span>
        </span>
      </div>
      <div className="barra" aria-hidden="true">
        <span className="barra-fatti" style={{ width: largo(conto.fatti) }} />
        <span className="barra-saltati" style={{ width: largo(conto.saltati) }} />
        <span className="barra-non-segnati" style={{ width: largo(conto.nonSegnati) }} />
      </div>
    </div>
  )
}

export default function RiepilogoMese({ eventi, indice, anno, mese, adesso }) {
  const corrente = riepilogoMese(eventi, indice, anno, mese, adesso)
  const prima = mesePrecedente(anno, mese)
  const precedente = riepilogoMese(eventi, indice, prima.anno, prima.mese, adesso)

  const { totale } = corrente
  const perc = percentuale(totale)
  const percPrima = percentuale(precedente.totale)
  const nomeMese = NOMI_MESI[mese]
  const nomePrima = NOMI_MESI[prima.mese]

  if (totale.previsti === 0) {
    return (
      <section className="scheda riepilogo" id="riepilogo-mese">
        <h3>Riepilogo di {nomeMese}</h3>
        <p className="nota">
          {adesso.data < `${anno}-${String(mese + 1).padStart(2, '0')}-01`
            ? 'Il mese non è ancora cominciato.'
            : 'Nessun evento in programma da contare.'}
        </p>
      </section>
    )
  }

  // Il confronto: differenza in punti percentuali
  let confronto = null
  if (perc !== null && percPrima !== null) {
    const diff = perc - percPrima
    confronto = {
      diff,
      testo:
        diff === 0
          ? `come ${nomePrima} (${percPrima}%)`
          : `${diff > 0 ? '+' : '−'}${Math.abs(diff)} punti rispetto a ${nomePrima} (${percPrima}%)`,
    }
  }

  return (
    <section className="scheda riepilogo" id="riepilogo-mese">
      <h3>
        Riepilogo di {nomeMese}
        {!corrente.completo && <span className="pillola tenue">finora</span>}
      </h3>

      <div className="riepilogo-principale">
        <div className="riepilogo-percentuale">
          <strong>{perc}%</strong>
          <span className="nota">completato</span>
        </div>
        {confronto && (
          <p className={'riepilogo-confronto ' + (confronto.diff > 0 ? 'meglio' : confronto.diff < 0 ? 'peggio' : '')}>
            {confronto.diff > 0 ? '↑ ' : confronto.diff < 0 ? '↓ ' : '= '}
            {confronto.testo}
          </p>
        )}
      </div>

      <div className="riepilogo-numeri">
        <div className="numero fatti">
          <strong>{totale.fatti}</strong>
          <span>fatti</span>
          <DiffNumero ora={totale.fatti} prima={precedente.totale.fatti} />
        </div>
        <div className="numero saltati">
          <strong>{totale.saltati}</strong>
          <span>saltati</span>
          <DiffNumero ora={totale.saltati} prima={precedente.totale.saltati} />
        </div>
        <div className="numero non-segnati">
          <strong>{totale.nonSegnati}</strong>
          <span>non segnati</span>
          <DiffNumero ora={totale.nonSegnati} prima={precedente.totale.nonSegnati} />
        </div>
      </div>
      <p className="nota">
        Su {totale.previsti} eventi in programma{corrente.completo ? '' : ' fino a oggi'}.
        {precedente.totale.previsti > 0 && ` A ${nomePrima} erano ${precedente.totale.previsti}.`}
      </p>

      <h4>Per giorno della settimana</h4>
      {GIORNI.map((g) =>
        corrente.perGiorno[g.numero].previsti > 0 ? (
          <Barra key={g.numero} etichetta={g.nome} conto={corrente.perGiorno[g.numero]} />
        ) : null
      )}

      <h4>Per orario</h4>
      {FASCE.map((f) =>
        corrente.perFascia[f.id].previsti > 0 ? (
          <Barra key={f.id} etichetta={f.nome} dettaglio={f.descrizione} conto={corrente.perFascia[f.id]} />
        ) : null
      )}

      {corrente.perAllenamento.length > 0 && (
        <>
          <h4>Per allenamento</h4>
          {corrente.perAllenamento.map((a) => (
            <Barra key={a.titolo} etichetta={a.titolo} conto={a} />
          ))}
        </>
      )}

      <div className="calendario-legenda" aria-hidden="true">
        <span><i className="punto verde" /> fatti</span>
        <span><i className="punto rosso" /> saltati</span>
        <span><i className="punto grigio" /> non segnati</span>
      </div>
    </section>
  )
}

/** "+3" / "−2" rispetto al mese prima, piccolo sotto al numero. */
function DiffNumero({ ora, prima }) {
  const d = ora - prima
  if (d === 0) return <span className="nota">= mese prima</span>
  return <span className="nota">{d > 0 ? '+' : '−'}{Math.abs(d)} sul mese prima</span>
}

/*
  calendario.js
  ---------------------------------------------------------------
  I CONTI DIETRO AL CALENDARIO E AL RIEPILOGO DEL MESE.

  Qui non si legge e non si salva niente, e non c'e' interfaccia: solo
  funzioni che ricevono dati e restituiscono risultati. Cosi' le regole
  si provano da sole, senza telefono e senza database.

  LE DATE sono sempre testi 'AAAA-MM-GG' (come dataInTesto in
  modello.js): si confrontano come stringhe e non soffrono di fusi
  orari.
*/
import { giornoDaDataJs, testoInData, dataInTesto, eventoVisibile, ordinaPerOrario } from './modello.js'

export const NOMI_MESI = [
  'gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno',
  'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre',
]

/* ------------------------------------------------------------------
   Date
   ------------------------------------------------------------------ */

/** Sposta una data di n giorni (n puo' essere negativo). */
export function spostaGiorni(data, n) {
  const d = testoInData(data)
  d.setDate(d.getDate() + n)
  return dataInTesto(d)
}

/** Il lunedi' della settimana che contiene questa data. */
export function lunediDi(data) {
  return spostaGiorni(data, -giornoDaDataJs(testoInData(data)))
}

/** Le sette date della settimana che contiene questa data, da lunedi'. */
export function settimanaDi(data) {
  const lunedi = lunediDi(data)
  return Array.from({ length: 7 }, (_, i) => spostaGiorni(lunedi, i))
}

/** Tutte le date di un mese. mese: 0 = gennaio. */
export function dateDelMese(anno, mese) {
  const giorni = new Date(anno, mese + 1, 0).getDate()
  return Array.from({ length: giorni }, (_, i) => dataInTesto(new Date(anno, mese, i + 1)))
}

/**
 * La griglia del mese, a settimane intere da lunedi' a domenica.
 * I giorni fuori dal mese sono null (caselle vuote).
 */
export function grigliaDelMese(anno, mese) {
  const date = dateDelMese(anno, mese)
  const vuoteIniziali = giornoDaDataJs(testoInData(date[0]))
  const caselle = [...Array(vuoteIniziali).fill(null), ...date]
  while (caselle.length % 7 !== 0) caselle.push(null)
  const settimane = []
  for (let i = 0; i < caselle.length; i += 7) settimane.push(caselle.slice(i, i + 7))
  return settimane
}

/** Il mese prima: { anno, mese }. */
export function mesePrecedente(anno, mese) {
  return mese === 0 ? { anno: anno - 1, mese: 11 } : { anno, mese: mese - 1 }
}

/** Il mese dopo: { anno, mese }. */
export function meseSuccessivo(anno, mese) {
  return mese === 11 ? { anno: anno + 1, mese: 0 } : { anno, mese: mese + 1 }
}

/* ------------------------------------------------------------------
   Cosa c'era in programma, e com'e' andata
   ------------------------------------------------------------------ */

/**
 * Era nel piano in quella data?
 * Un evento e' in programma il giorno D se e' gia' attivo e non ancora
 * archiviato: attivoDal <= D < archiviatoIl. Gli eventi salvati prima
 * di avere un periodo (attivoDal vuoto) valgono da sempre.
 */
export function attivoIl(evento, data) {
  const dal = evento.attivoDal || '0000-01-01'
  return dal <= data && (!evento.archiviatoIl || data < evento.archiviatoIl)
}

/** Gli eventi visibili in programma in una data, in ordine d'orario. */
export function eventiDelGiorno(eventi, data) {
  const giorno = giornoDaDataJs(testoInData(data))
  return ordinaPerOrario(
    eventi.filter((e) => e.giorno === giorno && eventoVisibile(e) && attivoIl(e, data))
  )
}

/**
 * Prepara le risposte e le pesate per trovarle in fretta.
 * Da chiamare una volta, non per ogni giorno.
 */
export function indicizza(risposte, misurazioni) {
  return {
    risposte: new Map(risposte.map((r) => [r.evento + '|' + r.data, r])),
    pesate: new Map(misurazioni.map((m) => [m.data, m])),
  }
}

/**
 * Lo stato di ogni evento in programma in una data.
 *
 * Stati possibili:
 *  - 'fatto' / 'saltato'  la risposta registrata
 *  - 'non-segnato'        era ora e non c'e' risposta
 *  - 'in-arrivo'          non e' ancora il momento (giorno futuro, o
 *                         oggi prima dell'orario): non conta ancora
 *
 * Il PESO non si risponde con fatto/saltato: e' "fatto" se quel giorno
 * c'e' una pesata, altrimenti "non segnato". Non puo' essere "saltato".
 *
 * @param adesso { data: 'AAAA-MM-GG', orario: 'HH:MM' }
 */
export function esitiDelGiorno(eventi, indice, data, adesso) {
  return eventiDelGiorno(eventi, data).map((evento) => {
    let stato
    if (evento.tipo === 'peso') {
      const pesata = indice.pesate.get(data)
      stato = pesata ? 'fatto' : 'non-segnato'
      if (!pesata && inArrivo(evento, data, adesso)) stato = 'in-arrivo'
      return { evento, stato, pesata: pesata || null, risposta: null }
    }
    const risposta = indice.risposte.get(evento.id + '|' + data) || null
    if (risposta) stato = risposta.stato
    else stato = inArrivo(evento, data, adesso) ? 'in-arrivo' : 'non-segnato'
    return { evento, stato, risposta, pesata: null }
  })
}

function inArrivo(evento, data, adesso) {
  if (data > adesso.data) return true
  if (data < adesso.data) return false
  return evento.orario > adesso.orario
}

/**
 * Il colore di una casella del calendario.
 *
 *  - 'verde'   tutto fatto
 *  - 'rosso'   tutto saltato
 *  - 'diviso'  esiti misti: le parti sono in proporzione
 *              (fatti, saltati, non segnati)
 *  - 'neutro'  giorno vuoto, futuro, o senza nessun esito segnato
 *
 * Contano solo gli eventi di cui era gia' il momento.
 */
export function coloreGiorno(esiti) {
  const dovuti = esiti.filter((e) => e.stato !== 'in-arrivo')
  const fatti = dovuti.filter((e) => e.stato === 'fatto').length
  const saltati = dovuti.filter((e) => e.stato === 'saltato').length
  const nonSegnati = dovuti.length - fatti - saltati
  const parti = { fatti, saltati, nonSegnati, totale: dovuti.length }

  if (fatti + saltati === 0) return { colore: 'neutro', parti }
  if (fatti === dovuti.length) return { colore: 'verde', parti }
  if (saltati === dovuti.length) return { colore: 'rosso', parti }
  return { colore: 'diviso', parti }
}

/* ------------------------------------------------------------------
   Riepilogo del mese
   ------------------------------------------------------------------ */

/** Mattina, pomeriggio, sera: le fasce del riepilogo per orario. */
export const FASCE = [
  { id: 'mattina', nome: 'Mattina', descrizione: 'prima delle 12' },
  { id: 'pomeriggio', nome: 'Pomeriggio', descrizione: 'dalle 12 alle 18' },
  { id: 'sera', nome: 'Sera', descrizione: 'dalle 18' },
]

export function fasciaDi(orario) {
  if (orario < '12:00') return 'mattina'
  if (orario < '18:00') return 'pomeriggio'
  return 'sera'
}

function contatore() {
  return { previsti: 0, fatti: 0, saltati: 0, nonSegnati: 0 }
}

function conta(c, stato) {
  c.previsti++
  if (stato === 'fatto') c.fatti++
  else if (stato === 'saltato') c.saltati++
  else c.nonSegnati++
}

/** Percentuale di completamento: fatti su previsti, arrotondata. null se nessuno. */
export function percentuale(c) {
  return c.previsti === 0 ? null : Math.round((c.fatti / c.previsti) * 100)
}

/**
 * Il riepilogo di un mese. Contano solo gli eventi di cui e' gia'
 * passato il momento: per il mese in corso e' un parziale.
 *
 * @returns {{
 *   totale, perGiorno: contatore[7] (0 = lunedi'),
 *   perFascia: { mattina, pomeriggio, sera },
 *   perAllenamento: Array<{ titolo, ...contatore }>,
 *   completo: boolean   true se il mese e' gia' finito
 * }}
 */
export function riepilogoMese(eventi, indice, anno, mese, adesso) {
  const totale = contatore()
  const perGiorno = Array.from({ length: 7 }, contatore)
  const perFascia = { mattina: contatore(), pomeriggio: contatore(), sera: contatore() }
  const perAllenamento = new Map()

  const date = dateDelMese(anno, mese)
  for (const data of date) {
    if (data > adesso.data) break
    const giorno = giornoDaDataJs(testoInData(data))
    for (const { evento, stato } of esitiDelGiorno(eventi, indice, data, adesso)) {
      if (stato === 'in-arrivo') continue
      conta(totale, stato)
      conta(perGiorno[giorno], stato)
      conta(perFascia[fasciaDi(evento.orario)], stato)
      // "Per tipo di allenamento": gli allenamenti, raggruppati per titolo
      if (evento.tipo === 'allenamento') {
        const chiave = evento.titolo.trim()
        if (!perAllenamento.has(chiave)) perAllenamento.set(chiave, { titolo: chiave, ...contatore() })
        conta(perAllenamento.get(chiave), stato)
      }
    }
  }

  return {
    totale,
    perGiorno,
    perFascia,
    perAllenamento: [...perAllenamento.values()].sort((a, b) => b.previsti - a.previsti),
    completo: date[date.length - 1] < adesso.data,
  }
}

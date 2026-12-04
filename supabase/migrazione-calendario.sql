-- ==================================================================
--  AEGIS - CALENDARIO: lo storico del piano e degli esiti
-- ==================================================================
--  Cosa cambia, in breve: il calendario deve poter dire, per QUALSIASI
--  data passata, quali eventi erano in programma quel giorno. Finora
--  il passato veniva ricostruito dal piano di oggi: spostando un
--  allenamento dal lunedi' al martedi', anche i lunedi' passati lo
--  "perdevano".
--
--  1. EVENTI: ogni evento ha un periodo di validita'.
--     - attivo_dal:    da quando e' nel piano
--     - archiviato_il: da quando non lo e' piu' (vuoto = e' nel piano)
--     Un evento e' in programma il giorno D se:
--         attivo_dal <= D  e  (archiviato_il vuoto  oppure  archiviato_il > D)
--     Eliminare un evento con un passato lo ARCHIVIA, non lo cancella.
--     Cambiarne giorno, orario o tipo chiude la versione vecchia e ne
--     apre una nuova: i giorni passati restano com'erano.
--
--  2. RISPOSTE: si aggiunge una copia di orario e tipo dell'evento al
--     momento della risposta, per i riepiloghi per orario e per tipo.
--
--  NON CANCELLA NIENTE: aggiunge solo colonne e le riempie.
--  Si puo' rieseguire senza problemi.
-- ==================================================================

-- --- 1. Eventi ------------------------------------------------------
alter table public.eventi add column if not exists attivo_dal date;
alter table public.eventi add column if not exists archiviato_il date;

-- Gli eventi gia' esistenti valgono dal giorno in cui sono stati
-- creati, oppure dalla prima risposta di quella persona se e' piu'
-- vecchia: cosi' i giorni in cui l'app era gia' in uso restano coperti
-- anche se il piano e' stato ricaricato in seguito.
update public.eventi e
set attivo_dal = least(
  (e.creato_il at time zone 'Europe/Rome')::date,
  coalesce(
    (select min(r.data) from public.risposte r where r.utente = e.utente),
    (e.creato_il at time zone 'Europe/Rome')::date
  )
)
where e.attivo_dal is null;

alter table public.eventi alter column attivo_dal set default current_date;
alter table public.eventi alter column attivo_dal set not null;

alter table public.eventi drop constraint if exists eventi_periodo_valido;
alter table public.eventi add constraint eventi_periodo_valido
  check (archiviato_il is null or archiviato_il >= attivo_dal);

-- La sveglia legge solo gli eventi in programma: un indice su quelli.
create index if not exists eventi_nel_piano
  on public.eventi (utente) where archiviato_il is null;

-- --- 2. Risposte ----------------------------------------------------
alter table public.risposte add column if not exists orario text;
alter table public.risposte add column if not exists tipo text;

update public.risposte r
set orario = e.orario, tipo = e.tipo
from public.eventi e
where e.id = r.evento and (r.orario is null or r.tipo is null);

-- Le regole di protezione restano quelle di prima: ognuno vede e
-- modifica solo le proprie righe (vedi schema.sql).

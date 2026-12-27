# Cucù Bau

App web (PWA) di giochi per bambini di circa 2 anni. Si installa sul telefono, funziona offline e non ha pubblicità, acquisti o raccolta dati.

| Gioco | Cosa si fa |
|---|---|
| Animali | Si tocca un animale: fa il suo verso, poi una voce ne dice il nome |
| Sirene | Polizia, ambulanza, pompieri, elicottero, treno, trattore, aereo e macchina attraversano la scena |
| Colori | Si scoppia il palloncino del colore richiesto |
| Puzzle | Ombre da riempire e figure da ricomporre in 2 o 4 pezzi |
| Bolle | Si scoppiano le bolle per liberare animali e oggetti |
| Chi è? | Si ascolta un verso e si sceglie tra due animali |
| Cucù | Si scoprono gli animali nascosti dietro i cespugli |
| Musica | Xilofono a 8 note, suonabile con più dita |

Non si perde mai e non c'è un tempo limite. Tenendo premuto per un secondo e mezzo il pulsante in alto a sinistra nella schermata iniziale si apre il pannello per i grandi (volume, voce, installazione).

## Provarla sul computer

```sh
python3 -m http.server 8000
```

Poi apri <http://localhost:8000>. Non c'è nulla da compilare.

## Pubblicarla

Settings › Pages › Deploy from a branch › `main` / `(root)`.

## Aggiungere un animale

1. Metti `img/nome.svg` e `audio/nome.mp3`.
2. Aggiungi una riga ad `ANIMALI` in `app.js`.
3. Aggiungi i due file all'elenco in `sw.js` e cambia `VERSIONE`.

`VERSIONE` va cambiata a ogni modifica, altrimenti chi ha già installato l'app continua a vedere quella vecchia.

## Crediti

Vedi [CREDITI.md](CREDITI.md).

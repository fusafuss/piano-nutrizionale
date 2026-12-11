# Piano nutrizionale: messa online

App statica, senza database: le spunte e il diario restano nel browser.

1. **GitHub**: questo repository contiene tutti i file (`index.html`, `manifest.webmanifest`, icone).
2. **Vercel** (vercel.com) > Add New > Project > importa il repository. Framework: *Other*, nessun build command. Deploy.
3. Sul telefono apri il link e scegli *Aggiungi a schermata Home* per installarla come app.

## Ricerca web degli alimenti (opzionale)

La funzione `api/cerca.js` cerca su Google (tramite Serper.dev) i valori nutrizionali per 100 g.

1. Crea un account gratuito su **serper.dev** e copia la tua API key.
2. In **Vercel** > progetto > *Settings > Environment Variables* aggiungi `SERPER_API_KEY` con la chiave (tutti gli ambienti).
3. *Deployments* > ultimo deploy > *Redeploy*. La chiave resta su Vercel e non finisce nel repository.

Senza chiave l'app usa Open Food Facts.

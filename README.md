# Magia Goal

**Magia Goal** (`com.ricrug.MagiaGoal`) è un videogioco di calcio arcade **3D isometrico** 100% copyfree sviluppato da Emma, progettato per funzionare su **Web**, come **PWA** installabile anche offline (inclusa la pubblicazione su GitHub Pages) e come app nativa **Android** tramite Capacitor.

---

## Modalità di Gioco e Meccaniche

### Struttura della Partita
- **Formati**: partite **3v3** o **6v6** contro l'intelligenza artificiale.
- **Durata**: match da **90**, **120** o **180** secondi.
- **Difficoltà IA**: tre livelli progressivi (**Apprendista**, **Incantatore**, **Leggenda**) con reattività, posizionamento e uso dei poteri crescenti e moltiplicatore di punteggio dedicato.
- **Punteggi e Storico**: calcolo automatico dei punti partita (gol, gol magici, passaggi, palle rubate e bonus difficoltà) con salvataggio locale dello storico.

### Fazioni e Personaggi (12 Giocatrici)
Ogni fazione schiera 6 giocatrici con ruolo (*Attaccante*, *Regista*, *Difensore*), statistiche (*Velocità*, *Tiro*, *Magia*) e un **Potere Magico unico**:

- **Fate Solari** — dotate di **modalità Salto e Volo con le Ali**:
  - **Bluma** (*Colpo della Fenice*): tiro infuocato ad altissima velocità.
  - **Estelle** (*Bagliore Solare*): scatto abbagliante che accelera la squadra e stordisce le rivali vicine.
  - **Fiora** (*Rete di Liane*): cerchio di liane che rallenta le avversarie.
  - **Musia** (*Onda Sonica*): impulso acustico che respinge le rivali e sottrae il pallone a distanza.
  - **Tekna** (*Teletrasporto Quantico*): balzo istantaneo verso la sfera o l'area avversaria.
  - **Alya** (*Onda Cristallina*): scudo energetico e tiro ad effetto con rimbalzo elastico.
- **Streghe d'Ombra**:
  - **Ixia** (*Lancia Glaciale*): tiro congelante che lascia una scia di ghiaccio.
  - **Darcia** (*Miraggio Oscuro*): scatto ombra spiazzante per eludere la marcatura.
  - **Stormia** (*Vortice Fulmineo*): ciclone elettrico che attira la sfera e sbalza le avversarie.
  - **Selenia** (*Sigillo Arcano*): rune d'ombra che rallentano la squadra rivale nella zona.
  - **Diaspra** (*Dardo di Rubino*): rilancio cristallino perforante a lunga gittata.
  - **Kalyra** (*Balzo Ferino*): scatto rapido per intercettare i passaggi.

### Salto e Volo delle Fate
Le giocatrici delle **Fate Solari** dispongono di mobilità verticale tridimensionale:
- **Salto rapido** (tocco breve): permette di superare le scivolate avversarie a terra e colpire palloni alti.
- **Volo con le ali** (pressione prolungata): mantiene la fata sospesa in aria fino all'esaurimento dell'energia alare, con velocità orizzontale potenziata, scia di particelle, ombra dinamica sul terreno e possibilità di intercettare la sfera o calciare al volo verso la porta.
- **Ricarica automatica**: l'energia di volo si rigenera rapidamente quando la giocatrice torna sul terreno.

### Tiro Mirato con Traiettoria e Azioni in Campo
- **Mira e Potenza del Tiro**: tenendo premuto il tasto o pulsante di **Tiro**, appare sul campo l'anteprima 3D della traiettoria balistica orientabile in tempo reale tramite i controlli direzionali; al rilascio parte il calcio.
- **Passaggio e Cambio Giocatrice**: passaggio mirato verso la compagna più smarcata in possesso di palla, oppure cambio rapido alla giocatrice attiva più vicina al pallone quando si è senza palla.
- **Scivolata Difensiva**: contrasto rapido a terra per rubare il pallone (non colpisce le fate in volo ad alta quota).
- **Scatto Rapido**: accelerazione temporanea per attaccare lo spazio o recuperare in difesa.
- **Potere Magico**: attivabile al caricamento della barra magia con effetti visivi e fisici dedicati.

### Stadi Fluttuanti
Quattro arene 3D con estetica e parametri fisici distinti (`gravityScale` e `ballSpeedBonus`):
1. **Cortile Celeste di Altea** (*Accademia delle Fate*) — fisica bilanciata standard.
2. **Cittadella di Nubiluna** (*Roccaforte delle Streghe*) — gravità leggermente ridotta e pallone più veloce.
3. **Colosseo di Fontearsa** (*Arena Solare*) — gravità più decisa per rimbalzi rapidi.
4. **Lago di Chiararocca** (*Santuario di Cristallo*) — gravità leggera ideale per pallonetti e gioco aereo.

### Personalizzazione Completa (Copyfree)
Dalla schermata di preparazione partita e dalla sezione **Personalizza** è possibile configurare:
- Colori della divisa, stile delle ali e skin della sfera magica.
- Composizione della squadra (3 o 6 giocatrici) e capitana.
- **Modifica libera dei nomi** di fazioni, tutti i 12 personaggi e tutti i 4 stadi, persistita automaticamente in locale.

---

## Controlli

| Azione | Tastiera (Desktop) | Touch (Mobile / Android) |
| :--- | :--- | :--- |
| Movimento / Mira tiro | `W A S D` o Frecce direzionali | Joystick virtuale sinistro |
| Tira (tieni per mirare) / Scivolata senza palla | `K` o `Invio` | Pulsante **Tira** / **Scivolata** |
| Passa / Cambia giocatrice | `J` | Pulsante **Passa** / **Cambia** |
| Salta / Vola (solo Fate) | `Spazio` o `V` (tieni per volare) | Pulsante **Salta / Volo** con indicatore energia |
| Scivolata rapida | `F` o `C` | Pulsante dedicato senza palla |
| Scatto | `Shift` o `L` | Pulsante **Scatto** |
| Potere Magico | `E` o `Q` | Pulsante **Magia** |
| Pausa | `Esc` | Icona **Pausa** nell'HUD |

---

## Tecnologie Utilizzate

### Stack Applicativo & Rendering
- **React 19** + **TypeScript**: interfaccia modulare a componenti, menu di configurazione, HUD live con radar tattico, modali pausa e riepilogo partita.
- **Three.js**: motore 3D WebGL isometrico (`MagiaSoccerEngine`) con modelli articolati procedurali (`character3DBuilder`), stadi sospesi, telecamera dinamica, scie particellari, indicatore della traiettoria di tiro e fisica 3D/collisioni aeree.
- **Tailwind CSS v4** (`@tailwindcss/vite`) + **Lucide React** + **Motion**: stile dark arcade ad alto contrasto, controlli touch accessibili e icone vettoriali.
- **Web Audio API** (`ArcadeSoundEngine`): sintetizzatore audio procedurale in tempo reale (nessun file audio statico esterno) per tiri, passaggi, rimbalzi, scivolate sull'erba, salto e battito d'ali, incantesimi, fischietto arbitrale, boato al gol e sottofondo continuo da stadio a basso volume.

### PWA & Persistenza Locale
- **Vite** + **`vite-plugin-pwa`** (Workbox): generazione automatica del Web App Manifest e del Service Worker con caching offline di asset, script e font.
- **`localStorage`**: salvataggio persistente su dispositivo di squadre, personalizzazioni dei nomi e storico dei punteggi.

### Android Nativo & CI/CD
- **Capacitor 7** (`@capacitor/core`, `@capacitor/android`, `@capacitor/cli`): impacchettamento dell'app web in progetto Android nativo sotto package ID `com.ricrug.MagiaGoal` (Java 21 + Gradle).
- **GitHub Actions**:
  - `.github/workflows/deploy-gh-pages.yml`: build della PWA con `GITHUB_PAGES=true` e pubblicazione automatica su **GitHub Pages**.
  - `.github/workflows/release-android-apk.yml`: build web + `npx cap sync android`, compilazione Gradle (`assembleDebug` e `assembleRelease`) e pubblicazione automatica della **GitHub Release** con i file `.apk`.

---

## Struttura Principale del Progetto

- `src/engine/MagiaSoccerEngine.ts`: simulazione fisica 3D, IA avversaria e compagne, gestione salto/volo, traiettoria di tiro e rendering Three.js.
- `src/engine/character3DBuilder.ts`: generazione procedurale dei modelli 3D articolati, ali, divise e ombre.
- `src/engine/soundEffects.ts`: motore audio procedurale e sottofondo da stadio.
- `src/data/gameData.ts`: definizione di personaggi, poteri, stadi, skin e helper per i nomi personalizzati.
- `src/components/`: interfacce per setup partita, personalizzazione, classifica locale, arena, controlli mobile e installazione PWA.
- `android/`: progetto Android nativo gestito tramite Capacitor (`com.ricrug.MagiaGoal`).

---

## Script Disponibili

```bash
# Avvio server di sviluppo locale (porta 3000)
npm run dev

# Verifica TypeScript
npm run lint

# Build produzione web / PWA
npm run build

# Build PWA per GitHub Pages
npm run build:gh-pages

# Build web e sincronizzazione asset su progetto Android Capacitor
npm run build:android
```

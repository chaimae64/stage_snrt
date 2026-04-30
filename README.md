#  Bibliothèque Numérique des Archives Sonores — SNRT

> Projet de stage ouvrier | École des Sciences de l'Information (ESI) | 2024–2025  
> Réalisé par **Chaimae BOULAID** 

---

##  Présentation du projet

Ce projet a été développé dans le cadre d'un stage ouvrier à la **Société Nationale de Radiodiffusion et de Télévision (SNRT)**, organisme public marocain fondé en 1928, acteur majeur du paysage audiovisuel national.

L'objectif est de concevoir et développer une **bibliothèque numérique moderne** permettant la gestion, la transcription automatique et l'exploitation efficace du patrimoine sonore de la SNRT — des milliers d'heures d'enregistrements (interviews, musique, émissions culturelles) archivés depuis 1928.

### Problématique

> Comment adopter les nouvelles technologies web et d'intelligence artificielle pour créer une bibliothèque numérique permettant la **gestion automatisée**, la **transcription intelligente** et l'**exploitation efficace** du patrimoine sonore de la SNRT ?

---

##  Fonctionnalités principales

| Fonctionnalité | Description |
|---|---|
| 🔍 **Surveillance automatique** | Détection automatique des nouveaux fichiers audio déposés dans le watchfolder |
| 🏷️ **Gestion des métadonnées** | Extraction et structuration automatique (titre, auteur, date, catégorie) depuis Excel |
| 🤖 **Transcription IA** | Transcription automatique audio → texte via **OpenAI Whisper** (arabe, français, amazigh) |
| 🔎 **Recherche intelligente** | Recherche avancée multicritères dans les métadonnées et le contenu transcrit |
| 🎵 **Lecteur audio intégré** | Interface avec visualisation waveform et lecture directe |
| 📊 **Statistiques & Analytics** | Tableau de bord avec répartition par catégorie, auteur et évolution temporelle |

---

##  Architecture technique

L'application suit une architecture **client-serveur** basée sur une communication via **API REST**.

```
┌─────────────────┐     HTTP/REST      ┌──────────────────┐
│   React.js      │ ◄─────────────────► │   Spring Boot    │
│   (Frontend)    │                     │   (Backend)      │
└─────────────────┘                     └────────┬─────────┘
                                                 │
                                    ┌────────────┼────────────┐
                                    ▼            ▼            ▼
                              ┌──────────┐ ┌─────────┐ ┌──────────┐
                              │ MongoDB  │ │ Whisper │ │Watchfolder│
                              │ (NoSQL)  │ │  (IA)   │ │ (Python) │
                              └──────────┘ └─────────┘ └──────────┘
```

### Composants

- **Watchfolder (Python)** — Surveillance continue du dossier, détection des nouveaux fichiers `.wav` / `.mp3`, extraction des métadonnées depuis `meta_data.xlsx`
- **Whisper AI (Python)** — Transcription automatique multilingue, précision > 85% (arabe) / > 92% (français)
- **Spring Boot (Java)** — Logique métier, API REST (`/audios`, `/search`, `/upload`), réponses JSON
- **MongoDB** — Stockage flexible des fichiers audio, métadonnées et transcriptions
- **React.js** — Interface utilisateur moderne avec Material-UI, TailwindCSS et Waveform.js

---

## 🗂️ Structure du projet

```
projet/
├── backend/
│   └── src/main/java/com/example/audioapi/
│       ├── controller/
│       │   ├── AudioController.java
│       │   └── HomeController.java
│       ├── model/
│       │   └── Audio.java
│       ├── repository/
│       │   └── AudioRepository.java
│       ├── service/
│       │   └── AudioService.java
│       └── AudioApiApplication.java
│
├── data/
│   ├── excel/
│   │   └── meta_data.xlsx
│   └── watchfolder/
│       ├── watchfolder.py
│       ├── transcribe_audio.py
│       └── init.py
│
└── react-app/
    ├── public/
    │   └── index.html
    └── src/
        ├── components/
        │   ├── AudioDetails.js
        │   ├── AudioList.js
        │   ├── AudioPlayer.js
        │   ├── Navbar.js
        │   └── SearchBar.js
        ├── pages/
        │   └── api.js
        ├── App.js
        └── index.js
```

---

##  Stack technologique

| Couche | Technologie | Rôle |
|---|---|---|
| **Frontend** | React.js, Material-UI, TailwindCSS, Waveform.js | Interface utilisateur |
| **Backend** | Spring Boot (Java) | API REST & logique métier |
| **Base de données** | MongoDB | Stockage NoSQL |
| **Transcription IA** | OpenAI Whisper | Audio → Texte multilingue |
| **Automatisation** | Python (watchdog) | Surveillance & orchestration |

---

##  Modèle de données — Entité `Audio`

```json
{
  "id": "string",
  "titre": "string",
  "auteur": "string",
  "categorie": "string",
  "dateEnregistrement": "Date",
  "duree": "string",
  "cheminFichier": "string",
  "format": "string",
  "transcription": "string",
  "metadonneesId": "string"
}
```

---

##  Endpoints API REST

| Méthode | Endpoint | Description |
|---|---|---|
| `GET` | `/audios` | Liste paginée des archives |
| `GET` | `/audios/{id}` | Détail d'un enregistrement |
| `GET` | `/search` | Recherche multicritères |
| `POST` | `/upload` | Ajout d'un fichier audio |

---

##  Performances & Métriques

| Indicateur | Valeur |
|---|---|
| Archives traitées | ~18 enregistrements |
| Précision Whisper (Arabe) | > 85% |
| Précision Whisper (Français) | > 92% |
| Temps de transcription | 10s – 5min (pour 1min à 1h d'audio) |
| Temps de réponse API | < 200ms |
| Temps de recherche MongoDB | < 500ms |

---

##  Flux de traitement automatique

```
1. Admin dépose un fichier audio dans watchfolder/
        ↓
2. watchfolder.py détecte le nouveau fichier
        ↓
3. Chargement du modèle Whisper
        ↓
4. Transcription automatique audio → texte
        ↓
5. Extraction des métadonnées depuis meta_data.xlsx
        ↓
6. Insertion dans MongoDB (audio + métadonnées + transcription)
        ↓
7. Notification APIController → mise à jour interface
        ↓
8. Fichier disponible dans la bibliothèque numérique ✅
```

---

##  Acteurs du système

**L'Utilisateur**
- Consulte la liste des archives sonores
- Recherche par titre, auteur ou transcription
- Écoute les enregistrements avec visualisation waveform
- Filtre par catégorie et lit les transcriptions

**L'Administrateur**
- Ajoute de nouveaux fichiers audio
- Met à jour les métadonnées dans Excel
- Consulte les statistiques de la collection
- Vérifie les transcriptions générées

---

##  Perspectives d'évolution

1. **Modèles IA avancés** — Support des dialectes arabes régionaux via Whisper multilingue étendu
2. **Reconnaissance des locuteurs** — Identification automatique des voix (Speaker ID)
3. **Authentification & Rôles** — Gestion admin / archiviste / consultant
4. **Intégration inter-archives** — Interconnexion avec d'autres archives nationales marocaines

---

##  Informations académiques

| Champ | Détail |
|---|---|
| Établissement | École des Sciences de l'Information (ESI) — ISCHOOL.MA |
| Organisme d'accueil | SNRT — Société Nationale de Radiodiffusion et de Télévision |
| Année universitaire | 2024–2025 |

---

*Projet réalisé dans le cadre du stage ouvrier — ESI 2024-2025*

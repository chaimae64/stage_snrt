import os
import sys
import time
import pandas as pd
from watchdog.observers import Observer
from watchdog.events import FileSystemEventHandler
from pymongo import MongoClient

# 📍 Ajouter le chemin racine du projet pour que l'import fonctionne
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')))

# ✅ Import de la fonction de transcription
from backend.transcriber.transcribe_audio import transcribe_audio

# 🛠️ Config
AUDIO_FOLDER = r"C:/Users/21260/stage/data/watchfolder"
EXCEL_FILE = r"C:/Users/21260/stage/data/excel/meta_data.xlsx"
MONGO_URI = "mongodb://localhost:27017/"
DB_NAME = "audio_db"
COLLECTION_NAME = "audios"

# 📊 Charger le fichier Excel
df_meta = pd.read_excel(EXCEL_FILE)

# 🌐 Connexion MongoDB
client = MongoClient(MONGO_URI)
collection = client[DB_NAME][COLLECTION_NAME]

# 🧠 Handler pour les nouveaux fichiers
class AudioHandler(FileSystemEventHandler):
    def on_created(self, event):
        if not event.is_directory and event.src_path.endswith((".mp3", ".wav")):
            filename = os.path.basename(event.src_path)
            print(f"[NOUVEAU FICHIER] {filename}")

            # Chercher les métadonnées dans le fichier Excel
            meta = df_meta[df_meta["soundfile_name"] == filename]
            if not meta.empty:
                doc = meta.iloc[0].to_dict()
                doc["file_path"] = event.src_path
                collection.insert_one(doc)
                print(f"[✅ INSÉRÉ DANS MONGO] {doc}")

                # 👉 Transcription
                print("[DEBUG] Fonction appelée")
                print("Fichier audio :", event.src_path)
                print("Métadonnées :", doc)
                transcribe_audio(event.src_path, doc)
            else:
                print(f"[⚠️ PAS DE MÉTADONNÉES] {filename}")

# 🚀 Démarrer le watcher
if __name__ == "__main__":
    print("🎧 Surveillance du dossier en cours...")
    observer = Observer()
    observer.schedule(AudioHandler(), path=AUDIO_FOLDER, recursive=False)
    observer.start()

    try:
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        observer.stop()
    observer.join()

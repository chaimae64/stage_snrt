import sys
import os
import time
from watchdog.observers import Observer
from watchdog.events import FileSystemEventHandler
from metadata_reader import get_metadata_for_file
from backend.transcriber.transcribe_audio import transcribe_audio
# Aller à la racine du projet automatiquement
BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
WATCHFOLDER = os.path.join(BASE_DIR, 'data', 'watchfolder')

print("[INFO] Surveillance du dossier :", WATCHFOLDER)

class WatcherHandler(FileSystemEventHandler):
    def on_created(self, event):
        if event.is_directory or not event.src_path.endswith('.wav'):
            return
        filename = os.path.basename(event.src_path)
        print(f"[INFO] Nouveau fichier détecté : {filename}")
        
        metadata = get_metadata_for_file(filename)
        if metadata:
            print("[INFO] Métadonnées trouvées :", metadata)
        else:
            print("[WARN] Aucune métadonnée trouvée dans Excel.")
        
        transcribe_audio(event.src_path, metadata)

if __name__ == "__main__":
    print("[INFO] Démarrage du watcher...")
    observer = Observer()
    observer.schedule(WatcherHandler(), WATCHFOLDER, recursive=False)
    observer.start()

    try:
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        observer.stop()
    observer.join()

import os
import sys
import time
import tempfile
import subprocess
import datetime
from typing import List, Optional

import whisper
import imageio_ffmpeg as ioffmpeg
from pymongo import MongoClient
from multiprocessing import Pool, cpu_count

# =========================
# Paramètres ajustables
# =========================
MODEL_NAME = "base"            # "base" pour vitesse, "small" plus précis
SEGMENT_SECONDS = 60           # 30–90 recommandé
MAX_WORKERS_CAP = 6            # limite haute des workers CPU
RETRY_OPEN_SECONDS = 90        # attendre que le .wav soit libéré par Windows
RETRY_SLEEP = 0.5              

# =========================
# MongoDB
# =========================
client = MongoClient("mongodb://localhost:27017/")
db = client["audio_db"]
collection = db["transcriptions"]

# =========================
# Globals pour les workers
# =========================
_MODEL = None
_DEVICE = "cpu"
_FFMEG_EXE = ioffmpeg.get_ffmpeg_exe()

def _init_worker(model_name: str):
    """Initialise le modèle Whisper UNE SEULE FOIS par process worker."""
    global _MODEL
    if _MODEL is None:
        _MODEL = whisper.load_model(model_name)

def _wait_for_file_ready(path: str, timeout: int = RETRY_OPEN_SECONDS) -> bool:
    """Boucle jusqu’à pouvoir ouvrir le fichier en lecture binaire (verrou Windows)."""
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with open(path, "rb"):
                return True
        except Exception:
            time.sleep(RETRY_SLEEP)
    return False

def _run_ffmpeg(cmd: List[str]) -> None:
    """Exécute FFmpeg et lève une Exception si retour != 0."""
    proc = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    _, err = proc.communicate()
    if proc.returncode != 0:
        raise RuntimeError(f"FFmpeg failed (code {proc.returncode}).\nCommand: {' '.join(cmd)}\nStderr:\n{err.decode(errors='ignore')}")

def _ffmpeg_split(input_wav: str, out_dir: str, seg_seconds: int) -> List[str]:
    """Convertit -> 16kHz mono PCM puis découpe en segments."""
    out_pattern = os.path.join(out_dir, "part_%03d.wav")
    cmd = [
        _FFMEG_EXE, "-y",
        "-i", input_wav,
        "-ac", "1",
        "-ar", "16000",
        "-c:a", "pcm_s16le",
        "-f", "segment",
        "-segment_time", str(seg_seconds),
        out_pattern
    ]
    _run_ffmpeg(cmd)
    parts = sorted(
        os.path.join(out_dir, f) for f in os.listdir(out_dir)
        if f.lower().endswith(".wav") and f.startswith("part_")
    )
    return parts

def _ffmpeg_full_to_pcm16(input_wav: str, out_wav: str) -> None:
    """Fallback : convertit l’audio complet en 16kHz mono PCM."""
    cmd = [
        _FFMEG_EXE, "-y",
        "-i", input_wav,
        "-ac", "1",
        "-ar", "16000",
        "-c:a", "pcm_s16le",
        out_wav
    ]
    _run_ffmpeg(cmd)

def _is_silent_wav(wav_path: str) -> bool:
    """Détecte si le segment est silencieux (seuil -50 dB)."""
    cmd = [
        _FFMEG_EXE, "-i", wav_path, "-af", "volumedetect", "-f", "null", "NUL" if os.name == "nt" else "/dev/null"
    ]
    proc = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    _, err = proc.communicate()
    text = err.decode(errors="ignore")
    return ("mean_volume: -inf" in text) or ("max_volume: -inf" in text) or ("mean_volume: -" in text and "mean_volume: -50." in text)

def _transcribe_one(args) -> str:
    """Transcrit un segment : arabe, français ou auto-détection."""
    segment_path, lang = args
    global _MODEL
    try:
        if _is_silent_wav(segment_path):
            return ""
        # Si langue connue ("ar" ou "fr")
        if lang in ("ar", "fr"):
            res = _MODEL.transcribe(
                segment_path,
                language=lang,
                fp16=False,
                verbose=False,
                condition_on_previous_text=False,
                without_timestamps=True
            )
        else:
            # 🔹 Mode auto-détection (language=None)
            res = _MODEL.transcribe(
                segment_path,
                language=None,
                fp16=False,
                verbose=False,
                condition_on_previous_text=False,
                without_timestamps=True
            )
        return (res.get("text") or "").strip()
    except Exception as e:
        sys.stderr.write(f"[WARN] Transcription segment échouée: {segment_path} :: {e}\n")
        return ""

def transcribe_audio(filepath: str, metadata: dict, lang: Optional[str] = None) -> None:
    """
    Pipeline complet : découpe, transcrit en parallèle, insère dans MongoDB.
    lang = "ar" → arabe
    lang = "fr" → français
    lang = None → auto-détection
    """
    print("[DEBUG] Fonction appelée")
    print(f"Fichier audio : {filepath}")
    print(f"Métadonnées : {metadata}")
    print(f"Langue demandée : {lang or 'auto-détection'}")

    if not filepath.lower().endswith(".wav"):
        print("[INFO] Fichier ignoré (pas .wav)")
        return

    if not _wait_for_file_ready(filepath, timeout=RETRY_OPEN_SECONDS):
        print(f"[ERREUR] Fichier verrouillé trop longtemps, abandon : {filepath}")
        return

    with tempfile.TemporaryDirectory(prefix="whisp_seg_") as tmpdir:
        print(f"[INFO] Découpage de {filepath} en segments de {SEGMENT_SECONDS}s…")
        segments: List[str] = []
        try:
            segments = _ffmpeg_split(filepath, tmpdir, SEGMENT_SECONDS)
        except Exception as e:
            sys.stderr.write(f"[WARN] Découpage impossible, fallback mono-segment :: {e}\n")
            single = os.path.join(tmpdir, "mono_full.wav")
            try:
                _ffmpeg_full_to_pcm16(filepath, single)
                if os.path.exists(single):
                    segments = [single]
            except Exception as e2:
                print(f"[ERREUR] Impossible de convertir l'audio : {e2}")
                return

        if not segments:
            print("[ERREUR] Aucune tranche audio générée. Abandon.")
            return

        cpu = max(1, (cpu_count() or 2) - 1)
        workers = min(cpu, MAX_WORKERS_CAP)

        print(f"[INFO] {len(segments)} segments générés. Transcription avec {workers} workers…")
        with Pool(processes=workers, initializer=_init_worker, initargs=(MODEL_NAME,)) as pool:
            texts = pool.map(_transcribe_one, [(s, lang) for s in segments])

        full_text = "\n".join(t for t in texts if t).strip()

        doc = {
            "filename": os.path.basename(filepath),
            "text": full_text,
            "language": lang or "auto",   # 🔹 stocker auto si non spécifié
            "metadata": metadata,
            "created_at": datetime.datetime.utcnow()
        }
        collection.insert_one(doc)

        print(f"[INFO] Transcription terminée et enregistrée pour {filepath} "
              f"({len(full_text)} caractères, {len(segments)} segments, langue={lang or 'auto'}).")

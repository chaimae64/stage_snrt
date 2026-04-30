package com.example.audioapi.controller;

import com.example.audioapi.model.Audio;
import com.example.audioapi.service.AudioService;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;

import java.io.*;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/audios")
@CrossOrigin(origins = "*")
public class AudioController {

    private final AudioService service;
    private static final String AUDIO_BASE_PATH = "C:/Users/21260/stage/data/watchfolder/";

    public AudioController(AudioService service) {
        this.service = service;
    }

    @GetMapping
    public List<Audio> getAll() {
        return service.getAll();
    }

    @GetMapping("/{id}")
    public Audio getById(@PathVariable String id) {
        return service.getById(id).orElse(null);
    }

    @GetMapping("/search")
    public List<Audio> search(@RequestParam String keyword) {
        return service.search(keyword);
    }

    @DeleteMapping("/{id}")
    public void deleteById(@PathVariable String id) {
        service.deleteById(id);
    }

    // ✅ Mettre à jour les métadonnées ou autres champs
    @PutMapping("/{id}")
    public ResponseEntity<Audio> updateAudio(
            @PathVariable String id,
            @RequestBody Audio updatedAudio) {
        return service.getById(id)
                .map(audio -> {
                    // Mise à jour des champs simples
                    audio.setFilename(updatedAudio.getFilename());
                    audio.setText(updatedAudio.getText());

                    // Mise à jour des métadonnées
                    if (updatedAudio.getMetadata() != null) {
                        audio.setMetadata(updatedAudio.getMetadata());
                    }

                    Audio saved = service.save(audio);
                    return ResponseEntity.ok(saved);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/{id}/filepath")
    public ResponseEntity<String> getFilePath(@PathVariable String id) {
        return service.getById(id)
                .map(audio -> {
                    Object fp = audio.getMetadata().get("file_path");
                    return (fp instanceof String) ? (String) fp : audio.getFilename();
                })
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/{id}/file")
    public void streamAudio(@PathVariable String id, HttpServletResponse response) throws IOException {
        System.out.println("🔍 Requête reçue pour l'audio avec id=" + id);

        Optional<Audio> audioOpt = service.getById(id);
        if (audioOpt.isEmpty()) {
            System.err.println("❌ Aucun audio trouvé pour id=" + id);
            response.setStatus(HttpServletResponse.SC_NOT_FOUND);
            return;
        }

        Audio audio = audioOpt.get();
        String filePath = null;

        Object fp = audio.getMetadata().get("file_path");
        if (fp instanceof String) {
            filePath = (String) fp;
        } else if (audio.getFilename() != null) {
            filePath = audio.getFilename();
        }

        if (filePath == null) {
            System.err.println("❌ Aucun chemin trouvé pour l'audio id=" + id);
            response.setStatus(HttpServletResponse.SC_NOT_FOUND);
            return;
        }

        Path sourcePath = Paths.get(filePath.replace("\\", "/"));
        if (!sourcePath.isAbsolute()) {
            sourcePath = Paths.get(AUDIO_BASE_PATH, filePath.replace("\\", "/"));
        }

        if (!Files.exists(sourcePath)) {
            System.err.println("❌ Fichier introuvable : " + sourcePath);
            response.setStatus(HttpServletResponse.SC_NOT_FOUND);
            return;
        }

        System.out.println("📂 Fichier source trouvé : " + sourcePath);

        // Fichier temporaire MP3
        Path tempMp3 = Files.createTempFile("audio-", ".mp3");
        System.out.println("🛠 Conversion WAV -> MP3 en cours vers : " + tempMp3);

        ProcessBuilder pb = new ProcessBuilder(
                "ffmpeg",
                "-y",
                "-i", sourcePath.toString(),
                "-f", "mp3",
                "-codec:a", "libmp3lame",
                "-b:a", "192k",
                tempMp3.toString()
        );
        pb.redirectErrorStream(true);
        Process process = pb.start();

        try (BufferedReader reader = new BufferedReader(new InputStreamReader(process.getInputStream()))) {
            String line;
            while ((line = reader.readLine()) != null) {
                System.out.println("[FFmpeg] " + line);
            }
        }

        try {
            int exitCode = process.waitFor();
            if (exitCode != 0) {
                System.err.println("⚠️ FFmpeg s'est terminé avec un code d'erreur " + exitCode);
                response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
                return;
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            System.err.println("🚨 Conversion interrompue : " + e.getMessage());
            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            return;
        }

        System.out.println("✅ Conversion terminée avec succès");

        long fileSize = Files.size(tempMp3);
        response.setContentType("audio/mpeg");
        response.setHeader("Content-Length", String.valueOf(fileSize));
        response.setHeader("Content-Disposition", "inline; filename=\"" +
                sourcePath.getFileName().toString().replaceAll("\\.wav$", ".mp3") + "\"");

        try (OutputStream out = response.getOutputStream()) {
            Files.copy(tempMp3, out);
            out.flush();
        }

        System.out.println("📤 Fichier MP3 envoyé (" + fileSize + " octets)");

        try {
            Files.deleteIfExists(tempMp3);
            System.out.println("🧹 Fichier temporaire supprimé : " + tempMp3);
        } catch (IOException e) {
            System.err.println("⚠️ Impossible de supprimer le fichier temporaire " + tempMp3 + " : " + e.getMessage());
        }
    }
}

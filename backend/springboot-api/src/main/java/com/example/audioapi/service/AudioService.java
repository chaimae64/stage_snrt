package com.example.audioapi.service;

import com.example.audioapi.model.Audio;
import com.example.audioapi.repository.AudioRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class AudioService {
    private final AudioRepository repo;

    public AudioService(AudioRepository repo) {
        this.repo = repo;
    }

    public List<Audio> getAll() {
        return repo.findAll();
    }

    public Optional<Audio> getById(String id) {
        return repo.findById(id);
    }

    public List<Audio> search(String keyword) {
        return repo.findByTextContainingIgnoreCase(keyword);
    }

    public void deleteById(String id) {
        repo.deleteById(id);
    }

    // ✅ Ajouté pour mise à jour
    public Audio save(Audio audio) {
        return repo.save(audio);
    }
}

package com.example.audioapi.repository;

import com.example.audioapi.model.Audio;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface AudioRepository extends MongoRepository<Audio, String> {
    List<Audio> findByTextContainingIgnoreCase(String keyword);
}

package com.example.audioapi.model;

import lombok.*;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.util.Date;
import java.util.Map;

@Document(collection = "transcriptions")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Audio {
    @Id
    private String id;
    private String filename;
    private String text;
    private Map<String, Object> metadata;
    private Date created_at;
}
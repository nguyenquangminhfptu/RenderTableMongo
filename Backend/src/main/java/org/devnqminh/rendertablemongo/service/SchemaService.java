package org.devnqminh.rendertablemongo.service;


import lombok.RequiredArgsConstructor;
import org.bson.Document;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class SchemaService {

    private final MongoTemplate mongoTemplate;

    /**
     * Lấy danh sách tất cả collections
     */
    public List<String> getAllCollections() {
        return mongoTemplate.getCollectionNames().stream()
                .filter(name -> !name.startsWith("system."))
                .collect(Collectors.toList());
    }

    /**
     * Phân tích schema từ collection (sample-based)
     */
    public Map<String, String> inferSchema(String collectionName) {
        // CHANGE THIS:
        List<Document> samples = mongoTemplate.find(
                new Query().limit(100),  // ← Fix here
                Document.class,
                collectionName
        );

        if (samples.isEmpty()) {
            return new HashMap<>();
        }

        // Rest of the code stays the same
        Map<String, String> schema = new HashMap<>();
        for (Document doc : samples) {
            for (Map.Entry<String, Object> entry : doc.entrySet()) {
                String fieldName = entry.getKey();
                Object value = entry.getValue();
                if (value != null) {
                    String type = getFieldType(value);
                    schema.putIfAbsent(fieldName, type);
                }
            }
        }
        return schema;
    }

    /**
     * Xác định kiểu dữ liệu
     */
    private String getFieldType(Object value) {
        if (value instanceof String) return "STRING";
        if (value instanceof Integer || value instanceof Long) return "NUMBER";
        if (value instanceof Double || value instanceof Float) return "DECIMAL";
        if (value instanceof Boolean) return "BOOLEAN";
        if (value instanceof Date) return "DATE";
        if (value instanceof List) return "ARRAY";
        if (value instanceof Document || value instanceof Map) return "OBJECT";
        return "UNKNOWN";
    }
}
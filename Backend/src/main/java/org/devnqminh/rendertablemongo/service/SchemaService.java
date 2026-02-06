package org.devnqminh.rendertablemongo.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.bson.Document;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class SchemaService {

    private final MongoTemplate mongoTemplate;

    /**
     * Lấy danh sách tất cả collections (exclude system collections)
     */
    public List<String> getAllCollections() {
        return mongoTemplate.getCollectionNames().stream()
                .filter(name -> !name.startsWith("system."))
                .collect(Collectors.toList());
    }

    /**
     * Lấy schema: ưu tiên schema document (_schema=true), nếu không có thì infer từ documents
     */
    public Map<String, String> inferSchema(String collectionName) {
        // 1) Lấy từ schema doc trong chính collection
        Document schemaDoc = mongoTemplate.findOne(
                new Query(Criteria.where("_schema").is(true)),
                Document.class,
                collectionName
        );
        if (schemaDoc != null) {
            @SuppressWarnings("unchecked")
            Map<String, String> fields = (Map<String, String>) schemaDoc.get("fields");
            return fields != null ? new HashMap<>(fields) : new HashMap<>();
        }

        // 2) Không có schema doc -> infer từ documents
        List<Document> samples = mongoTemplate.find(
                new Query().limit(100),
                Document.class,
                collectionName
        );

        if (samples.isEmpty()) {
            return new HashMap<>();
        }

        Map<String, String> schema = new HashMap<>();
        for (Document doc : samples) {
            // bỏ qua schema doc nếu có lẫn vào sample
            if (Boolean.TRUE.equals(doc.getBoolean("_schema"))) {
                continue;
            }
            for (Map.Entry<String, Object> entry : doc.entrySet()) {
                String fieldName = entry.getKey();
                Object value = entry.getValue();

                if (fieldName.startsWith("_") || "createdAt".equals(fieldName) || "updatedAt".equals(fieldName)) {
                    continue;
                }

                if (value != null) {
                    String type = getFieldType(value);
                    schema.putIfAbsent(fieldName, type);
                } else {
                    schema.putIfAbsent(fieldName, "UNKNOWN");
                }
            }
        }
        return schema;
    }

    /**
     * Xác định kiểu dữ liệu từ giá trị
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
package org.devnqminh.rendertablemongo.service;

import com.mongodb.client.result.DeleteResult;
import com.mongodb.client.result.UpdateResult;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.bson.Document;
import org.bson.types.ObjectId;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j // Tạo logger: log.info(), log.error()...
@Service
@RequiredArgsConstructor
public class DynamicCrudService {

    private final MongoTemplate mongoTemplate;
    private final SchemaService schemaService;

    /**
     * Lấy tất cả documents từ collection với pagination
     */
    public List<Map<String, Object>> findAll(String collectionName, Integer page, Integer size) {
        Query query = new Query();
        query.addCriteria(Criteria.where("_schema").ne(true));

        if (size == null || size <= 0) size = 10;
        if (page == null || page < 0) page = 0;
        if (size > 100) size = 100;

        query.skip((long) page * size).limit(size);

        List<Document> documents = mongoTemplate.find(query, Document.class, collectionName);
        return documents.stream()
                .map(this::convertDocumentToMap)
                .collect(Collectors.toList());
    }

    /**
     * Đếm tổng số documents
     */
    public long count(String collectionName) {
        Query query = new Query(Criteria.where("_schema").ne(true));
        return mongoTemplate.count(query, collectionName);
    }

    /**
     * Lấy document theo ID
     */
    public Map<String, Object> findById(String collectionName, String id) {
        Query query = new Query(Criteria.where("_id").is(new ObjectId(id)));
        Document document = mongoTemplate.findOne(query, Document.class, collectionName);

        if (document == null) {
            throw new RuntimeException("Document not found with id: " + id);
        }

        return convertDocumentToMap(document);
    }

    /**
     * Khởi tạo collection rỗng
     */
    public void initializeCollection(String collectionName) {
        // MongoDB sẽ tự tạo collection khi insert document đầu tiên
        // Để tạo collection ngay, ta insert 1 document rồi xóa nó
        Document tempDoc = new Document("_temp", true);
        tempDoc.put("createdAt", LocalDateTime.now());
        tempDoc.put("updatedAt", LocalDateTime.now());
        
        Document saved = mongoTemplate.insert(tempDoc, collectionName);
        mongoTemplate.remove(new Query(Criteria.where("_id").is(saved.getObjectId("_id"))), collectionName);
        
        log.info("Initialized empty collection: {}", collectionName);
    }

    /**
     * Rename collection
     */
    public void renameCollection(String oldName, String newName) {
        try {
            // Lấy tất cả documents từ collection cũ
            List<Document> documents = mongoTemplate.find(
                new Query(), 
                Document.class, 
                oldName
            );
            
            // Insert vào collection mới
            if (!documents.isEmpty()) {
                mongoTemplate.insert(documents, newName);
            } else {
                // Nếu collection rỗng, tạo document tạm để tạo collection
                Document tempDoc = new Document("_temp", true);
                mongoTemplate.insert(tempDoc, newName);
                mongoTemplate.remove(new Query(Criteria.where("_temp").is(true)), newName);
            }
            
            // Xóa collection cũ
            mongoTemplate.dropCollection(oldName);
            
            log.info("Renamed collection from {} to {}", oldName, newName);
        } catch (Exception e) {
            log.error("Error renaming collection", e);
            throw new RuntimeException("Failed to rename collection: " + e.getMessage());
        }
    }

    /**
     * Tạo document mới với auto-timestamps
     */
    public Map<String, Object> create(String collectionName, Map<String, Object> data) {
        // Thêm timestamps tự động
        Document document = new Document(data);
        document.put("createdAt", LocalDateTime.now());
        document.put("updatedAt", LocalDateTime.now());

        // Validate dữ liệu (optional)
        validateDocument(collectionName, document);

        Document saved = mongoTemplate.insert(document, collectionName);
        log.info("Created new document in collection: {} with id: {}", collectionName, saved.getObjectId("_id"));

        return convertDocumentToMap(saved);
    }

    
    
    private void upsertSchemaField(String collectionName, String fieldName, String fieldType, boolean remove) {
        Query schemaQuery = new Query(Criteria.where("_schema").is(true));

        Document schemaDoc = mongoTemplate.findOne(schemaQuery, Document.class, collectionName);
        Map<String, String> fields = new HashMap<>();
        if (schemaDoc != null && schemaDoc.get("fields") instanceof Map) {
            @SuppressWarnings("unchecked")
            Map<String, String> existing = (Map<String, String>) schemaDoc.get("fields");
            fields.putAll(existing);
        }

        if (remove) {
            fields.remove(fieldName);
        } else {
            fields.put(fieldName, fieldType != null ? fieldType : "UNKNOWN");
        }

        Document newSchemaDoc = new Document();
        newSchemaDoc.put("_schema", true);
        newSchemaDoc.put("fields", fields);

        if (schemaDoc == null) {
            mongoTemplate.insert(newSchemaDoc, collectionName);
        } else {
            Update update = new Update().set("_schema", true).set("fields", fields);
            mongoTemplate.updateFirst(schemaQuery, update, collectionName);
        }
    }
    /**
     * Tạo nhiều documents cùng lúc (bulk insert)
     */
    public List<Map<String, Object>> createMany(String collectionName, List<Map<String, Object>> dataList) {
        List<Document> documents = dataList.stream()
                .map(data -> {
                    Document doc = new Document(data);
                    doc.put("createdAt", LocalDateTime.now());
                    doc.put("updatedAt", LocalDateTime.now());
                    return doc;
                })
                .collect(Collectors.toList());

        List<Document> saved = (List<Document>) mongoTemplate.insert(documents, collectionName);
        log.info("Created {} documents in collection: {}", saved.size(), collectionName);

        return saved.stream()
                .map(this::convertDocumentToMap)
                .collect(Collectors.toList());
    }

    /**
     * Cập nhật document với auto-timestamp
     */
    public Map<String, Object> update(String collectionName, String id, Map<String, Object> data) {
        Query query = new Query(Criteria.where("_id").is(new ObjectId(id)));

        Update update = new Update();
        data.forEach(update::set);
        update.set("updatedAt", LocalDateTime.now());

        UpdateResult result = mongoTemplate.updateFirst(query, update, collectionName);

        if (result.getMatchedCount() == 0) {
            throw new RuntimeException("Document not found with id: " + id);
        }

        log.info("Updated document in collection: {} with id: {}", collectionName, id);
        return findById(collectionName, id);
    }

    /**
     * Partial update - chỉ update các field được chỉ định
     */
    public Map<String, Object> partialUpdate(String collectionName, String id, Map<String, Object> data) {
        return update(collectionName, id, data);
    }


    /**
     * Xóa collection
     */
    public void deleteCollection(String collectionName) {
        try {
            mongoTemplate.dropCollection(collectionName);
            log.info("Deleted collection: {}", collectionName);
        } catch (Exception e) {
            log.error("Error deleting collection", e);
            throw new RuntimeException("Failed to delete collection: " + e.getMessage());
        }
    }


    /**
     * Xóa document (hard delete)
     */
    public boolean delete(String collectionName, String id) {
        if (id == null || id.isBlank()) {
            throw new RuntimeException("Invalid id: " + id);
        }

        Query query;
        if (ObjectId.isValid(id)) {
            query = new Query(Criteria.where("_id").is(new ObjectId(id)));
        } else {
            query = new Query(Criteria.where("_id").is(id)); 
        }

        DeleteResult result = mongoTemplate.remove(query, collectionName);
        return result.getDeletedCount() > 0;
    }

    /**
     * Soft delete - chỉ đánh dấu là deleted
     */
    public Map<String, Object> softDelete(String collectionName, String id) {
        Query query = new Query(Criteria.where("_id").is(new ObjectId(id)));

        Update update = new Update();
        update.set("deleted", true);
        update.set("deletedAt", LocalDateTime.now());

        UpdateResult result = mongoTemplate.updateFirst(query, update, collectionName);

        if (result.getMatchedCount() == 0) {
            throw new RuntimeException("Document not found with id: " + id);
        }

        return findById(collectionName, id);
    }

    /**
     * Thêm field mới vào collection (cập nhật tất cả documents)
     */
    public long addFieldToAllDocuments(String collectionName, String fieldName, Object defaultValue) {
         // Nếu collection rỗng, vẫn update schema doc
        Query query = new Query(Criteria.where(fieldName).exists(false).and("_schema").ne(true));
        Update update = new Update().set(fieldName, defaultValue);

        UpdateResult result = mongoTemplate.updateMulti(query, update, collectionName);

        // Lưu schema vào schema doc trong cùng collection
        upsertSchemaField(collectionName, fieldName, "UNKNOWN", false);

        return result.getModifiedCount();
    }

    /**
     * Xóa field khỏi collection
     */
    public long removeFieldFromAllDocuments(String collectionName, String fieldName) {
        Query query = new Query(Criteria.where(fieldName).exists(true).and("_schema").ne(true));
        Update update = new Update().unset(fieldName);

        UpdateResult result = mongoTemplate.updateMulti(query, update, collectionName);

        // Xóa field trong schema doc
        upsertSchemaField(collectionName, fieldName, null, true);

        return result.getModifiedCount();
    }

    /**
     * Tìm kiếm documents theo điều kiện
     */
    public List<Map<String, Object>> search(String collectionName, Map<String, Object> criteria) {
        Query query = new Query();

        criteria.forEach((key, value) -> {
            query.addCriteria(Criteria.where(key).is(value));
        });

        List<Document> documents = mongoTemplate.find(query, Document.class, collectionName);
        return documents.stream()
                .map(this::convertDocumentToMap)
                .collect(Collectors.toList());
    }

    /**
     * Validate document (có thể mở rộng)
     */
    private void validateDocument(String collectionName, Document document) {
        // Thêm logic validation tùy theo nhu cầu
        // Ví dụ: kiểm tra required fields, data types, etc.

        // Example validation
        if (document.isEmpty()) {
            throw new RuntimeException("Document cannot be empty");
        }
    }

    /**
     * Convert Document sang Map
     */
    private Map<String, Object> convertDocumentToMap(Document document) {
    return document.entrySet().stream()
            .filter(entry -> entry.getValue() != null)
            .collect(Collectors.toMap(
                    Map.Entry::getKey,
                    entry -> entry.getValue() instanceof ObjectId
                            ? entry.getValue().toString()
                            : entry.getValue()
            ));
    }

        
    public long importJson(String collectionName, Object body) {
        if (body instanceof List) {
            @SuppressWarnings("unchecked")
            List<Map<String, Object>> list = (List<Map<String, Object>>) body;
            createMany(collectionName, list);
            
            // Lấy schema mới từ documents vừa insert
            Map<String, String> newSchema = inferSchemaFromDocuments(collectionName);
            // Merge với schema cũ
            updateSchemaWithNewFields(collectionName, newSchema);
            
            return list.size();
        } else if (body instanceof Map) {
            @SuppressWarnings("unchecked")
            Map<String, Object> one = (Map<String, Object>) body;
            create(collectionName, one);
            
            Map<String, String> newSchema = inferSchemaFromDocuments(collectionName);
            updateSchemaWithNewFields(collectionName, newSchema);
            
            return 1;
        }
        throw new RuntimeException("Invalid JSON format");
    }
        
    public long importText(String collectionName, String text) {
        // Mặc định CSV: dòng 1 là header
        String[] lines = text.split("\\r?\\n");
        if (lines.length < 2) return 0;

        String[] headers = lines[0].split(",");
        List<Map<String, Object>> rows = new ArrayList<>();

        for (int i = 1; i < lines.length; i++) {
            String line = lines[i].trim();
            if (line.isEmpty()) continue;

            String[] values = line.split(",");
            Map<String, Object> row = new HashMap<>();
            for (int j = 0; j < headers.length; j++) {
                String key = headers[j].trim();
                String val = j < values.length ? values[j].trim() : "";
                row.put(key, val);
            }
            rows.add(row);
        }
        createMany(collectionName, rows);
    
        Map<String, String> newSchema = inferSchemaFromDocuments(collectionName);
        updateSchemaWithNewFields(collectionName, newSchema);
        
        return rows.size();
    }
    
private Map<String, String> inferSchemaFromDocuments(String collectionName) {
    List<Document> samples = mongoTemplate.find(
            new Query().limit(100),
            Document.class,
            collectionName
    );

    Map<String, String> schema = new HashMap<>();
    for (Document doc : samples) {
        if (Boolean.TRUE.equals(doc.getBoolean("_schema"))) continue;
        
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

    private void updateSchemaWithNewFields(String collectionName, Map<String, String> newSchema) {
        Query schemaQuery = new Query(Criteria.where("_schema").is(true));
        Document schemaDoc = mongoTemplate.findOne(schemaQuery, Document.class, collectionName);
        
        Map<String, String> mergedSchema = new HashMap<>();
        
        // Giữ  cũ
        if (schemaDoc != null && schemaDoc.get("fields") instanceof Map) {
            @SuppressWarnings("unchecked")
            Map<String, String> oldSchema = (Map<String, String>) schemaDoc.get("fields");
            mergedSchema.putAll(oldSchema);
        }
        
        mergedSchema.putAll(newSchema);
        
        Document updatedSchemaDoc = new Document();
        updatedSchemaDoc.put("_schema", true);
        updatedSchemaDoc.put("fields", mergedSchema);
        
        if (schemaDoc == null) {
            mongoTemplate.insert(updatedSchemaDoc, collectionName);
        } else {
            Update update = new Update().set("_schema", true).set("fields", mergedSchema);
            mongoTemplate.updateFirst(schemaQuery, update, collectionName);
        }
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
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
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Slf4j // Tạo logger: log.info(), log.error()...
@Service
@RequiredArgsConstructor
public class DynamicCrudService {

    private final MongoTemplate mongoTemplate;

    /**
     * Lấy tất cả documents từ collection với pagination
     */
    public List<Map<String, Object>> findAll(String collectionName, Integer page, Integer size) {
        Query query = new Query();

        // ADD THIS:
        if (size == null || size <= 0) size = 10;
        if (page == null || page < 0) page = 0;
        if (size > 100) size = 100;  // Max limit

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
        return mongoTemplate.count(new Query(), collectionName);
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
     * Xóa document (hard delete)
     */
    public boolean delete(String collectionName, String id) {
        Query query = new Query(Criteria.where("_id").is(new ObjectId(id)));
        DeleteResult result = mongoTemplate.remove(query, collectionName);

        log.info("Deleted document from collection: {} with id: {}", collectionName, id);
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
        Query query = new Query(Criteria.where(fieldName).exists(false));
        Update update = new Update().set(fieldName, defaultValue);

        UpdateResult result = mongoTemplate.updateMulti(query, update, collectionName);
        log.info("Added field '{}' to {} documents in collection: {}",
                fieldName, result.getModifiedCount(), collectionName);

        return result.getModifiedCount();
    }

    /**
     * Xóa field khỏi collection
     */
    public long removeFieldFromAllDocuments(String collectionName, String fieldName) {
        Query query = new Query(Criteria.where(fieldName).exists(true));
        Update update = new Update().unset(fieldName);

        UpdateResult result = mongoTemplate.updateMulti(query, update, collectionName);
        log.info("Removed field '{}' from {} documents in collection: {}",
                fieldName, result.getModifiedCount(), collectionName);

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
                .collect(Collectors.toMap(
                        Map.Entry::getKey,
                        entry -> entry.getValue() instanceof ObjectId
                                ? entry.getValue().toString()
                                : entry.getValue()
                ));
    }
}
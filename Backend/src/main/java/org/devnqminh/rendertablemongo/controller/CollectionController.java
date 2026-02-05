package org.devnqminh.rendertablemongo.controller;

import lombok.RequiredArgsConstructor;
import org.devnqminh.rendertablemongo.dto.ApiResponse;
import org.devnqminh.rendertablemongo.dto.DocumentRequest;
import org.devnqminh.rendertablemongo.service.DynamicCrudService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/collections")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class CollectionController {

    private final DynamicCrudService crudService;

    /**
     * Lấy tất cả documents với pagination
     */
    @GetMapping("/{collectionName}")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getAll(
            @PathVariable String collectionName,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {

        List<Map<String, Object>> data = crudService.findAll(collectionName, page, size);
        long total = crudService.count(collectionName);

        Map<String, Object> response = new HashMap<>();
        response.put("items", data);
        response.put("total", total);
        response.put("page", page);
        response.put("size", size);

        return ResponseEntity.ok(ApiResponse.success(response));
    }

    /**
     * Lấy document theo ID
     */
    @GetMapping("/{collectionName}/{id}")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getById(
            @PathVariable String collectionName,
            @PathVariable String id) {
        Map<String, Object> data = crudService.findById(collectionName, id);
        return ResponseEntity.ok(ApiResponse.success(data));
    }

    /**
     * Tạo document mới (single)
     */
    @PostMapping("/{collectionName}")
    public ResponseEntity<ApiResponse<Map<String, Object>>> create(
            @PathVariable String collectionName,
            @RequestBody DocumentRequest request) {
        Map<String, Object> created = crudService.create(collectionName, request.getData());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(created));
    }

    /**
     * Tạo nhiều documents cùng lúc (bulk)
     */
    @PostMapping("/{collectionName}/bulk")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> createMany(
            @PathVariable String collectionName,
            @RequestBody List<Map<String, Object>> dataList) {
        List<Map<String, Object>> created = crudService.createMany(collectionName, dataList);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(created));
    }

    /**
     * Cập nhật document (full update)
     */
    @PutMapping("/{collectionName}/{id}")
    public ResponseEntity<ApiResponse<Map<String, Object>>> update(
            @PathVariable String collectionName,
            @PathVariable String id,
            @RequestBody DocumentRequest request) {
        Map<String, Object> updated = crudService.update(collectionName, id, request.getData());
        return ResponseEntity.ok(ApiResponse.success(updated));
    }

    /**
     * Cập nhật một phần (partial update)
     */
    @PatchMapping("/{collectionName}/{id}")
    public ResponseEntity<ApiResponse<Map<String, Object>>> partialUpdate(
            @PathVariable String collectionName,
            @PathVariable String id,
            @RequestBody DocumentRequest request) {
        Map<String, Object> updated = crudService.partialUpdate(collectionName, id, request.getData());
        return ResponseEntity.ok(ApiResponse.success(updated));
    }

    /**
     * Xóa document (hard delete)
     */
    @DeleteMapping("/{collectionName}/{id}")
    public ResponseEntity<ApiResponse<Boolean>> delete(
            @PathVariable String collectionName,
            @PathVariable String id) {
        boolean deleted = crudService.delete(collectionName, id);
        return ResponseEntity.ok(ApiResponse.success(deleted));
    }

    /**
     * Soft delete
     */
    @PostMapping("/{collectionName}/{id}/soft-delete")
    public ResponseEntity<ApiResponse<Map<String, Object>>> softDelete(
            @PathVariable String collectionName,
            @PathVariable String id) {
        Map<String, Object> deleted = crudService.softDelete(collectionName, id);
        return ResponseEntity.ok(ApiResponse.success(deleted));
    }

    /**
     * Tìm kiếm documents
     */
    @PostMapping("/{collectionName}/search")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> search(
            @PathVariable String collectionName,
            @RequestBody Map<String, Object> criteria) {
        List<Map<String, Object>> results = crudService.search(collectionName, criteria);
        return ResponseEntity.ok(ApiResponse.success(results));
    }

    /**
     * Thêm field mới
     */
    @PostMapping("/{collectionName}/fields/{fieldName}")
    public ResponseEntity<ApiResponse<Long>> addField(
            @PathVariable String collectionName,
            @PathVariable String fieldName,
            @RequestParam(required = false) Object defaultValue) {
        long modified = crudService.addFieldToAllDocuments(collectionName, fieldName, defaultValue);
        return ResponseEntity.ok(ApiResponse.success(modified));
    }

    /**
     * Xóa field
     */
    @DeleteMapping("/{collectionName}/fields/{fieldName}")
    public ResponseEntity<ApiResponse<Long>> removeField(
            @PathVariable String collectionName,
            @PathVariable String fieldName) {
        long modified = crudService.removeFieldFromAllDocuments(collectionName, fieldName);
        return ResponseEntity.ok(ApiResponse.success(modified));
    }
}
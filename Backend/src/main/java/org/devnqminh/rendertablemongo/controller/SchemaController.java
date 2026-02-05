package org.devnqminh.rendertablemongo.controller;
import lombok.RequiredArgsConstructor;
import org.devnqminh.rendertablemongo.dto.ApiResponse;
import org.devnqminh.rendertablemongo.service.SchemaService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/schema")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class SchemaController {

    private final SchemaService schemaService;

    @GetMapping("/collections")
    public ResponseEntity<ApiResponse<List<String>>> getAllCollections() {
        List<String> collections = schemaService.getAllCollections();
        return ResponseEntity.ok(ApiResponse.success(collections));
    }

    @GetMapping("/collections/{collectionName}")
    public ResponseEntity<ApiResponse<Map<String, String>>> getSchema(
            @PathVariable String collectionName) {
        Map<String, String> schema = schemaService.inferSchema(collectionName);
        return ResponseEntity.ok(ApiResponse.success(schema));
    }
}
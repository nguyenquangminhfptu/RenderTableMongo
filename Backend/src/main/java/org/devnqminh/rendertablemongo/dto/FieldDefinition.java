package org.devnqminh.rendertablemongo.dto;
import lombok.Data;

@Data
public class FieldDefinition {
    private String fieldName;
    private String fieldType; // STRING, NUMBER, BOOLEAN, DATE, ARRAY, OBJECT
    private boolean required;
    private Object defaultValue;
}
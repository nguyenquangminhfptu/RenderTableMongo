package org.devnqminh.rendertablemongo.dto;
import lombok.Data;
import java.util.Map;

@Data
// Lombok tự tạo: getData(), setData(), toString(), equals(), hashCode()
public class DocumentRequest {
    private Map<String, Object> data;
}
//Linh hoạt: Không cần định nghĩa trước fields
//Dynamic: Mỗi collection có schema khác nhau
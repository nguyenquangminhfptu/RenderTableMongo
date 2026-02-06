// ColumnFormModal.jsx - Component mới để định nghĩa column
import { useState } from 'react';
import './ColumnFormModal.css';

function ColumnFormModal({ isOpen, onClose, onSubmit }) {
  const [columnData, setColumnData] = useState({
    name: '',
    type: 'text'
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!columnData.name.trim()) {
      alert('Tên cột không được để trống!');
      return;
    }
    if (!columnData.type) {
      alert('Phải chọn kiểu dữ liệu!');
      return;
    }
    onSubmit(columnData);
    setColumnData({ name: '', type: 'text' });
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Thêm cột mới</h3>
          <button onClick={onClose} className="modal-close-btn">×</button>
        </div>
        
        <form onSubmit={handleSubmit} className="column-form">
          <div className="form-group">
            <label>Tên cột <span className="required">*</span></label>
            <input
              type="text"
              value={columnData.name}
              onChange={(e) => setColumnData({ ...columnData, name: e.target.value })}
              placeholder="VD: Product Name, Price, Email..."
              required
              autoFocus
            />
          </div>

          <div className="form-group">
            <label>Kiểu dữ liệu <span className="required">*</span></label>
            <select
              value={columnData.type}
              onChange={(e) => setColumnData({ ...columnData, type: e.target.value })}
              required
            >
              <option value="">-- Chọn kiểu dữ liệu --</option>
              <option value="text">Text (VARCHAR)</option>
              <option value="number">Number (INT)</option>
              <option value="decimal">Decimal (FLOAT)</option>
              <option value="date">Date</option>
              <option value="datetime">DateTime</option>
              <option value="boolean">Boolean</option>
              <option value="email">Email</option>
              <option value="url">URL</option>
            </select>
          </div>

          <div className="form-actions">
            <button type="button" onClick={onClose} className="btn-cancel">
              Hủy
            </button>
            <button type="submit" className="btn-submit">
              Thêm cột
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ColumnFormModal;
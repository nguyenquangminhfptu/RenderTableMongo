// TableColumn.jsx - Component cho cột
function TableColumn({ column, onUpdateName, onDelete }) {
  return (
    <th className="col-header">
      <div className="col-header-content">
        <span className="col-icon">{column.icon || 'Aa'}</span>
        <input
          type="text"
          value={column.name}
          onChange={(e) => onUpdateName(e.target.value)}
          className="col-name-input"
        />
        <button
          onClick={onDelete}
          className="col-delete-btn"
          disabled={column.isSystem}
          title={column.isSystem ? "Can't delete system column" : "Delete column"}
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#787774" strokeWidth="2">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
        <button className="col-more-btn" title="Tuỳ chọn cột">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#787774" strokeWidth="2">
            <circle cx="12" cy="12" r="1"></circle>
            <circle cx="12" cy="5" r="1"></circle>
            <circle cx="12" cy="19" r="1"></circle>
          </svg>
        </button>
      </div>
    </th>
  );
}

export default TableColumn;
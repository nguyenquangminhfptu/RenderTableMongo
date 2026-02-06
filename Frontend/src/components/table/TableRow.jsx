// TableRow.jsx - Component cho hàng
function TableRow({ row, columns, onUpdateCell, onDelete }) {
  return (
    <tr className="table-row">
      <td className="row-actions">
        <button className="row-handle" title="Kéo để sắp xếp">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#787774" strokeWidth="2">
            <circle cx="9" cy="5" r="1"></circle>
            <circle cx="9" cy="12" r="1"></circle>
            <circle cx="9" cy="19" r="1"></circle>
            <circle cx="15" cy="5" r="1"></circle>
            <circle cx="15" cy="12" r="1"></circle>
            <circle cx="15" cy="19" r="1"></circle>
          </svg>
        </button>
        <button onClick={onDelete} className="delete-row-btn" title="Xóa hàng">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#787774" strokeWidth="2">
            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
          </svg>
        </button>
      </td>
      {columns.map((column) => (
        <td key={column.id} className="table-cell">
          <input
            type="text"
            value={row[column.id] || ''}
            onChange={(e) => onUpdateCell(row._rowId, column.id, e.target.value)}
            placeholder="Empty"
            className="cell-input"
          />
        </td>
      ))}
      <td></td>
      <td></td>
    </tr>
  );
}

export default TableRow;
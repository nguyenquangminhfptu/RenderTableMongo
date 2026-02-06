// TableRow.jsx
import React from 'react';

function TableRow({ row, columns, isSelected, onToggleSelect, onUpdateCell, onDelete }) {
  return (
    <tr className={`table-row ${isSelected ? 'selected' : ''}`}>
      <td className="row-checkbox-cell">
        <input
          type="checkbox"
          checked={isSelected}
          onChange={onToggleSelect}
          className="row-checkbox"
        />
      </td>
      <td className="row-actions">
        <button className="row-handle" title="Drag">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="9" cy="5" r="1"></circle>
            <circle cx="9" cy="12" r="1"></circle>
            <circle cx="9" cy="19" r="1"></circle>
            <circle cx="15" cy="5" r="1"></circle>
            <circle cx="15" cy="12" r="1"></circle>
            <circle cx="15" cy="19" r="1"></circle>
          </svg>
        </button>
        <button
          onClick={onDelete}
          className="delete-row-btn"
          title="Xóa hàng"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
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
            className="cell-input"
            placeholder="Empty"
          />
        </td>
      ))}
      <td className="col-add"></td>
      <td className="col-more"></td>
    </tr>
  );
}

export default TableRow;
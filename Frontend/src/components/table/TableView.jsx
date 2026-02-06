// TableView.jsx - Hiển thị bảng với columns và rows
import { useState, useEffect, useRef } from 'react';
import { tablesAPI, rowsAPI } from '../../api';
import { useNotification } from '../noti';
import ColumnFormModal from './ColumnFormModal';
import TableColumn from './TableColumn';
import TableRow from './TableRow';
import './TableList.css';

function TableView({ selectedTable }) {
  const [tableData, setTableData] = useState({
    columns: [],
    rows: []
  });
  const [hasChanges, setHasChanges] = useState(false);
  const [showColumnModal, setShowColumnModal] = useState(false);
  const [selectedRows, setSelectedRows] = useState([]); // Rows được chọn
  const saveTimeoutRef = useRef(null);
  const notification = useNotification();
  const [importText, setImportText] = useState('');

  useEffect(() => {
    if (selectedTable) {
      loadTableData(selectedTable.id);
      setSelectedRows([]); // Reset selection khi đổi table
    }
  }, [selectedTable]);

  const loadTableData = async (collectionName) => {
    try {
      // Lấy Schema (Columns)
      const schemaResponse = await tablesAPI.getSchema(collectionName);
      const schemaData = schemaResponse.data.data || {};
      
      const columns = Object.entries(schemaData)
        .filter(([fieldName]) => !['_id', 'createdAt', 'updatedAt'].includes(fieldName))
        .map(([fieldName, fieldType]) => ({
          id: fieldName,
          name: fieldName,
          type: fieldType
        }));
      
      // Lấy Rows (Documents)
      const rowsResponse = await tablesAPI.getAllDocuments(collectionName, 0, 100);
      const rawRows = rowsResponse.data.data?.items || [];
      
      const rows = rawRows
        .filter(row => row._id)
        .map(row => {
          const { _id, createdAt, updatedAt, ...filteredRow } = row;
          return {
            _rowId: _id,
            ...filteredRow
          };
        });

      setTableData({
        columns: columns,
        rows: rows
      });
      setHasChanges(false);
    } catch (error) {
      console.error('Error loading table:', error);
      setTableData({ columns: [], rows: [] });
      notification.error('Lỗi khi tải dữ liệu bảng');
    }
  };

  // Toggle chọn/bỏ chọn một row
  const toggleRowSelection = (rowId) => {
    setSelectedRows(prev => {
      if (prev.includes(rowId)) {
        return prev.filter(id => id !== rowId);
      } else {
        return [...prev, rowId];
      }
    });
  };

  // Toggle chọn/bỏ chọn tất cả rows
  const toggleSelectAll = () => {
    if (selectedRows.length === tableData.rows.length) {
      setSelectedRows([]);
    } else {
      setSelectedRows(tableData.rows.map(row => row._rowId));
    }
  };

  // Xóa nhiều rows cùng lúc
  const deleteSelectedRows = async () => {
    if (selectedRows.length === 0) return;

    const confirmed = await notification.confirm({
      title: 'Bạn có chắc chắn?',
      text: `Xóa ${selectedRows.length} hàng đã chọn?`,
      icon: 'warning',
      confirmButtonText: 'Có, xóa!',
      cancelButtonText: 'Không, hủy bỏ!'
    });

    if (!confirmed) {
      notification.info('Đã hủy xóa');
      return;
    }

    try {
      // Xóa từng row
      for (const rowId of selectedRows) {
        await rowsAPI.delete(selectedTable.id, rowId);
      }
      
      notification.success(`Đã xóa ${selectedRows.length} hàng thành công!`);
      setSelectedRows([]);
      loadTableData(selectedTable.id);
    } catch (error) {
      console.error('Error deleting rows:', error);
      notification.error('Lỗi khi xóa hàng');
    }
  };

  const handleAddColumn = async (columnData) => {
    if (!selectedTable) return;

    try {
      await tablesAPI.addField(selectedTable.id, columnData.name);
      notification.success('Thêm cột thành công!');
      loadTableData(selectedTable.id);
      setShowColumnModal(false);
    } catch (error) {
      console.error('Error adding column:', error);
      notification.error('Lỗi khi thêm cột');
    }
  };

  const addColumn = () => {
    setShowColumnModal(true);
  };

  const deleteColumn = async (columnId) => {
    if (!selectedTable) return;

    const confirmed = await notification.confirm({
      title: 'Bạn có chắc chắn?',
      text: `Xóa cột "${columnId}" khỏi tất cả hàng?`,
      icon: 'warning',
      confirmButtonText: 'Có, xóa',
      cancelButtonText: 'Không, hủy'
    });

    if (!confirmed) return;

    try {
      await tablesAPI.removeField(selectedTable.id, columnId);
      notification.success('Đã xóa cột');
      loadTableData(selectedTable.id);
    } catch (error) {
      console.error('Error deleting column:', error);
      notification.error('Lỗi khi xóa cột');
    }
  };

  const addRow = async () => {
    if (!selectedTable) return;

    try {
      const newRow = {};
      tableData.columns.forEach(col => {
        newRow[col.id] = '';
      });
      
      await rowsAPI.create(selectedTable.id, newRow);
      notification.success('Thêm hàng thành công!');
      loadTableData(selectedTable.id);
    } catch (error) {
      console.error('Error adding row:', error);
      notification.error('Lỗi khi thêm hàng');
    }
  };

  const deleteRow = async (rowId) => {
    if (!rowId) {
      notification.error('ID không hợp lệ');
      return;
    }
    
    const confirmed = await notification.confirm({
      title: 'Bạn có chắc chắn?',
      text: 'Bạn sẽ không thể hoàn tác hành động này!',
      icon: 'warning',
      confirmButtonText: 'Có, xóa nó!',
      cancelButtonText: 'Không, hủy bỏ!'
    });
    
    if (confirmed) {
      try {
        await rowsAPI.delete(selectedTable.id, rowId);
        notification.success('Đã xóa hàng thành công!');
        loadTableData(selectedTable.id);
      } catch (error) {
        console.error('Error deleting row:', error);
        notification.error('Lỗi khi xóa hàng');
      }
    } else {
      notification.info('Đã hủy xóa hàng');
    }
  };

  const updateCell = (rowId, columnId, value) => {
    const updatedRows = tableData.rows.map(row => 
      row._rowId === rowId ? { ...row, [columnId]: value } : row
    );
    setTableData({ ...tableData, rows: updatedRows });
    setHasChanges(true);

    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }
    saveTimeoutRef.current = setTimeout(() => {
      saveCellData(rowId, updatedRows);
    }, 1000);
  };

  const saveCellData = async (rowId, updatedRows) => {
    try {
      const rowToUpdate = updatedRows.find(r => r._rowId === rowId);
      if (!rowToUpdate) return;

      const rowData = {};
      tableData.columns.forEach(col => {
        rowData[col.id] = rowToUpdate[col.id] || '';
      });

      await rowsAPI.update(selectedTable.id, rowId, rowData);
      console.log('Dữ liệu đã lưu');
    } catch (error) {
      console.error('Error updating cell:', error);
      notification.error('Lỗi khi lưu dữ liệu');
    }
  };

  const handleImportJson = async () => {
    if (!selectedTable) return;
    try {
      const data = JSON.parse(importText);
      await tablesAPI.importJson(selectedTable.id, data);
      notification.success('Import JSON thành công');
      setImportText('');
      loadTableData(selectedTable.id);
    } catch (error) {
      console.error('Import JSON error:', error);
      notification.error('JSON không hợp lệ');
    }
  };

  const handleImportText = async () => {
    if (!selectedTable) return;
    try {
      await tablesAPI.importText(selectedTable.id, importText);
      notification.success('Import text thành công');
      setImportText('');
      loadTableData(selectedTable.id);
    } catch (error) {
      console.error('Import text error:', error);
      notification.error('Lỗi khi import text');
    }
  };

  const saveAllChanges = async () => {
    if (!selectedTable) return;

    try {
      for (const row of tableData.rows) {
        const rowData = {};
        tableData.columns.forEach(col => {
          rowData[col.id] = row[col.id] || '';
        });

        await rowsAPI.update(selectedTable.id, row._rowId, rowData);
      }

      setHasChanges(false);
      notification.success('Lưu tất cả thay đổi thành công!');
    } catch (error) {
      console.error('Error saving changes:', error);
      notification.error('Lỗi khi lưu thay đổi');
    }
  };

  const isAllSelected = selectedRows.length > 0 && selectedRows.length === tableData.rows.length;
  const isSomeSelected = selectedRows.length > 0 && selectedRows.length < tableData.rows.length;

  return (
    <>
      {/* Toolbar */}
      <div className="spreadsheet-toolbar">
        <div className="toolbar-left">
          {selectedRows.length > 0 ? (
            <div className="selection-toolbar">
              <button 
                className="selection-count-btn" 
                onClick={() => setSelectedRows([])}
                title="Click để bỏ chọn"
              >
                {selectedRows.length} selected
              </button>
              <button className="toolbar-btn toolbar-btn-danger" onClick={deleteSelectedRows} title="Xóa các hàng đã chọn">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="3 6 5 6 21 6"></polyline>
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                </svg>
              </button>
            </div>
          ) : hasChanges ? (
            <span className="changes-indicator">● Có thay đổi chưa lưu</span>
          ) : null}
        </div>
        <div className="toolbar-right">
          <button className="toolbar-btn" title="Lọc">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#787774" strokeWidth="2">
              <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon>
            </svg>
          </button>
          <button className="toolbar-btn" title="Sắp xếp">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#787774" strokeWidth="2">
              <line x1="12" y1="5" x2="12" y2="19"></line>
              <polyline points="19 12 12 19 5 12"></polyline>
            </svg>
          </button>
          <button className="toolbar-btn" title="Tìm kiếm">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#787774" strokeWidth="2">
              <circle cx="11" cy="11" r="8"></circle>
              <path d="m21 21-4.35-4.35"></path>
            </svg>
          </button>
          <button className="toolbar-btn" title="Cài đặt">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#787774" strokeWidth="2">
              <circle cx="12" cy="12" r="3"></circle>
              <path d="M12 1v6m0 6v6M4.22 4.22l4.24 4.24m2.12 2.12l4.24 4.24M1 12h6m6 0h6m-15.78 7.78l4.24-4.24m2.12-2.12l4.24-4.24"></path>
            </svg>
          </button>
          <button 
            onClick={saveAllChanges} 
            className={`btn-save ${hasChanges ? 'active' : ''}`}
            disabled={!hasChanges}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path>
              <polyline points="17 21 17 13 7 13 7 21"></polyline>
              <polyline points="7 3 7 8 15 8"></polyline>
            </svg>
            Lưu
          </button>
        </div>
      </div>

      {/* Table Wrapper */}
      <div className="spreadsheet-table-wrapper">
        <div className="spreadsheet-table-container">
          <table className="spreadsheet-table">
            <thead>
              <tr>
                <th className="col-checkbox">
                  <input
                    type="checkbox"
                    checked={isAllSelected}
                    ref={input => {
                      if (input) {
                        input.indeterminate = isSomeSelected;
                      }
                    }}
                    onChange={toggleSelectAll}
                    className="row-checkbox"
                  />
                </th>
                <th className="col-actions"></th>
                {tableData.columns.map((column) => (
                  <TableColumn
                    key={column.id}
                    column={column}
                    onUpdateName={() => {}}
                    onDelete={() => deleteColumn(column.id)}
                  />
                ))}
                <th className="col-add">
                  <button onClick={addColumn} className="add-col-btn" title="Thêm cột">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#787774" strokeWidth="2">
                      <line x1="12" y1="5" x2="12" y2="19"></line>
                      <line x1="5" y1="12" x2="19" y2="12"></line>
                    </svg>
                  </button>
                </th>
                <th className="col-more">
                  <button className="more-options-btn" title="Tuỳ chọn thêm">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#787774" strokeWidth="2">
                      <circle cx="12" cy="12" r="1"></circle>
                      <circle cx="19" cy="12" r="1"></circle>
                      <circle cx="5" cy="12" r="1"></circle>
                    </svg>
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              {tableData.rows.map((row) => (
                <TableRow
                  key={row._rowId}
                  row={row}
                  columns={tableData.columns}
                  isSelected={selectedRows.includes(row._rowId)}
                  onToggleSelect={() => toggleRowSelection(row._rowId)}
                  onUpdateCell={updateCell}
                  onDelete={() => deleteRow(row._rowId)}
                />
              ))}
            </tbody>
          </table>
        </div>
        
        {/* Add Row Button */}
        <div className="add-row-section">
          <button onClick={addRow} className="add-row-btn">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="12" y1="5" x2="12" y2="19"></line>
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
            Thêm hàng
          </button>
        </div>
      </div>

      {/* Import Section */}
      <div className="import-section">
        <textarea
          className="import-textarea"
          placeholder="Dán JSON hoặc CSV/Plain text ở đây..."
          value={importText}
          onChange={(e) => setImportText(e.target.value)}
          rows={6}
        />
        <div className="import-actions">
          <button className="btn" onClick={handleImportJson}>Import JSON</button>
          <button className="btn" onClick={handleImportText}>Import Text</button>
        </div>
      </div>

      <ColumnFormModal 
        isOpen={showColumnModal}
        onClose={() => setShowColumnModal(false)}
        onSubmit={handleAddColumn}
      />
    </>
  );
}

export default TableView;
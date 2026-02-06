// TableManager.jsx - Quản lý danh sách bảng
import { useState, useEffect, useRef } from 'react';
import { tablesAPI } from '../../api';
import { useNotification } from '../noti';
import TableView from './TableView';
import './TableList.css';

function TableManager() {
  const [tables, setTables] = useState([]);
  const [selectedTable, setSelectedTable] = useState(null);
  const notification = useNotification();
  const [contextMenu, setContextMenu] = useState(null);
  const [selectedMenuTable, setSelectedMenuTable] = useState(null);
  const [editingTable, setEditingTable] = useState(null);
  const [editingName, setEditingName] = useState('');
  const contextMenuRef = useRef(null);
  const inputRef = useRef(null);  

  // Close context menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (contextMenuRef.current && !contextMenuRef.current.contains(event.target)) {
        closeContextMenu();
      }
    };

    if (contextMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [contextMenu]);

  // Focus input when editing starts
  useEffect(() => {
    if (editingTable && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editingTable]);

  const handleTabClick = (e, table) => {
    e.preventDefault();
    e.stopPropagation();

    if (selectedTable?.id === table.id) {
      const rect = e.currentTarget.getBoundingClientRect();

      // Click lần 2 trên cùng bảng -> mở menu
      setSelectedMenuTable(table);
      setContextMenu({
        x: rect.left,
        y: rect.bottom + 8
      });
    } else {
      // Click lần đầu -> chỉ chọn bảng
      setSelectedTable(table);
      closeContextMenu();
    }
  };

  const closeContextMenu = () => {
    setContextMenu(null);
    setSelectedMenuTable(null);
  };

  const handleOpenTable = (table) => {
    setSelectedTable(table);
    closeContextMenu();
  };

  useEffect(() => {
    loadTables();
  }, []);

  const loadTables = async () => {
    try {
      const response = await tablesAPI.getAll();
      const collectionNames = response.data?.data || [];
      const tableObjects = collectionNames.map((name) => ({
        id: name,
        name: name.startsWith('Table_') && name.match(/^Table_\d+$/) ? 'Table' : name,
        description: ''
      }));
      setTables(tableObjects);
    } catch (error) {
      console.error('Error loading tables:', error);
      setTables([]);
      notification.error('Lỗi khi tải danh sách bảng');
    }
  };

  const handleCreateTable = async () => {
    try {
      const timestamp = Date.now();
      const tableName = `Table_${timestamp}`;
      await tablesAPI.initCollection(tableName);
      await loadTables();
      notification.success('Tạo bảng thành công!');
    } catch (error) {
      console.error('Error creating table:', error);
      notification.error('Lỗi khi tạo bảng');
    }
  };

  const handleDeleteTable = async (e) => {
  if (!selectedMenuTable) return;

  e.stopPropagation();
  const confirmed = await notification.confirm({
    title: 'Bạn có chắc chắn?',
    text: 'Bạn sẽ không thể hoàn tác hành động này!',
    icon: 'warning',
    confirmButtonText: 'Có, xóa nó!',
    cancelButtonText: 'Không, hủy bỏ!'
  });
  
  if (confirmed) {
    try {
      await tablesAPI.deleteCollection(selectedMenuTable.id); // Dùng selectedMenuTable.id
      if (selectedTable?.id === selectedMenuTable.id) {
        setSelectedTable(null);
      }
      
      await loadTables();
      notification.success('Đã xóa bảng thành công!');
    } catch (error) {
      console.error('Error deleting table:', error);
      notification.error('Lỗi khi xóa bảng');
    }
  } else {
    notification.info('Đã hủy xóa bảng');
  }
  closeContextMenu();
};

  const startRenameTable = () => {
    if (!selectedMenuTable) return;
    setEditingTable(selectedMenuTable.id);
    setEditingName(selectedMenuTable.name);
    closeContextMenu();
  };

  const handleRenameSubmit = async (tableId) => {
    if (!editingName.trim()) {
      setEditingTable(null);
      return;
    }

    const table = tables.find(t => t.id === tableId);
    if (!table || editingName === table.name) {
      setEditingTable(null);
      return;
    }

    try {
      await tablesAPI.rename(tableId, editingName);
      const updatedTables = tables.map(t =>
        t.id === tableId ? { ...t, id: editingName, name: editingName } : t
      );
      setTables(updatedTables);
      
      if (selectedTable?.id === tableId) {
        setSelectedTable({ ...selectedTable, id: editingName, name: editingName });
      }
      
      notification.success('Đổi tên bảng thành công!');
    } catch (error) {
      console.error('Error renaming table:', error);
      notification.error('Lỗi khi đổi tên bảng');
    }
    setEditingTable(null);
  };

  const handleKeyDown = (e, tableId) => {
    if (e.key === 'Enter') {
      handleRenameSubmit(tableId);
    } else if (e.key === 'Escape') {
      setEditingTable(null);
    }
  };

  return (
    <div className="table-list-page">
      <div className="page-content">
        {/* Page Header */}
        <div className="page-header">
          <h1 className="page-title">Cơ sở dữ liệu</h1>
        </div>

        {/* Tables Tabs */}
        <div className="tables-tabs-container">
          <div className="tables-tabs">
            {tables.map((table) => (
              <div key={table.id} className="table-tab-wrapper">
                <button
                  onClick={(e) => handleTabClick(e, table)}
                  className={`table-tab ${selectedTable?.id === table.id ? 'active' : ''}`}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="3" width="7" height="7"></rect>
                    <rect x="14" y="3" width="7" height="7"></rect>
                    <rect x="14" y="14" width="7" height="7"></rect>
                    <rect x="3" y="14" width="7" height="7"></rect>
                  </svg>
                  {editingTable === table.id ? (
                    <input
                      ref={inputRef}
                      type="text"
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      onBlur={() => handleRenameSubmit(table.id)}
                      onKeyDown={(e) => handleKeyDown(e, table.id)}
                      className="tab-name-input-edit"
                      onClick={(e) => e.stopPropagation()}
                    />
                  ) : (
                    <span>{table.name}</span>
                  )}
                </button>
              </div>
            ))}
            <button className="tab-add-btn" onClick={handleCreateTable}>
              +
            </button>
          </div>
        </div>

        {/* Context Menu */}
        {contextMenu && selectedMenuTable && (
          <div
            ref={contextMenuRef}
            className="context-menu"
            style={{
              position: 'absolute',
              top: `${contextMenu.y}px`,
              left: `${contextMenu.x}px`,
            }}
          >
            <button
              className="context-menu-item"
              onClick={startRenameTable}
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
                <path d="M10.5 1.5l2 2-7 7H3.5v-2l7-7zm.7-.7a1 1 0 011.4 0l.6.6a1 1 0 010 1.4l-.6.6-2-2 .6-.6z"/>
              </svg>
              <span>Rename</span>
            </button>
            <button
              className="context-menu-item context-menu-item-danger"
              onClick={handleDeleteTable}
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
                <path d="M5 2h4v1h3v1H2V3h3V2zm1 3v6h2V5H6zm-2 0v6h1V5H4zm5 0v6h1V5H9z"/>
              </svg>
              <span>Delete</span>
            </button>
          </div>
        )}

        {selectedTable ? (
          <TableView selectedTable={selectedTable} />
        ) : (
          <div className="empty-state">
            Chọn một bảng hoặc tạo bảng mới để bắt đầu
          </div>
        )}
      </div>
    </div>
  );
}

export default TableManager;
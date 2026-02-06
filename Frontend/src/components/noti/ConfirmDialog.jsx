// d:\F\FALL25\SWP391\LuxDine\table-render\frontend\src\components\noti\ConfirmDialog.jsx

import './ConfirmDialog.css';

function ConfirmDialog({ title, text, icon, confirmButtonText, cancelButtonText, onConfirm, onCancel }) {
  const getIcon = () => {
    switch (icon) {
      case 'warning':
        return (
          <svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="#facea8" strokeWidth="1">
            <circle cx="12" cy="12" r="11" fill="#facea8" fillOpacity="0.2" />
            <path d="M12 8v4m0 4h.01" stroke="#f8bb86" strokeWidth="2" strokeLinecap="round"/>
          </svg>
        );
      case 'success':
        return (
          <svg width="80" height="80" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="11" stroke="#a5dc86" strokeWidth="2" fill="#a5dc86" fillOpacity="0.2"/>
            <path d="M8 12l2 2 4-4" stroke="#a5dc86" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        );
      case 'error':
        return (
          <svg width="80" height="80" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="11" stroke="#f27474" strokeWidth="2" fill="#f27474" fillOpacity="0.2"/>
            <path d="M15 9l-6 6m0-6l6 6" stroke="#f27474" strokeWidth="2" strokeLinecap="round"/>
          </svg>
        );
      default:
        return null;
    }
  };

  return (
    <div className="swal-overlay" onClick={onCancel}>
      <div className="swal-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="swal-icon">
          {getIcon()}
        </div>
        <h2 className="swal-title">{title}</h2>
        <p className="swal-text">{text}</p>
        <div className="swal-actions">
          <button className="swal-btn swal-btn-confirm" onClick={onConfirm}>
            {confirmButtonText || 'OK'}
          </button>
          <button className="swal-btn swal-btn-cancel" onClick={onCancel}>
            {cancelButtonText || 'Cancel'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ConfirmDialog;
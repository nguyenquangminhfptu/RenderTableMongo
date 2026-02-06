import api from './index';

export const tablesAPI = {
  // Get all collections (tables)
  getAll: () => api.get('/schema/collections'),
  
  // Get schema of a collection
  getSchema: (collectionName) => 
    api.get(`/schema/collections/${collectionName}`),
  
  // Get all documents in a collection with pagination
  getAllDocuments: (collectionName, page = 0, size = 10) => 
    api.get(`/collections/${collectionName}`, { 
      params: { page, size } 
    }),
  
  // Initialize empty collection
  initCollection: (collectionName) => 
    api.post(`/collections/${collectionName}/init`, {}),

  // Rename collection
  rename: (collectionName, newName) =>
    api.put(`/collections/${collectionName}/rename/${newName}`, {}),
  
  // Delete collection (toàn bộ)
  deleteCollection: (collectionName) =>
    api.delete(`/collections/${collectionName}/drop`),

  // Create new document
  create: (collectionName, data) => 
    api.post(`/collections/${collectionName}`, { 
      data 
    }),

  // Create multiple documents
  createMany: (collectionName, dataList) => 
    api.post(`/collections/${collectionName}/bulk`, dataList),
  
  // Update document
  update: (collectionName, id, data) => 
    api.put(`/collections/${collectionName}/${id}`, { 
      data 
    }),
  
  // Partial update document
  partialUpdate: (collectionName, id, data) => 
    api.patch(`/collections/${collectionName}/${id}`, { 
      data 
    }),
  
  // Delete document (một document)
  deleteDocument: (collectionName, id) => 
    api.delete(`/collections/${collectionName}/${id}`),
  
  // Soft delete document
  softDelete: (collectionName, id) => 
    api.post(`/collections/${collectionName}/${id}/soft-delete`),
  
  // Search documents
  search: (collectionName, criteria) => 
    api.post(`/collections/${collectionName}/search`, criteria),
  
  // Add field to all documents in collection
  addField: (collectionName, fieldName, defaultValue) => 
    api.post(`/collections/${collectionName}/fields/${fieldName}`, null, {
      params: { defaultValue }
    }),
    removeField: (collectionName, fieldName) =>
    api.delete(`/collections/${collectionName}/fields/${fieldName}`),

  importJson: (collectionName, data) =>
    api.post(`/collections/${collectionName}/import/json`, data),

  importText: (collectionName, text) =>
    api.post(`/collections/${collectionName}/import/text`, text, {
      headers: { 'Content-Type': 'text/plain' }
    }),
};
import api from './index';

export const rowsAPI = {
  // Get all documents in a collection (alias for consistency)
  getByTableId: (collectionName, page = 0, size = 10) => 
    api.get(`/collections/${collectionName}`, { 
      params: { page, size } 
    }),
  
  // Get document by ID
  getById: (collectionName, id) => 
    api.get(`/collections/${collectionName}/${id}`),
  
  // Create new document
  create: (collectionName, data) => 
    api.post(`/collections/${collectionName}`, { 
      data 
    }),
  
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
  
  // Delete document
  delete: (collectionName, id) => 
    api.delete(`/collections/${collectionName}/${id}`),
  
  // Soft delete document
  softDelete: (collectionName, id) => 
    api.post(`/collections/${collectionName}/${id}/soft-delete`),
};
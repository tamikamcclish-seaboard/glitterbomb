import { useState, useEffect, useCallback } from 'react';
import { Box } from '@mui/material';
import CatalogTable from '../components/CatalogTable';
import ItemFormModal, { type ItemFormData } from '../components/ItemFormModal';
import {
  type CatalogItem, type Category,
  getCategories, createItem, updateItem,
} from '../services/itemService';
import { useToast } from '../hooks/useToast';

export default function CatalogManagement() {
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<CatalogItem | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);
  const { showToast } = useToast();

  useEffect(() => {
    getCategories().then(setCategories).catch(() => {});
  }, []);

  const handleAdd = useCallback(() => {
    setEditItem(null);
    setModalOpen(true);
  }, []);

  const handleEdit = useCallback((item: CatalogItem) => {
    setEditItem(item);
    setModalOpen(true);
  }, []);

  const handleSave = async (data: ItemFormData) => {
    try {
      if (editItem) {
        await updateItem(editItem.id, data);
        showToast('Item Updated', `${data.name} has been updated.`);
      } else {
        await createItem(data);
        showToast('Item Created', `${data.name} has been added to the catalog.`);
      }
      setModalOpen(false);
      setRefreshKey(k => k + 1);
    } catch {
      showToast('Save Failed', 'Could not save the item.', 'error');
    }
  };

  return (
    <Box>
      <CatalogTable onEdit={handleEdit} onAdd={handleAdd} refreshKey={refreshKey} />
      <ItemFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
        item={editItem}
        categories={categories}
      />
    </Box>
  );
}

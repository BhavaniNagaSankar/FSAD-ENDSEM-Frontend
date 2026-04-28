import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../api';
import { useAuth } from './AuthContext';

const LibraryContext = createContext(null);

export const LibraryProvider = ({ children }) => {
  const { user } = useAuth();
  const [resources, setResources] = useState([]);
  const [bookmarks, setBookmarks] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadResources = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/api/resources');
      setResources(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      console.error('Failed to load resources:', err?.response?.data || err?.message || err);
      setResources([]);
      setError('Failed to load resources');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadUserLibraryData = useCallback(async () => {
    if (!user?.id) {
      setBookmarks([]);
      setHistory([]);
      return;
    }

    try {
      const [bookmarksResponse, historyResponse] = await Promise.all([
        api.get(`/api/users/${user.id}/bookmarks`),
        api.get(`/api/users/${user.id}/history`)
      ]);

      setBookmarks(Array.isArray(bookmarksResponse.data) ? bookmarksResponse.data : []);
      setHistory(Array.isArray(historyResponse.data) ? historyResponse.data : []);
    } catch (err) {
      console.error('Failed to load bookmarks/history:', err?.response?.data || err?.message || err);
      setBookmarks([]);
      setHistory([]);
    }
  }, [user?.id]);

  useEffect(() => {
    if (!user?.id) {
      setResources([]);
      setBookmarks([]);
      setHistory([]);
      return;
    }

    loadResources();
  }, [user?.id, loadResources]);

  useEffect(() => {
    loadUserLibraryData();
  }, [loadUserLibraryData]);

  const addResource = async (resource) => {
    try {
      const payload = {
        ...resource,
        tags: Array.isArray(resource.tags)
          ? resource.tags
          : String(resource.tags || '')
              .split(',')
              .map((value) => value.trim())
              .filter(Boolean),
        featured: Boolean(resource.featured)
      };
      const response = await api.post('/api/resources', payload);
      if (response?.data) {
        setResources((prev) => [response.data, ...prev]);
      }
    } catch (err) {
      console.error('Failed to add resource:', err?.response?.data || err?.message || err);
    }
  };

  const updateResource = async (id, updatedData) => {
    try {
      const response = await api.patch(`/api/resources/${id}`, updatedData);
      if (response?.data) {
        setResources((prev) => prev.map((resource) => (resource.id === id ? response.data : resource)));
      }
    } catch (err) {
      console.error('Failed to update resource:', err?.response?.data || err?.message || err);
    }
  };

  const deleteResource = async (id) => {
    try {
      await api.delete(`/api/resources/${id}`);
      setResources((prev) => prev.filter((resource) => resource.id !== id));
    } catch (err) {
      console.error('Failed to delete resource:', err?.response?.data || err?.message || err);
    }
  };

  const toggleBookmark = async (id) => {
    if (!user?.id) {
      return;
    }

    try {
      if (bookmarks.includes(id)) {
        const response = await api.delete(`/api/users/${user.id}/bookmarks/${id}`);
        setBookmarks(Array.isArray(response?.data?.bookmarks) ? response.data.bookmarks : []);
      } else {
        const response = await api.post(`/api/users/${user.id}/bookmarks/${id}`);
        setBookmarks(Array.isArray(response?.data?.bookmarks) ? response.data.bookmarks : []);
      }
    } catch (err) {
      console.error('Failed to update bookmark:', err?.response?.data || err?.message || err);
    }
  };

  const addToHistory = async (id) => {
    if (!user?.id) {
      return;
    }

    try {
      const response = await api.post(`/api/users/${user.id}/history`, { resourceId: id });
      const entry = response?.data;
      if (entry?.id && entry?.timestamp) {
        setHistory((prev) => {
          const filtered = prev.filter((item) => item.id !== entry.id);
          return [entry, ...filtered].slice(0, 50);
        });
      }
      setResources((prev) => prev.map((resource) => (
        resource.id === id
          ? { ...resource, downloadCount: (resource.downloadCount || 0) + 1 }
          : resource
      )));
    } catch (err) {
      console.error('Failed to add history:', err?.response?.data || err?.message || err);
    }
  };

  const addReview = async (resourceId, review) => {
    try {
      await api.post(`/api/resources/${resourceId}/reviews`, review);
      const refreshed = await api.get(`/api/resources/${resourceId}`);
      if (refreshed?.data) {
        setResources((prev) => prev.map((resource) => (
          resource.id === resourceId ? refreshed.data : resource
        )));
      }
    } catch (err) {
      console.error('Failed to add review:', err?.response?.data || err?.message || err);
    }
  };

  return (
    <LibraryContext.Provider value={{ 
      resources, 
      bookmarks, 
      history, 
      addResource, 
      updateResource, 
      deleteResource, 
      toggleBookmark, 
      addToHistory,
      addReview,
      loading,
      error,
      refreshResources: loadResources
    }}>
      {children}
    </LibraryContext.Provider>
  );
};

export const useLibrary = () => useContext(LibraryContext);

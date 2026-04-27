import { createContext, useContext, useState, useCallback, useRef, type ReactNode } from 'react';
import { getItems, type CatalogItem } from '../services/itemService';
import { useFarmSelection } from './useFarmSelection';

interface SearchContextValue {
  searchQuery: string;
  searchResults: CatalogItem[] | null;
  isSearching: boolean;
  onSearch: (query: string) => void;
  clearSearch: () => void;
}

const SearchContext = createContext<SearchContextValue>({
  searchQuery: '',
  searchResults: null,
  isSearching: false,
  onSearch: () => {},
  clearSearch: () => {},
});

export function useSearch() {
  return useContext(SearchContext);
}

export function SearchProvider({ children }: { children: ReactNode }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<CatalogItem[] | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const { farmType, farmSize } = useFarmSelection();

  const onSearch = useCallback((query: string) => {
    setSearchQuery(query);

    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (!query.trim()) {
      setSearchResults(null);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    debounceRef.current = setTimeout(async () => {
      try {
        const items = await getItems(undefined, query.trim(), farmType, farmSize);
        setSearchResults(items);
      } catch {
        setSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 300);
  }, [farmType, farmSize]);

  const clearSearch = useCallback(() => {
    setSearchQuery('');
    setSearchResults(null);
    setIsSearching(false);
    if (debounceRef.current) clearTimeout(debounceRef.current);
  }, []);

  return (
    <SearchContext.Provider value={{ searchQuery, searchResults, isSearching, onSearch, clearSearch }}>
      {children}
    </SearchContext.Provider>
  );
}

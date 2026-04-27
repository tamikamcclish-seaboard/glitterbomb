import { useState, useEffect, useRef } from 'react';
import { Autocomplete, TextField, CircularProgress } from '@mui/material';
import { userService, type UserSearchResult } from '../../services/userService';

interface ADUserSearchProps {
  value: string;
  onChange: (upn: string, displayName: string) => void;
  label?: string;
  disabled?: boolean;
  error?: boolean;
  helperText?: string;
}

export default function ADUserSearch({
  value,
  onChange,
  label = 'Search User',
  disabled,
  error,
  helperText,
}: ADUserSearchProps) {
  const [inputValue, setInputValue] = useState(value ?? '');
  const [options, setOptions] = useState<UserSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (value !== inputValue && value !== undefined) {
      setInputValue(value);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const handleInputChange = (_: React.SyntheticEvent, newInput: string) => {
    setInputValue(newInput);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (newInput.length < 2) {
      setOptions([]);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const results = await userService.search(newInput);
        setOptions(results);
      } catch {
        setOptions([]);
      } finally {
        setLoading(false);
      }
    }, 300);
  };

  return (
    <Autocomplete<UserSearchResult>
      options={options}
      loading={loading}
      inputValue={inputValue}
      onInputChange={handleInputChange}
      onChange={(_, selected) => {
        if (selected && typeof selected !== 'string') {
          onChange(selected.userPrincipalName, selected.displayName);
        } else {
          onChange('', '');
        }
      }}
      getOptionLabel={(opt) =>
        typeof opt === 'string' ? opt : `${opt.displayName} (${opt.userPrincipalName})`
      }
      isOptionEqualToValue={(opt, val) => opt.userPrincipalName === val.userPrincipalName}
      filterOptions={(x) => x}
      disabled={disabled}
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          error={error}
          helperText={helperText}
          InputProps={{
            ...params.InputProps,
            endAdornment: (
              <>
                {loading && <CircularProgress color="inherit" size={20} />}
                {params.InputProps.endAdornment}
              </>
            ),
          }}
        />
      )}
    />
  );
}

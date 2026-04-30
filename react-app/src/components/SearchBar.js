// src/components/SearchBar.js
import React, { useEffect, useState } from 'react';
import { TextField, InputAdornment, IconButton, Box } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import ClearIcon from '@mui/icons-material/Clear';

export default function SearchBar({ value = '', onChange = () => {}, onSubmit = null }) {
  // état local pour rendre le champ indépendant du parent (empêche "blocage")
  const [local, setLocal] = useState(value ?? '');

  // si parent met à jour value (ex : réinitialisation), on synchronise
  useEffect(() => {
    setLocal(value ?? '');
  }, [value]);

  const handleChange = (e) => {
    const v = e.target.value;
    setLocal(v);
    // on propage tout de suite au parent
    try { onChange(v); } catch (err) { /* safe */ }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (typeof onSubmit === 'function') onSubmit(local.trim());
    }
  };

  const handleClear = () => {
    setLocal('');
    try { onChange(''); } catch {}
    if (typeof onSubmit === 'function') onSubmit('');
  };

  return (
    <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', mb: 2 }}>
      <TextField
        fullWidth
        variant="outlined"
        placeholder="Rechercher par titre, auteur ou texte..."
        value={local}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon color="action" />
            </InputAdornment>
          ),
          endAdornment: (
            <InputAdornment position="end">
              {local ? (
                <IconButton size="small" onClick={handleClear} aria-label="Effacer">
                  <ClearIcon />
                </IconButton>
              ) : null}
            </InputAdornment>
          ),
        }}
        inputProps={{ 'aria-label': 'barre de recherche' }}
      />

      <IconButton
        color="primary"
        onClick={() => (typeof onSubmit === 'function' ? onSubmit(local.trim()) : onChange(local.trim()))}
        sx={{ bgcolor: 'primary.main', color: '#fff', '&:hover': { bgcolor: 'primary.dark' } }}
        aria-label="chercher"
      >
        <SearchIcon />
      </IconButton>
    </Box>
  );
}

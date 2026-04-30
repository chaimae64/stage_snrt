// src/pages/Home.js
import React, { useEffect, useState, useMemo } from 'react';
import { Box, Paper, CircularProgress, Typography } from '@mui/material';
import Grid from '@mui/material/Grid2';
import axios from 'axios';

import SearchBar from '../components/SearchBar';
import AudioList from '../components/AudioList';
import AudioPlayer from '../components/AudioPlayer';
import AudioDetails from '../components/AudioDetails';

const API = process.env.REACT_APP_API_URL || 'http://localhost:8080/api/audios';

export default function Home() {
  const [audios, setAudios] = useState([]);
  const [selected, setSelected] = useState(null);
  const [query, setQuery] = useState(''); // important: initialisé à '' (pas null)
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadAll();
  }, []);

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axios.get(API);
      setAudios(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      console.error(e);
      setError('Impossible de charger la liste des audios.');
    } finally {
      setLoading(false);
    }
  };

  // filtrage client-side (rapide, immédiat)
  const filtered = useMemo(() => {
    const q = (query || '').trim().toLowerCase();
    if (!q) return audios;
    return audios.filter((a) => {
      const title = (a.metadata?.title || a.filename || '').toString().toLowerCase();
      const author = (a.metadata?.author || '').toString().toLowerCase();
      const text = (a.text || '').toString().toLowerCase();
      return title.includes(q) || author.includes(q) || text.includes(q);
    });
  }, [audios, query]);

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        🎵 RadioStruct — Bibliothèque
      </Typography>

      <SearchBar
        value={query}
        onChange={(v) => {
          // debug rapide -> dé-commenter si tu veux voir les events
          // console.log('onChange reçu dans Home:', v);
          setQuery(v);
        }}
        onSubmit={(q) => {
          // sur Enter ou bouton, on met juste le query (filtrage client déjà en place)
          setQuery(q);
        }}
      />

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 4 }}>
          <Paper sx={{ p: 1, height: '70vh', overflow: 'auto' }}>
            {loading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
                <CircularProgress />
              </Box>
            ) : error ? (
              <Typography color="error" sx={{ p: 2 }}>
                {error}
              </Typography>
            ) : (
              <AudioList audios={filtered} onSelect={setSelected} />
            )}
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, md: 8 }}>
          <Paper sx={{ p: 2, height: '70vh', overflow: 'auto' }}>
            {selected ? (
              <>
                <AudioPlayer
                  audioUrl={
                    selected.fileUrl ||
                    `http://localhost:8080/api/audios/${selected.id}/file`
                  }
                />
                <Box sx={{ mt: 2 }}>
                  <AudioDetails audio={selected} />
                </Box>
              </>
            ) : (
              <Typography color="text.secondary">
                Sélectionne un fichier dans la liste pour voir les détails et l'écouter.
              </Typography>
            )}
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}

// src/components/AudioPlayer.js
import React, { useEffect, useRef, useState } from 'react';
import WaveSurfer from 'wavesurfer.js';
import { Box, Button, Typography } from '@mui/material';

export default function AudioPlayer({ audioUrl }) {
  const waveformRef = useRef(null);
  const wavesurfer = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    if (!audioUrl) return;

    // Si une instance existe déjà, on la détruit avant d'en recréer une
    if (wavesurfer.current) {
      wavesurfer.current.destroy();
    }

    // Création WaveSurfer
    wavesurfer.current = WaveSurfer.create({
      container: waveformRef.current,
      waveColor: '#90caf9',
      progressColor: '#1976d2',
      cursorColor: '#1976d2',
      height: 80,
      responsive: true,
    });

    // Charger le nouvel audio
    wavesurfer.current.load(audioUrl);

    // Événements pour mettre à jour l'état
    wavesurfer.current.on('ready', () => {
      console.log('Audio prêt');
    });

    wavesurfer.current.on('play', () => setIsPlaying(true));
    wavesurfer.current.on('pause', () => setIsPlaying(false));
    wavesurfer.current.on('finish', () => setIsPlaying(false));

    // Cleanup quand le composant est démonté ou que audioUrl change
    return () => {
      if (wavesurfer.current) {
        wavesurfer.current.destroy();
        wavesurfer.current = null;
      }
    };
  }, [audioUrl]);

  const togglePlay = () => {
    if (wavesurfer.current) {
      wavesurfer.current.playPause();
    }
  };

  return (
    <Box>
      <Box ref={waveformRef} sx={{ mb: 2 }} />
      <Button
        variant="contained"
        color={isPlaying ? 'secondary' : 'primary'}
        onClick={togglePlay}
        disabled={!audioUrl}
      >
        {isPlaying ? 'Pause' : 'Lecture'}
      </Button>
      <Typography variant="body2" sx={{ mt: 1 }}>
        {audioUrl ? `Lecture de : ${audioUrl}` : 'Aucun fichier sélectionné'}
      </Typography>
    </Box>
  );
}

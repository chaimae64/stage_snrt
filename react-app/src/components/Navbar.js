import React from 'react';
import { AppBar, Toolbar, Typography } from '@mui/material';

export default function Navbar() {
  return (
    <AppBar position="static" sx={{ mb: 3 }}>
      <Toolbar>
        <Typography variant="h6" sx={{ flexGrow: 1 }}>
          🎵 Gestion Audio
        </Typography>
      </Toolbar>
    </AppBar>
  );
}

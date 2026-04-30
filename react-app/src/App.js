// src/App.js
import React from "react";
import { Container, Typography, Box, Button } from "@mui/material";
import {
  createBrowserRouter,
  RouterProvider,
  Link
} from "react-router-dom";

import AudioList from "./components/AudioList";
import AudioDetails from "./components/AudioDetails";
import Dashboard from "./components/Dashboard";
import snrtLogo from "./assets/snrt-logo.png";

function HomePage() {
  return (
    <Container maxWidth="lg">
      {/* EN-TÊTE */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          position: "relative",
          padding: "20px 0",
          borderBottom: "2px solid #eee",
          marginBottom: "20px"
        }}
      >
        <img
          src={snrtLogo}
          alt="Logo SNRT"
          style={{ height: "100px", marginLeft: "10px" }}
        />

        <Typography
          variant="h3"
          sx={{
            fontWeight: "bold",
            color: "#1a237e",
            position: "absolute",
            left: "50%",
            transform: "translateX(-50%)",
            textAlign: "center"
          }}
        >
          Bibliothèque des Archives Sonores
        </Typography>
      </Box>

      {/* ✅ Bouton vers Dashboard */}
      <Box textAlign="center" mb={3}>
        <Button
          variant="contained"
          color="primary"
          component={Link}
          to="/dashboard"
        >
          Voir les statistiques
        </Button>
      </Box>

      {/* Liste des audios */}
      <AudioList />
    </Container>
  );
}

// Définition des routes
const router = createBrowserRouter([
  { path: "/", element: <HomePage /> },
  {
    path: "/audio/:id",
    element: (
      <Container maxWidth="lg">
        <AudioDetails />
      </Container>
    )
  },
  {
    path: "/dashboard",
    element: (
      <Container maxWidth="lg">
        <Dashboard />
      </Container>
    )
  }
]);

export default function App() {
  return <RouterProvider router={router} />;
}

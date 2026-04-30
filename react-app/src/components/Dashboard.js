import React, { useEffect, useState } from "react";
import {
  Box, Typography, Grid, Paper, Button, Card, CardContent,
  useTheme, useMediaQuery, Chip, Stack, CircularProgress
} from "@mui/material";
import {
  TrendingUp, LibraryMusic, AccessTime, Person, Category
} from "@mui/icons-material";
import { Link } from "react-router-dom";
import axios from "axios";
import {
  ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  LineChart, Line, PieChart, Pie, Cell
} from "recharts";

// Palette de couleurs harmonieuse et cohérente
const COLORS = ["#1a237e", "#1565c0", "#2e7d32", "#ef6c00", "#ad1457", "#6a1b9a", "#00838f", "#5d4037", "#c62828", "#283593"];

// Fonction pour nettoyer et normaliser les noms de catégories
const cleanCategoryName = (name) => {
  if (!name || name === "Inconnue") return "Inconnue";
  
  // Nettoyer les catégories basées sur le texte fourni
  if (name.includes("CATEGORIES/Archive")) {
    if (name.includes("Musique/Chanson Moderne")) return "Musique/Chanson Moderne";
    if (name.includes("Catalogue/Emission Religieuse")) return "Émission Religieuse";
    if (name.includes("ch.international/Emission Culturelle")) return "Émission Culturelle Internationale";
    if (name.includes("ch.international/chroniques")) return "Chroniques Internationales";
    if (name.includes("ch.nationale/Emission Religieuse")) return "Émission Religieuse Nationale";
    if (name.includes("ch.nationale/Emission culturelle")) return "Émission Culturelle Nationale";
    if (name.includes("ch.nationale/Series")) return "Séries Nationales";
    if (name.includes("Archive sport/Sport")) return "Sport";
    return "Archive";
  }
  
  // Gérer les valeurs NaN et autres cas
  if (name === "NaN" || name === "undefined" || name === "null") return "Inconnue";
  
  // Retourner le nom original si aucun pattern n'est détecté
  return name;
};

// Composant Tooltip personnalisé pour les graphiques
const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <Paper elevation={3} sx={{ p: 1.5, background: "rgba(255, 255, 255, 0.95)" }}>
        <Typography variant="body2" fontWeight="bold" color="text.primary" gutterBottom>
          {label}
        </Typography>
        <Typography variant="body2" color="primary">
          {`Nombre: ${payload[0].value}`}
        </Typography>
      </Paper>
    );
  }
  return null;
};

// Composant de légende personnalisée pour éviter les chevauchements
const CustomizedLegend = (props) => {
  const { payload } = props;
  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', mt: 2 }}>
      {payload.map((entry, index) => (
        <Box key={`legend-${index}`} sx={{ display: 'flex', alignItems: 'center', m: 0.5 }}>
          <Box sx={{ 
            width: 12, 
            height: 12, 
            backgroundColor: entry.color, 
            mr: 1, 
            borderRadius: '2px' 
          }} />
          <Typography variant="body2" sx={{ fontSize: '0.75rem' }}>
            {entry.value}
          </Typography>
        </Box>
      ))}
    </Box>
  );
};

export default function Dashboard() {
  const [audios, setAudios] = useState([]);
  const [loading, setLoading] = useState(true);
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const isTablet = useMediaQuery(theme.breakpoints.down("md"));

  useEffect(() => {
    setLoading(true);
    axios.get("http://localhost:8080/api/audios")
      .then(res => {
        setAudios(res.data);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "100vh" }}>
        <CircularProgress size={60} thickness={4} sx={{ color: "#1a237e" }} />
      </Box>
    );
  }

  // KPIs
  const totalAudios = audios.length;
  const totalDuration = audios.reduce((sum, a) => sum + (a.metadata?.["durée(ms)"] || 0), 0);
  const totalHours = (totalDuration / 3600000).toFixed(1);
  const avgDuration = totalAudios > 0 ? (totalDuration / totalAudios / 60000).toFixed(1) : 0;

  // Répartition par auteur (top 10)
  const authors = {};
  audios.forEach(a => {
    const author = a.metadata?.author || a.metadata?.interpret || "Inconnu";
    authors[author] = (authors[author] || 0) + 1;
  });
  const authorData = Object.entries(authors)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 10);

  // Répartition par catégorie - CORRIGÉE
  const categories = {};
  audios.forEach(a => {
    const rawCategory = a.metadata?.class_name || "Inconnue";
    const cleanCategory = cleanCategoryName(rawCategory);
    categories[cleanCategory] = (categories[cleanCategory] || 0) + 1;
  });
  
  const categoryData = Object.entries(categories)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  // Évolution par année
  const years = {};
  audios.forEach(a => {
    const date = new Date(a.metadata?.record_date || a.created_at);
    const year = date.getFullYear();
    if (!isNaN(year) && year > 1970) years[year] = (years[year] || 0) + 1;
  });
  const yearData = Object.entries(years)
    .sort((a, b) => a[0] - b[0])
    .map(([year, value]) => ({ year, value }));

  // Formatage des nombres longs
  const formatNumber = (num) => {
    return new Intl.NumberFormat('fr-FR').format(num);
  };

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, background: "linear-gradient(135deg, #f5f7fa 0%, #e4e8f0 100%)", minHeight: "100vh" }}>
      {/* En-tête */}
      <Box sx={{ display: "flex", flexDirection: { xs: "column", sm: "row" }, justifyContent: "space-between", alignItems: { xs: "flex-start", sm: "center" }, mb: 4, gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ color: "#1a237e", fontWeight: "bold", mb: 0.5 }}>
            Tableau de bord des Archives Sonores
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Analyse et visualisation de votre collection audio
          </Typography>
        </Box>
        <Button variant="contained" color="primary" component={Link} to="/" startIcon={<TrendingUp />}>
          Retour à l'accueil
        </Button>
      </Box>

      {/* Cartes de statistiques */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ 
            borderRadius: "16px", 
            boxShadow: "0 8px 16px rgba(26, 35, 126, 0.1)",
            background: "linear-gradient(135deg, #1a237e 0%, #283593 100%)",
            color: "white",
            height: "100%"
          }}>
            <CardContent sx={{ p: 3, display: "flex", flexDirection: "column", alignItems: "center" }}>
              <LibraryMusic sx={{ fontSize: 40, mb: 1.5 }} />
              <Typography variant="h3" sx={{ fontWeight: "bold", mb: 1 }}>
                {formatNumber(totalAudios)}
              </Typography>
              <Typography variant="body1" align="center">
                Total des enregistrements
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ 
            borderRadius: "16px", 
            boxShadow: "0 8px 16px rgba(239, 108, 0, 0.1)",
            background: "linear-gradient(135deg, #ef6c00 0%, #f57c00 100%)",
            color: "white",
            height: "100%"
          }}>
            <CardContent sx={{ p: 3, display: "flex", flexDirection: "column", alignItems: "center" }}>
              <AccessTime sx={{ fontSize: 40, mb: 1.5 }} />
              <Typography variant="h3" sx={{ fontWeight: "bold", mb: 1 }}>
                {totalHours}
              </Typography>
              <Typography variant="body1" align="center">
                Heures d'écoute
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ 
            borderRadius: "16px", 
            boxShadow: "0 8px 16px rgba(46, 125, 50, 0.1)",
            background: "linear-gradient(135deg, #2e7d32 0%, #388e3c 100%)",
            color: "white",
            height: "100%"
          }}>
            <CardContent sx={{ p: 3, display: "flex", flexDirection: "column", alignItems: "center" }}>
              <AccessTime sx={{ fontSize: 40, mb: 1.5 }} />
              <Typography variant="h3" sx={{ fontWeight: "bold", mb: 1 }}>
                {avgDuration}
              </Typography>
              <Typography variant="body1" align="center">
                Durée moyenne (min)
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ 
            borderRadius: "16px", 
            boxShadow: "0 8px 16px rgba(106, 27, 154, 0.1)",
            background: "linear-gradient(135deg, #6a1b9a 0%, #8e24aa 100%)",
            color: "white",
            height: "100%"
          }}>
            <CardContent sx={{ p: 3, display: "flex", flexDirection: "column", alignItems: "center" }}>
              <Person sx={{ fontSize: 40, mb: 1.5 }} />
              <Typography variant="h3" sx={{ fontWeight: "bold", mb: 1 }}>
                {Object.keys(authors).length}
              </Typography>
              <Typography variant="body1" align="center">
                Auteurs différents
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Graphiques - Disposition verticale */}
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        {/* BarChart Auteurs avec couleurs harmonisées */}
        <Paper sx={{ 
          p: 3, 
          borderRadius: "16px", 
          boxShadow: "0 4px 12px rgba(0, 0, 0, 0.05)",
        }}>
          <Box sx={{ display: "flex", alignItems: "center", mb: 3 }}>
            <Person sx={{ color: "#1565c0", mr: 1.5, fontSize: 28 }} />
            <Typography variant="h5" sx={{ fontWeight: "bold", color: "#333" }}>
              Répartition par auteur (Top 10)
            </Typography>
          </Box>
          <Box sx={{ height: 400 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                layout="vertical"
                data={authorData}
                margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} />
                <XAxis type="number" tick={{ fill: "#666" }} />
                <YAxis 
                  type="category" 
                  dataKey="name" 
                  tick={{ fill: "#666", fontSize: isMobile ? 10 : 12 }}
                  width={isMobile ? 80 : 100}
                />
                <Tooltip content={<CustomTooltip />} />
                {authorData.map((entry, index) => (
                  <Bar 
                    key={index} 
                    dataKey="value" 
                    fill={COLORS[index % COLORS.length]} 
                    radius={[0, 4, 4, 0]} 
                    name={entry.name}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </Box>
          <CustomizedLegend payload={authorData.map((entry, index) => ({
            value: entry.name,
            color: COLORS[index % COLORS.length],
            type: "square"
          }))} />
        </Paper>

        {/* PieChart Catégories avec taille très agrandie et légende externe */}
        <Paper sx={{ 
          p: 3, 
          borderRadius: "16px", 
          boxShadow: "0 4px 12px rgba(0, 0, 0, 0.05)",
        }}>
          <Box sx={{ display: "flex", alignItems: "center", mb: 3 }}>
            <Category sx={{ color: "#2e7d32", mr: 1.5, fontSize: 28 }} />
            <Typography variant="h5" sx={{ fontWeight: "bold", color: "#333" }}>
              RÉPARTITION PAR CATÉGORIE
            </Typography>
          </Box>
          <Box sx={{ 
            display: 'flex', 
            flexDirection: { xs: 'column', lg: 'row' }, 
            alignItems: 'center', 
            flex: 1,
            minHeight: 500
          }}>
            <Box sx={{ 
              width: { xs: '100%', lg: '60%' }, 
              height: { xs: 350, lg: 450 } 
            }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    outerRadius={isMobile ? 100 : 150}
                    innerRadius={isMobile ? 50 : 80}
                    paddingAngle={1}
                    dataKey="value"
                    label={({ name, percent }) => 
                      percent > 0.02 ? `${(percent * 100).toFixed(0)}%` : ''
                    }
                    labelLine={false}
                  >
                    {categoryData.map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={COLORS[index % COLORS.length]} 
                        stroke="#fff" 
                        strokeWidth={2}
                      />
                    ))}
                  </Pie>
                  <Tooltip 
                    formatter={(value, name, props) => [
                      `${value} enregistrements`, 
                      `${props.payload.name}`
                    ]} 
                  />
                </PieChart>
              </ResponsiveContainer>
            </Box>
            <Box sx={{ 
              width: { xs: '100%', lg: '40%' }, 
              maxHeight: 400, 
              overflow: 'auto', 
              ml: { lg: 2 }, 
              mt: { xs: 2, lg: 0 },
              p: 2,
              border: '1px solid #e0e0e0',
              borderRadius: '8px',
              backgroundColor: '#fafafa'
            }}>
              <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 'bold', color: '#1a237e', textAlign: 'center' }}>
                LÉGENDE DES CATÉGORIES
              </Typography>
              <Stack spacing={1}>
                {categoryData.map((category, index) => (
                  <Box 
                    key={index} 
                    sx={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      p: 1.5,
                      borderRadius: '6px',
                      backgroundColor: index % 2 === 0 ? '#f5f5f5' : 'transparent'
                    }}
                  >
                    <Box sx={{ 
                      width: 16, 
                      height: 16, 
                      backgroundColor: COLORS[index % COLORS.length], 
                      mr: 1.5, 
                      borderRadius: '4px',
                      flexShrink: 0,
                      border: '2px solid #fff',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                    }} />
                    <Box sx={{ flex: 1 }}>
                      <Typography variant="body2" sx={{ fontWeight: 'medium', fontSize: '0.8rem' }}>
                        {category.name}
                      </Typography>
                      <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.7rem' }}>
                        {category.value} enregistrement{category.value > 1 ? 's' : ''}
                      </Typography>
                    </Box>
                  </Box>
                ))}
              </Stack>
            </Box>
          </Box>
        </Paper>

        {/* LineChart Années */}
        <Paper sx={{ 
          p: 3, 
          borderRadius: "16px", 
          boxShadow: "0 4px 12px rgba(0, 0, 0, 0.05)"
        }}>
          <Box sx={{ display: "flex", alignItems: "center", mb: 3 }}>
            <TrendingUp sx={{ color: "#1a237e", mr: 1.5, fontSize: 28 }} />
            <Typography variant="h5" sx={{ fontWeight: "bold", color: "#333" }}>
              Évolution des enregistrements par année
            </Typography>
          </Box>
          <Box sx={{ height: 400 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={yearData}
                margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis 
                  dataKey="year" 
                  tick={{ fill: "#666" }}
                  tickMargin={10}
                />
                <YAxis tick={{ fill: "#666" }} />
                <Tooltip content={<CustomTooltip />} />
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke="#1a237e"
                  strokeWidth={3}
                  dot={{ r: 6, fill: "#1a237e", strokeWidth: 2, stroke: "#fff" }}
                  activeDot={{ r: 8, fill: "#1a237e", stroke: "#fff", strokeWidth: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </Box>
        </Paper>
      </Box>
    </Box>
  );
}
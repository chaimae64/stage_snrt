// src/components/AudioList.js
import React, { useEffect, useState } from "react";
import {
  Box,
  Typography,
  TextField,
  InputAdornment,
  IconButton,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TableSortLabel,
  CircularProgress,
  Grid,
  Button,
  Avatar,
  alpha,
  Pagination,
  Tooltip,
  Menu,
  MenuItem,
  FormControl,
  Select,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  List,
  ListItem,
  ListItemText,
  Checkbox,
  Divider
} from "@mui/material";
import {
  Search,
  Clear,
  FilterList,
  Download,
  Sort,
  Refresh,
  Audiotrack,
  Category
} from "@mui/icons-material";
import axios from "axios";

export default function AudioList() {
  const [allAudios, setAllAudios] = useState([]);
  const [filteredAudios, setFilteredAudios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState("desc");
  const [sortField, setSortField] = useState("date");
  const [filterAnchor, setFilterAnchor] = useState(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [refreshing, setRefreshing] = useState(false);
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [availableCategories, setAvailableCategories] = useState([]);

  // pagination
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  useEffect(() => {
    fetchAllAudios();
  }, []);

  useEffect(() => {
    filterAndSortAudios();
  }, [searchQuery, selectedCategories, statusFilter, sortField, sortOrder, allAudios]);

  // Charger tous les audios
  const fetchAllAudios = () => {
    setLoading(true);
    axios
      .get("http://localhost:8080/api/audios")
      .then((res) => {
        setAllAudios(res.data);
        extractCategoriesFromAudios(res.data);
        setLoading(false);
        setRefreshing(false);
      })
      .catch((err) => {
        console.error("Erreur API :", err);
        setLoading(false);
        setRefreshing(false);
      });
  };

  // Extraire les catégories disponibles à partir des audios
  const extractCategoriesFromAudios = (audios) => {
    const categoriesSet = new Set();
    
    audios.forEach(audio => {
      if (audio.metadata?.class_name && audio.metadata.class_name !== "NaN") {
        // Extraire le nom simplifié de la catégorie
        const simplifiedCategory = simplifyCategoryName(audio.metadata.class_name);
        categoriesSet.add(simplifiedCategory);
      }
    });
    
    const categoriesArray = Array.from(categoriesSet).sort();
    setAvailableCategories(categoriesArray);
  };

  // Simplifier le nom de catégorie
  const simplifyCategoryName = (fullCategoryName) => {
    if (!fullCategoryName || fullCategoryName === "NaN") return "Non classé";
    
    // Extraire la dernière partie du chemin
    const parts = fullCategoryName.split('/');
    return parts[parts.length - 1];
  };

  // Filtrer et trier les audios
  const filterAndSortAudios = () => {
    let filtered = [...allAudios];
    
    // Filtrer par texte de recherche
    if (searchQuery.trim() !== "") {
      const query = searchQuery.toLowerCase().trim();
      filtered = filtered.filter(audio => {
        // Recherche dans le titre
        const titleMatch = audio.metadata?.title && 
          audio.metadata.title.toLowerCase().includes(query);
        
        // Recherche dans le nom de fichier
        const filenameMatch = audio.filename && 
          audio.filename.toLowerCase().includes(query);
        
        // Recherche dans l'auteur
        const authorMatch = getAuthor(audio).toLowerCase().includes(query);
        
        // Recherche dans la transcription
        const textMatch = audio.text && 
          audio.text.toLowerCase().includes(query);
        
        return titleMatch || filenameMatch || authorMatch || textMatch;
      });
    }
    
    // Filtrer par catégories
    if (selectedCategories.length > 0) {
      filtered = filtered.filter(audio => {
        const audioCategory = audio.metadata?.class_name;
        if (!audioCategory || audioCategory === "NaN") return false;
        
        const simplifiedCategory = simplifyCategoryName(audioCategory);
        return selectedCategories.includes(simplifiedCategory);
      });
    }
    
    // Filtrer par statut des métadonnées
    if (statusFilter !== "all") {
      filtered = filtered.filter(audio => {
        if (statusFilter === "withMetadata") return audio.metadata?.title;
        if (statusFilter === "withoutMetadata") return !audio.metadata?.title;
        return true;
      });
    }
    
    // Trier les résultats
    const sorted = filtered.sort((a, b) => {
      let valueA, valueB;
      
      switch (sortField) {
        case "title":
          valueA = (a.metadata?.title || a.filename || "").toLowerCase();
          valueB = (b.metadata?.title || b.filename || "").toLowerCase();
          break;
        case "author":
          valueA = getAuthor(a).toLowerCase();
          valueB = getAuthor(b).toLowerCase();
          break;
        case "category":
          valueA = simplifyCategoryName(a.metadata?.class_name || "").toLowerCase();
          valueB = simplifyCategoryName(b.metadata?.class_name || "").toLowerCase();
          break;
        case "duration":
          valueA = a.metadata?.["durée(ms)"] || 0;
          valueB = b.metadata?.["durée(ms)"] || 0;
          break;
        case "date":
        default:
          valueA = new Date(a.metadata?.record_date || a.created_at);
          valueB = new Date(b.metadata?.record_date || b.created_at);
          break;
      }
      
      if (typeof valueA === 'string') {
        return sortOrder === "asc" 
          ? valueA.localeCompare(valueB)
          : valueB.localeCompare(valueA);
      } else {
        return sortOrder === "asc" ? valueA - valueB : valueB - valueA;
      }
    });
    
    setFilteredAudios(sorted);
    setPage(1); // Réinitialiser à la première page après filtrage
  };

  const handleRefresh = () => {
    setRefreshing(true);
    setSearchQuery("");
    setSelectedCategories([]);
    setStatusFilter("all");
    fetchAllAudios();
  };

  const handleSort = (field) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("desc");
    }
  };

  const getAuthor = (audio) => {
    return (
      (audio.metadata?.author && audio.metadata?.author !== "NaN")
        ? audio.metadata?.author
        : (audio.metadata?.interpret && audio.metadata?.interpret !== "NaN")
        ? audio.metadata?.interpret
        : "Auteur inconnu"
    );
  };

  const formatDuration = (ms) => {
    if (!ms) return "—";
    const totalSec = Math.floor(ms / 1000);
    const min = Math.floor(totalSec / 60);
    const sec = totalSec % 60;
    return `${min}:${sec.toString().padStart(2, "0")}`;
  };

  const formatDate = (dateString) => {
    if (!dateString) return "—";
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    }).format(date);
  };

  const paginated = filteredAudios.slice(
    (page - 1) * rowsPerPage,
    (page - 1) * rowsPerPage + rowsPerPage
  );

  const pageCount = Math.ceil(filteredAudios.length / rowsPerPage);

  const handlePageChange = (event, value) => {
    setPage(value);
  };

  const handleCategoryToggle = (category) => {
    const currentIndex = selectedCategories.indexOf(category);
    const newSelected = [...selectedCategories];

    if (currentIndex === -1) {
      newSelected.push(category);
    } else {
      newSelected.splice(currentIndex, 1);
    }

    setSelectedCategories(newSelected);
  };

  const handleSelectAllCategories = () => {
    if (selectedCategories.length === availableCategories.length) {
      setSelectedCategories([]);
    } else {
      setSelectedCategories([...availableCategories]);
    }
  };

  const clearAllFilters = () => {
    setSearchQuery("");
    setSelectedCategories([]);
    setStatusFilter("all");
  };

  return (
    <Box sx={{ backgroundColor: "#f8fafc", minHeight: "100vh", p: 3 }}>
      {/* En-tête avec recherche et filtres */}
      <Paper
        elevation={0}
        sx={{ 
          p: 2, 
          borderRadius: "12px", 
          mb: 3, 
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          boxShadow: "0 1px 3px rgba(0,0,0,0.05)"
        }}
      >
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={6}>
            <TextField
              fullWidth
              variant="outlined"
              placeholder="Rechercher par titre, auteur, transcription..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search sx={{ color: "#64748b" }} />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end" sx={{ display: 'flex', gap: 0.5 }}>
                    {searchQuery && (
                      <IconButton 
                        onClick={() => setSearchQuery("")}
                        size="small"
                        sx={{ color: "#64748b" }}
                      >
                        <Clear />
                      </IconButton>
                    )}
                    <Tooltip title="Filtrer par catégorie">
                      <IconButton
                        onClick={() => setCategoryDialogOpen(true)}
                        size="small"
                        sx={{ 
                          color: selectedCategories.length > 0 ? "#4f46e5" : "#64748b",
                          backgroundColor: selectedCategories.length > 0 ? alpha('#4f46e5', 0.1) : 'transparent'
                        }}
                      >
                        <Category />
                        {selectedCategories.length > 0 && (
                          <Chip 
                            label={selectedCategories.length} 
                            size="small" 
                            sx={{ 
                              position: 'absolute', 
                              top: 4, 
                              right: 4, 
                              height: 16, 
                              minWidth: 16,
                              fontSize: '0.6rem',
                              backgroundColor: '#4f46e5',
                              color: 'white'
                            }} 
                          />
                        )}
                      </IconButton>
                    </Tooltip>
                  </InputAdornment>
                ),
                sx: {
                  borderRadius: "8px",
                  backgroundColor: "#f8fafc",
                }
              }}
            />
          </Grid>
          
          <Grid item xs={12} md={6}>
            <Box sx={{ display: 'flex', gap: 1, justifyContent: { md: 'flex-end' } }}>
              <Tooltip title="Filtrer par statut">
                <Button
                  variant="outlined"
                  startIcon={<FilterList />}
                  onClick={(e) => setFilterAnchor(e.currentTarget)}
                  sx={{
                    borderColor: '#e2e8f0',
                    color: '#64748b',
                    minWidth: 'auto'
                  }}
                >
                  Statut
                </Button>
              </Tooltip>

              <FormControl size="small" sx={{ minWidth: 120 }}>
                <Select
                  value={rowsPerPage}
                  onChange={(e) => {
                    setRowsPerPage(e.target.value);
                    setPage(1);
                  }}
                  sx={{
                    borderRadius: '8px',
                    backgroundColor: '#f8fafc',
                    '& .MuiOutlinedInput-notchedOutline': {
                      borderColor: '#e2e8f0'
                    }
                  }}
                >
                  <MenuItem value={5}>5 par page</MenuItem>
                  <MenuItem value={10}>10 par page</MenuItem>
                  <MenuItem value={25}>25 par page</MenuItem>
                  <MenuItem value={50}>50 par page</MenuItem>
                </Select>
              </FormControl>

              <Tooltip title="Actualiser">
                <IconButton
                  onClick={handleRefresh}
                  sx={{
                    backgroundColor: '#f1f5f9',
                    '&:hover': { backgroundColor: '#e2e8f0' }
                  }}
                >
                  <Refresh sx={{ 
                    color: '#64748b',
                    transition: 'transform 0.3s',
                    transform: refreshing ? 'rotate(360deg)' : 'none'
                  }} />
                </IconButton>
              </Tooltip>
            </Box>
          </Grid>
        </Grid>

        {/* Affichage des filtres actifs */}
        {(searchQuery || selectedCategories.length > 0 || statusFilter !== "all") && (
          <Box sx={{ mt: 2, display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
            <Typography variant="body2" color="text.secondary">
              Filtres actifs:
            </Typography>
            
            {searchQuery && (
              <Chip
                label={`Recherche: "${searchQuery}"`}
                size="small"
                onDelete={() => setSearchQuery("")}
                sx={{ backgroundColor: alpha('#4f46e5', 0.1), color: '#4f46e5' }}
              />
            )}
            
            {selectedCategories.map(category => (
              <Chip
                key={category}
                label={`Catégorie: ${category}`}
                size="small"
                onDelete={() => handleCategoryToggle(category)}
                sx={{ backgroundColor: alpha('#4f46e5', 0.1), color: '#4f46e5' }}
              />
            ))}
            
            {statusFilter !== "all" && (
              <Chip
                label={statusFilter === "withMetadata" ? "Avec métadonnées" : "Sans métadonnées"}
                size="small"
                onDelete={() => setStatusFilter("all")}
                sx={{ backgroundColor: alpha('#4f46e5', 0.1), color: '#4f46e5' }}
              />
            )}
            
            <Button 
              size="small" 
              onClick={clearAllFilters}
              sx={{ ml: 1 }}
            >
              Tout effacer
            </Button>
          </Box>
        )}
      </Paper>

      {/* Dialogue de sélection des catégories */}
      <Dialog 
        open={categoryDialogOpen} 
        onClose={() => setCategoryDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ pb: 1 }}>
          <Box display="flex" justifyContent="space-between" alignItems="center">
            <Typography variant="h6">Filtrer par catégorie</Typography>
            <Button 
              onClick={handleSelectAllCategories}
              size="small"
            >
              {selectedCategories.length === availableCategories.length ? 'Tout désélectionner' : 'Tout sélectionner'}
            </Button>
          </Box>
        </DialogTitle>
        <Divider />
        <DialogContent sx={{ p: 0 }}>
          <List sx={{ width: '100%' }}>
            {availableCategories.map(category => (
              <ListItem 
                key={category} 
                dense
                button
                onClick={() => handleCategoryToggle(category)}
              >
                <Checkbox
                  edge="start"
                  checked={selectedCategories.indexOf(category) !== -1}
                  tabIndex={-1}
                  disableRipple
                />
                <ListItemText primary={category} />
              </ListItem>
            ))}
          </List>
        </DialogContent>
        <Box sx={{ p: 2, display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
          <Button onClick={() => setCategoryDialogOpen(false)}>
            Annuler
          </Button>
          <Button 
            variant="contained" 
            onClick={() => setCategoryDialogOpen(false)}
          >
            Appliquer
          </Button>
        </Box>
      </Dialog>

      {/* Menu de filtres de statut */}
      <Menu
        anchorEl={filterAnchor}
        open={Boolean(filterAnchor)}
        onClose={() => setFilterAnchor(null)}
      >
        <MenuItem 
          selected={statusFilter === "all"}
          onClick={() => {
            setStatusFilter("all");
            setFilterAnchor(null);
          }}
        >
          Tous les audios
        </MenuItem>
        <MenuItem 
          selected={statusFilter === "withMetadata"}
          onClick={() => {
            setStatusFilter("withMetadata");
            setFilterAnchor(null);
          }}
        >
          Avec métadonnées
        </MenuItem>
        <MenuItem 
          selected={statusFilter === "withoutMetadata"}
          onClick={() => {
            setStatusFilter("withoutMetadata");
            setFilterAnchor(null);
          }}
        >
          Sans métadonnées
        </MenuItem>
      </Menu>

      {loading ? (
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="40vh">
          <CircularProgress sx={{ color: "#4f46e5" }} />
        </Box>
      ) : filteredAudios.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: 'center', borderRadius: '12px' }}>
          <Typography variant="h6" color="text.secondary" gutterBottom>
            {searchQuery || selectedCategories.length > 0 || statusFilter !== "all" 
              ? "Aucun résultat trouvé" 
              : "Aucun audio disponible"}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {searchQuery || selectedCategories.length > 0 || statusFilter !== "all" 
              ? "Essayez avec d'autres termes de recherche ou filtrez différemment" 
              : "Commencez par ajouter vos premiers enregistrements"}
          </Typography>
        </Paper>
      ) : (
        <Paper
          sx={{
            borderRadius: "12px",
            background: "#ffffff",
            boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
            overflow: "hidden",
            border: "1px solid #e2e8f0"
          }}
        >
          <TableContainer>
            <Table>
              <TableHead sx={{ 
                backgroundColor: "#083653",
                background: "linear-gradient(45deg, #083653, #083653)"
              }}>
                <TableRow>
                  <TableCell sx={{ 
                    fontWeight: "600", 
                    color: "#ffffff", 
                    py: 2,
                    fontSize: "0.95rem"
                  }}>
                    <TableSortLabel
                      active={sortField === "title"}
                      direction={sortField === "title" ? sortOrder : 'asc'}
                      onClick={() => handleSort("title")}
                      IconComponent={Sort}
                      sx={{ color: '#ffffff !important' }}
                    >
                      Titre
                    </TableSortLabel>
                  </TableCell>
                  <TableCell sx={{ 
                    fontWeight: "600", 
                    color: "#ffffff", 
                    py: 2,
                    fontSize: "0.95rem"
                  }}>
                    <TableSortLabel
                      active={sortField === "author"}
                      direction={sortField === "author" ? sortOrder : 'asc'}
                      onClick={() => handleSort("author")}
                      IconComponent={Sort}
                      sx={{ color: '#ffffff !important' }}
                    >
                      Auteur
                    </TableSortLabel>
                  </TableCell>
                  <TableCell sx={{ 
                    fontWeight: "600", 
                    color: "#ffffff", 
                    py: 2,
                    fontSize: "0.95rem"
                  }}>
                    <TableSortLabel
                      active={sortField === "category"}
                      direction={sortField === "category" ? sortOrder : 'asc'}
                      onClick={() => handleSort("category")}
                      IconComponent={Sort}
                      sx={{ color: '#ffffff !important' }}
                    >
                      Catégorie
                    </TableSortLabel>
                  </TableCell>
                  <TableCell sx={{ 
                    fontWeight: "600", 
                    color: "#ffffff", 
                    py: 2,
                    fontSize: "0.95rem"
                  }}>
                    <TableSortLabel
                      active={sortField === "date"}
                      direction={sortField === "date" ? sortOrder : 'asc'}
                      onClick={() => handleSort("date")}
                      IconComponent={Sort}
                      sx={{ color: '#ffffff !important' }}
                    >
                      Date
                    </TableSortLabel>
                  </TableCell>
                  <TableCell sx={{ 
                    fontWeight: "600", 
                    color: "#ffffff", 
                    py: 2,
                    fontSize: "0.95rem"
                  }}>
                    <TableSortLabel
                      active={sortField === "duration"}
                      direction={sortField === "duration" ? sortOrder : 'asc'}
                      onClick={() => handleSort("duration")}
                      IconComponent={Sort}
                      sx={{ color: '#ffffff !important' }}
                    >
                      Durée
                    </TableSortLabel>
                  </TableCell>
                  <TableCell sx={{ 
                    fontWeight: "600", 
                    color: "#ffffff", 
                    py: 2, 
                    textAlign: 'center',
                    fontSize: "0.95rem"
                  }}>
                    Actions
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {paginated.map((audio) => {
                  const title = audio.metadata?.title || audio.filename || "Sans titre";
                  const author = getAuthor(audio);
                  const category = simplifyCategoryName(audio.metadata?.class_name);
                  const date = formatDate(audio.metadata?.record_date || audio.created_at);
                  const duration = formatDuration(audio.metadata?.["durée(ms)"]);
                  const hasMetadata = !!audio.metadata?.title;

                  return (
                    <TableRow
                      key={audio.id}
                      sx={{
                        '&:hover': { 
                          backgroundColor: "#f8fafc",
                        },
                        cursor: "pointer",
                        transition: "background-color 0.2s ease",
                        '&:not(:last-child)': {
                          borderBottom: "1px solid #f1f5f9"
                        }
                      }}
                    >
                      <TableCell 
                        onClick={() => (window.location.href = `/audio/${audio.id}`)}
                        sx={{ py: 2 }}
                      >
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                          <Avatar sx={{ 
                            bgcolor: hasMetadata ? alpha('#2563eb', 0.1) : alpha('#6b7280', 0.1),
                            color: hasMetadata ? '#2563eb' : '#6b7280',
                            width: 40, 
                            height: 40,
                            fontSize: '1rem'
                          }}>
                            <Audiotrack sx={{ fontSize: '1.2rem' }} />
                          </Avatar>
                          <Box sx={{ minWidth: 0 }}>
                            <Typography 
                              variant="body1" 
                              fontWeight="500" 
                              color="#111827"
                              sx={{
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                display: '-webkit-box',
                                WebkitLineClamp: 2,
                                WebkitBoxOrient: 'vertical',
                                lineHeight: '1.4'
                              }}
                            >
                              {title}
                            </Typography>
                            <Typography 
                              variant="caption" 
                              color="#6b7280"
                              sx={{
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                display: 'block'
                              }}
                            >
                              {audio.filename}
                            </Typography>
                          </Box>
                        </Box>
                      </TableCell>
                      
                      <TableCell 
                        onClick={() => (window.location.href = `/audio/${audio.id}`)}
                        sx={{ py: 2, color: "#374151" }}
                      >
                        <Typography variant="body2">
                          {author}
                        </Typography>
                      </TableCell>
                      
                      <TableCell 
                        onClick={() => (window.location.href = `/audio/${audio.id}`)}
                        sx={{ py: 2, color: "#374151" }}
                      >
                        <Chip 
                          label={category} 
                          size="small" 
                          sx={{ 
                            backgroundColor: alpha('#4f46e5', 0.1), 
                            color: '#4f46e5',
                            maxWidth: 150
                          }}
                        />
                      </TableCell>
                      
                      <TableCell 
                        onClick={() => (window.location.href = `/audio/${audio.id}`)}
                        sx={{ py: 2, color: "#374151" }}
                      >
                        <Typography variant="body2">
                          {date}
                        </Typography>
                      </TableCell>
                      
                      <TableCell 
                        onClick={() => (window.location.href = `/audio/${audio.id}`)}
                        sx={{ py: 2, color: "#374151", fontVariantNumeric: "tabular-nums" }}
                      >
                        <Typography variant="body2">
                          {duration}
                        </Typography>
                      </TableCell>
                      
                      <TableCell sx={{ py: 2, textAlign: 'center' }}>
                        <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center' }}>
                          
                          <Tooltip title="Télécharger">
                            <IconButton
                              size="small"
                              onClick={(e) => {
                                e.stopPropagation();
                                window.open(`http://localhost:8080/api/audios/${audio.id}/file`, '_blank');
                              }}
                              sx={{
                                color: '#6b7280',
                                '&:hover': { 
                                  color: '#2563eb', 
                                  backgroundColor: alpha('#2563eb', 0.1) 
                                }
                              }}
                            >
                              <Download sx={{ fontSize: '1.1rem' }} />
                            </IconButton>
                          </Tooltip>
                        </Box>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>

          {/* Pagination améliorée */}
          <Box sx={{ 
            p: 2, 
            borderTop: "1px solid #e2e8f0",
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 2
          }}>
            <Typography variant="body2" color="text.secondary">
              {filteredAudios.length} résultat{filteredAudios.length !== 1 ? 's' : ''} trouvé{filteredAudios.length !== 1 ? 's' : ''}
            </Typography>
            
            <Pagination
              count={pageCount}
              page={page}
              onChange={handlePageChange}
              color="primary"
              shape="rounded"
              showFirstButton
              showLastButton
              sx={{
                '& .MuiPaginationItem-root': {
                  borderRadius: '6px',
                  borderColor: '#e2e8f0',
                  '&.Mui-selected': {
                    backgroundColor: '#2563eb',
                    color: 'white',
                    '&:hover': {
                      backgroundColor: '#1d4ed8'
                    }
                  }
                }
              }}
            />
          </Box>
        </Paper>
      )}
    </Box>
  );
}
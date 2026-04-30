// src/components/AudioDetails.js
import React, { useEffect, useRef, useState, useCallback } from "react";
import WaveSurfer from "wavesurfer.js";
import { useParams } from "react-router-dom";
import {
  Box,
  Typography,
  Button,
  CircularProgress,
  TextField,
  Grid,
  LinearProgress,
  Slider,
  Alert,
  Chip,
  IconButton,
  Tooltip,
  Fab,
  Card,
  CardContent,
  alpha,
  Dialog,
  DialogContent,
  DialogActions,
  DialogTitle,
  Paper,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Divider,
  Switch,
  FormControlLabel
} from "@mui/material";
import {
  PlayArrow,
  Pause,
  Download,
  Save,
  VolumeUp,
  VolumeOff,
  Replay,
  Speed,
  Audiotrack,
  CalendarToday,
  InsertDriveFile,
  Schedule,
  Person,
  Title,
  Category,
  Mic,
  Event,
  Edit,
  Close,
  ZoomIn,
  ContentCopy,
  CheckCircle,
  MusicNote,
  MoreVert,
  Share,
  Favorite,
  Equalizer,
  GraphicEq,
  LibraryMusic,
  History,
  Info
} from "@mui/icons-material";

// Palette de couleurs Bleu Marine et Blanc pour la SNRT
const COLORS = {
  primary: {
    main: "#0D4B6E", // Bleu marine SNRT
    light: "#1A6A95",
    dark: "#083653",
  },
  secondary: {
    main: "#FFFFFF", // Blanc
    light: "#F5F5F5",
    dark: "#E0E0E0",
  },
  background: {
    main: "#F8F9FA", // Gris très clair
    paper: "#FFFFFF",
    light: "#E9ECEF",
    dark: "#DEE2E6",
  },
  text: {
    primary: "#212529", // Noir charbon
    secondary: "#495057",
    light: "#6C757D",
  },
  status: {
    success: "#2E8B57",
    error: "#DC3545",
    warning: "#FFC107",
  }
};

const AudioDetails = () => {
  const { id } = useParams();
  const waveformRef = useRef(null);
  const wavesurfer = useRef(null);

  const [audioData, setAudioData] = useState(null);
  const [editedMetadata, setEditedMetadata] = useState({});
  const [isPlaying, setIsPlaying] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [downloading, setDownloading] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [muted, setMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1.0);
  const [saveStatus, setSaveStatus] = useState({ type: null, message: "" });
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [transcriptModalOpen, setTranscriptModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [optionsAnchor, setOptionsAnchor] = useState(null);
  const [isFavorite, setIsFavorite] = useState(false);
  const [showWaveform, setShowWaveform] = useState(true);
  const [equalizerEnabled, setEqualizerEnabled] = useState(false);
  const [visualizerEnabled, setVisualizerEnabled] = useState(false);

  const fieldConfig = {
    title: { label: "Titre", icon: <Title sx={{ fontSize: 18, color: "#9370DB" }} /> },
    author: { label: "Auteur", icon: <Person sx={{ fontSize: 18, color: "#9370DB" }} /> },
    "durée(ms)": { label: "Durée", icon: <Schedule sx={{ fontSize: 18, color: "#9370DB" }} /> },
    record_date: { label: "Date d'enregistrement", icon: <Event sx={{ fontSize: 18, color: "#9370DB" }} /> },
    interpret: { label: "Interprète", icon: <Mic sx={{ fontSize: 18, color: "#9370DB" }} /> },
    class_name: { label: "Catégorie", icon: <Category sx={{ fontSize: 18, color: "#9370DB" }} /> }
  };

  const playbackRates = [0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0];

  const formatDuration = useCallback((ms) => {
    if (!ms) return "—";
    const val = parseInt(ms, 10);
    if (isNaN(val) || val < 0) return "—";
    const totalSec = Math.floor(val / 1000);
    const min = Math.floor(totalSec / 60);
    const sec = totalSec % 60;
    return `${min}:${sec.toString().padStart(2, "0")}`;
  }, []);

  const formatTime = useCallback((seconds) => {
    if (isNaN(seconds)) return "0:00";
    const min = Math.floor(seconds / 60);
    const sec = Math.floor(seconds % 60);
    return `${min}:${sec.toString().padStart(2, "0")}`;
  }, []);

  const copyToClipboard = () => {
    if (audioData?.text) {
      navigator.clipboard.writeText(audioData.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleOptionsOpen = (event) => {
    setOptionsAnchor(event.currentTarget);
  };

  const handleOptionsClose = () => {
    setOptionsAnchor(null);
  };

  const toggleFavorite = () => {
    setIsFavorite(!isFavorite);
    handleOptionsClose();
  };

  const toggleWaveform = () => {
    setShowWaveform(!showWaveform);
  };

  const toggleEqualizer = () => {
    setEqualizerEnabled(!equalizerEnabled);
  };

  const toggleVisualizer = () => {
    setVisualizerEnabled(!visualizerEnabled);
  };

  // Effacer les messages de statut après 3 secondes
  useEffect(() => {
    if (saveStatus.type) {
      const timer = setTimeout(() => {
        setSaveStatus({ type: null, message: "" });
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [saveStatus]);

  useEffect(() => {
    if (!id) return;

    const fetchAudioData = async () => {
      try {
        const response = await fetch(`http://localhost:8080/api/audios/${id}`);
        if (!response.ok) throw new Error("Erreur lors du chargement");
        
        const data = await response.json();
        setAudioData(data);
        setEditedMetadata({
          title: data.metadata?.title || "",
          author: data.metadata?.author || "",
          "durée(ms)": (data.metadata && data.metadata["durée(ms)"]) ?? data.duration_ms ?? "",
          record_date: data.metadata?.record_date || "",
          interpret: data.metadata?.interpret || "",
          class_name: data.metadata?.class_name || ""
        });
        
        if (waveformRef.current) {
          if (wavesurfer.current) wavesurfer.current.destroy();
          
          wavesurfer.current = WaveSurfer.create({
            container: waveformRef.current,
            waveColor: COLORS.background.dark,
            progressColor: COLORS.primary.main,
            cursorColor: COLORS.primary.dark,
            cursorWidth: 2,
            height: 120,
            responsive: true,
            barWidth: 3,
            barGap: 2,
            barRadius: 3,
            normalize: true,
            barHeight: 0.8,
            partialRender: true
          });
          
          wavesurfer.current.load(`http://localhost:8080/api/audios/${id}/file`);
          wavesurfer.current.on("play", () => setIsPlaying(true));
          wavesurfer.current.on("pause", () => setIsPlaying(false));
          wavesurfer.current.on("finish", () => setIsPlaying(false));
          wavesurfer.current.on("audioprocess", (time) => setCurrentTime(time));
          wavesurfer.current.on("ready", () => {
            setDuration(wavesurfer.current.getDuration());
          });
          wavesurfer.current.setVolume(muted ? 0 : volume);
          wavesurfer.current.setPlaybackRate(playbackRate);
        }
      } catch (err) {
        console.error("Erreur lors du chargement :", err);
        setSaveStatus({ type: "error", message: "Erreur lors du chargement de l'audio" });
      } finally {
        setLoading(false);
      }
    };

    fetchAudioData();

    return () => {
      if (wavesurfer.current) {
        wavesurfer.current.destroy();
        wavesurfer.current = null;
      }
    };
  }, [id]);

  const togglePlayPause = () => {
    if (wavesurfer.current) wavesurfer.current.playPause();
  };

  const toggleMute = () => {
    if (wavesurfer.current) {
      const newMutedState = !muted;
      setMuted(newMutedState);
      wavesurfer.current.setVolume(newMutedState ? 0 : volume);
    }
  };

  const handleChange = (field, value) => {
    setEditedMetadata((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    if (!audioData) return;
    setSaving(true);
    try {
      const res = await fetch(`http://localhost:8080/api/audios/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...audioData,
          metadata: { ...(audioData.metadata || {}), ...editedMetadata }
        })
      });
      
      if (!res.ok) throw new Error("Erreur API");
      
      const updated = await res.json();
      setAudioData(updated);
      setEditedMetadata(updated.metadata || {});
      setSaveStatus({ type: "success", message: "Métadonnées enregistrées avec succès !" });
    } catch (err) {
      console.error("Erreur lors de la sauvegarde :", err);
      setSaveStatus({ type: "error", message: "Échec de la sauvegarde des métadonnées" });
    } finally {
      setSaving(false);
    }
  };

  const handleDownload = async () => {
    if (!audioData) return;
    setDownloading(true);
    setDownloadProgress(0);

    try {
      const url = `http://localhost:8080/api/audios/${id}/file`;
      const response = await fetch(url);
      const contentLength = response.headers.get("Content-Length");
      const isDeterminate = contentLength !== null;

      if (isDeterminate) {
        const reader = response.body.getReader();
        const total = +contentLength;
        let received = 0;
        const chunks = [];

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          chunks.push(value);
          received += value.length;
          setDownloadProgress(Math.floor((received / total) * 100));
        }

        const blob = new Blob(chunks);
        const downloadUrl = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = downloadUrl;
        a.download = audioData.filename || "audio.wav";
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(downloadUrl);
      } else {
        const blob = await response.blob();
        const downloadUrl = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = downloadUrl;
        a.download = audioData.filename || "audio.wav";
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(downloadUrl);
      }
    } catch (err) {
      console.error("Erreur téléchargement :", err);
      setSaveStatus({ type: "error", message: "Échec du téléchargement du fichier" });
    } finally {
      setDownloading(false);
      setDownloadProgress(0);
    }
  };

  const handleVolumeChange = (_, newValue) => {
    setVolume(newValue);
    if (wavesurfer.current) wavesurfer.current.setVolume(muted ? 0 : newValue);
    if (newValue > 0 && muted) setMuted(false);
  };

  const handlePlaybackRateChange = (rate) => {
    setPlaybackRate(rate);
    if (wavesurfer.current) wavesurfer.current.setPlaybackRate(rate);
  };

  const handleReplay = () => {
    if (wavesurfer.current) {
      wavesurfer.current.stop();
      wavesurfer.current.play();
    }
  };

  const handleSeek = (time) => {
    if (wavesurfer.current) {
      wavesurfer.current.setTime(time);
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="50vh" sx={{ bgcolor: COLORS.background.main }}>
        <CircularProgress sx={{ color: COLORS.primary.main }} />
      </Box>
    );
  }

  if (!audioData) {
    return (
      <Box sx={{ p: 3, display: "flex", justifyContent: "center", bgcolor: COLORS.background.main, minHeight: '100vh' }}>
        <Alert severity="error" sx={{ maxWidth: "500px", bgcolor: COLORS.background.paper, color: COLORS.text.primary }}>
          Audio introuvable.
        </Alert>
      </Box>
    );
  }

  const prettyDuration = formatDuration(
    editedMetadata?.["durée(ms)"] ?? audioData?.metadata?.["durée(ms)"] ?? audioData?.duration_ms
  );

  return (
    <Box sx={{ 
      backgroundColor: COLORS.background.main, 
      minHeight: "100vh", 
      p: { xs: 2, md: 4 },
      color: COLORS.text.primary
    }}>
      <Box sx={{ maxWidth: "1400px", mx: "auto" }}>
        {saveStatus.type && (
          <Alert 
            severity={saveStatus.type} 
            sx={{ 
              mb: 3, 
              bgcolor: COLORS.background.paper,
              color: COLORS.text.primary
            }}
            onClose={() => setSaveStatus({ type: null, message: "" })}
          >
            {saveStatus.message}
          </Alert>
        )}

        {/* En-tête avec options */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 600, color: "#040404ff", fontSize: "1.8rem" }}>
              {editedMetadata?.title || audioData.filename || "Sans titre"}
            </Typography>
            <Typography variant="body1" sx={{ color: COLORS.text.secondary, mt: 1 }}>
              Archive Audio - SNRT
            </Typography>
          </Box>
          
          <Box>
            <Tooltip title="Options">
              <IconButton 
                onClick={handleOptionsOpen}
                sx={{ 
                  color: COLORS.primary.main,
                  backgroundColor: alpha(COLORS.primary.main, 0.1),
                  '&:hover': {
                    backgroundColor: alpha(COLORS.primary.main, 0.2)
                  }
                }}
              >
                <MoreVert />
              </IconButton>
            </Tooltip>
            
            <Menu
              anchorEl={optionsAnchor}
              open={Boolean(optionsAnchor)}
              onClose={handleOptionsClose}
              PaperProps={{
                sx: {
                  mt: 1,
                  boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
                  borderRadius: '8px'
                }
              }}
            >
              <MenuItem onClick={toggleFavorite}>
                <ListItemIcon>
                  <Favorite color={isFavorite ? "error" : "inherit"} />
                </ListItemIcon>
                <ListItemText>
                  {isFavorite ? "Retirer des favoris" : "Ajouter aux favoris"}
                </ListItemText>
              </MenuItem>
              
              <MenuItem onClick={handleOptionsClose}>
                <ListItemIcon>
                  <Share />
                </ListItemIcon>
                <ListItemText>Partager</ListItemText>
              </MenuItem>
              
              <MenuItem onClick={handleOptionsClose}>
                <ListItemIcon>
                  <History />
                </ListItemIcon>
                <ListItemText>Voir l'historique</ListItemText>
              </MenuItem>
              
              <Divider />
              
              <MenuItem onClick={handleOptionsClose}>
                <ListItemIcon>
                  <Info />
                </ListItemIcon>
                <ListItemText>Informations détaillées</ListItemText>
              </MenuItem>
            </Menu>
          </Box>
        </Box>

        <Grid container spacing={4}>
          {/* Colonne principale */}
          <Grid item xs={12} lg={8}>
            {/* Options d'affichage */}
            <Card sx={{ 
              mb: 3, 
              borderRadius: "12px", 
              bgcolor: COLORS.background.paper,
              boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
            }}>
              <CardContent sx={{ p: 2 }}>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
                  <FormControlLabel
                    control={
                      <Switch 
                        checked={showWaveform} 
                        onChange={toggleWaveform}
                        color="primary"
                      />
                    }
                    label="Afficher le waveform"
                  />
                  
                  
                  
                  <FormControlLabel
                    control={
                      <Switch 
                        checked={visualizerEnabled} 
                        onChange={toggleVisualizer}
                        color="primary"
                      />
                    }
                    label="Visualiseur"
                  />
                </Box>
              </CardContent>
            </Card>

            {/* Waveform et contrôles */}
            {showWaveform && (
              <Card sx={{ 
                mb: 4, 
                borderRadius: "12px", 
                bgcolor: COLORS.background.paper,
                boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
              }}>
                <CardContent sx={{ p: 3 }}>
                  {/* Waveform */}
                  <Box 
                    ref={waveformRef} 
                    sx={{ 
                      mb: 3, 
                      borderRadius: "8px", 
                      overflow: "hidden",
                      backgroundColor: COLORS.background.light,
                      cursor: 'pointer',
                      height: '140px'
                    }}
                    onClick={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const clickPosition = (e.clientX - rect.left) / rect.width;
                      handleSeek(clickPosition * duration);
                    }}
                  />
                  
                  {/* Timeline et temps */}
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                    <Typography variant="body2" sx={{ color: COLORS.text.secondary, fontWeight: '500' }}>
                      {formatTime(currentTime)}
                    </Typography>
                    <Typography variant="body2" sx={{ color: COLORS.text.secondary, fontWeight: '500' }}>
                      {formatTime(duration)}
                    </Typography>
                  </Box>
                  
                  {/* Contrôles principaux */}
                  <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 2 }}>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                      {/* Bouton Play/Pause */}
                      <Tooltip title={isPlaying ? "Pause" : "Lecture"}>
                        <Fab
                          onClick={togglePlayPause}
                          sx={{ 
                            backgroundColor: COLORS.primary.main,
                            color: COLORS.secondary.main,
                            "&:hover": { 
                              backgroundColor: COLORS.primary.dark,
                            },
                            width: 56,
                            height: 56
                          }}
                        >
                          {isPlaying ? <Pause /> : <PlayArrow />}
                        </Fab>
                      </Tooltip>

                      <Tooltip title="Rejouer">
                        <IconButton onClick={handleReplay} sx={{ color: COLORS.text.secondary }}>
                          <Replay />
                        </IconButton>
                      </Tooltip>

                      <Box sx={{ display: "flex", alignItems: "center", gap: 1, minWidth: 150 }}>
                        <Tooltip title={muted ? "Activer le son" : "Désactiver le son"}>
                          <IconButton onClick={toggleMute} sx={{ color: muted ? COLORS.status.error : COLORS.text.secondary }}>
                            {muted || volume === 0 ? <VolumeOff /> : <VolumeUp />}
                          </IconButton>
                        </Tooltip>
                        <Slider
                          value={muted ? 0 : volume}
                          min={0}
                          max={1}
                          step={0.05}
                          onChange={handleVolumeChange}
                          sx={{ color: COLORS.primary.main, width: 100 }}
                          size="small"
                        />
                      </Box>
                    </Box>

                    <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                      <Tooltip title="Vitesse de lecture">
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Speed sx={{ color: COLORS.text.secondary, fontSize: 20 }} />
                          <Box sx={{ minWidth: 80 }}>
                            <select 
                              value={playbackRate} 
                              onChange={(e) => handlePlaybackRateChange(parseFloat(e.target.value))}
                              style={{ 
                                border: `1px solid ${COLORS.background.dark}`,
                                borderRadius: '6px',
                                padding: '8px 12px',
                                color: COLORS.text.primary,
                                backgroundColor: COLORS.background.paper,
                                cursor: 'pointer',
                                fontSize: '14px'
                              }}
                            >
                              {playbackRates.map(rate => (
                                <option key={rate} value={rate}>{rate}x</option>
                              ))}
                            </select>
                          </Box>
                        </Box>
                      </Tooltip>

                      <Button 
                        variant="contained"
                        onClick={handleDownload} 
                        disabled={downloading}
                        startIcon={<Download />}
                        sx={{ 
                          backgroundColor: COLORS.primary.main,
                          color: COLORS.secondary.main,
                          "&:hover": {
                            backgroundColor: COLORS.primary.dark,
                          }
                        }}
                      >
                        {downloading && downloadProgress > 0 
                          ? `${downloadProgress}%` 
                          : "Télécharger"}
                      </Button>
                    </Box>
                  </Box>

                  {downloading && (
                    <LinearProgress
                      variant={downloadProgress > 0 ? "determinate" : "indeterminate"}
                      value={downloadProgress}
                      sx={{ 
                        mt: 3, 
                        borderRadius: 4, 
                        height: 6,
                        backgroundColor: COLORS.background.light,
                        '& .MuiLinearProgress-bar': {
                          backgroundColor: COLORS.primary.main
                        }
                      }}
                    />
                  )}
                </CardContent>
              </Card>
            )}

            {/* Égaliseur (optionnel) */}
            {equalizerEnabled && (
              <Card sx={{ 
                mb: 4, 
                borderRadius: "12px", 
                bgcolor: COLORS.background.paper,
                boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
              }}>
                <CardContent sx={{ p: 3 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    <Equalizer sx={{ color: COLORS.primary.main, mr: 1.5 }} />
                    <Typography variant="h6" sx={{ color: COLORS.text.primary, fontWeight: "600" }}>
                      Égaliseur
                    </Typography>
                  </Box>
                  
                  <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: 2, height: 120 }}>
                    {[60, 230, 910, 3600, 14000].map((freq, index) => (
                      <Box key={index} sx={{ textAlign: 'center', flex: 1 }}>
                        <Slider
                          orientation="vertical"
                          defaultValue={50}
                          sx={{ 
                            color: COLORS.primary.main,
                            height: 80,
                            '& .MuiSlider-thumb': {
                              width: 16,
                              height: 16,
                            }
                          }}
                        />
                        <Typography variant="caption" sx={{ color: COLORS.text.secondary }}>
                          {freq < 1000 ? `${freq}Hz` : `${freq/1000}kHz`}
                        </Typography>
                      </Box>
                    ))}
                  </Box>
                </CardContent>
              </Card>
            )}

            {/* Visualiseur (optionnel) */}
            {visualizerEnabled && (
              <Card sx={{ 
                mb: 4, 
                borderRadius: "12px", 
                bgcolor: COLORS.background.paper,
                boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
              }}>
                <CardContent sx={{ p: 3 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    <GraphicEq sx={{ color: COLORS.primary.main, mr: 1.5 }} />
                    <Typography variant="h6" sx={{ color: COLORS.text.primary, fontWeight: "600" }}>
                      Visualiseur audio
                    </Typography>
                  </Box>
                  
                  <Box sx={{ 
                    height: '100px', 
                    borderRadius: '8px', 
                    backgroundColor: COLORS.background.light,
                    display: 'flex',
                    alignItems: 'flex-end',
                    justifyContent: 'space-around',
                    padding: '10px'
                  }}>
                    {Array.from({ length: 20 }, (_, i) => (
                      <Box
                        key={i}
                        sx={{
                          width: '4px',
                          height: `${Math.random() * 70 + 30}%`,
                          backgroundColor: COLORS.primary.main,
                          borderRadius: '2px',
                          animation: 'pulse 1s infinite',
                          animationDelay: `${i * 0.05}s`,
                          '@keyframes pulse': {
                            '0%': { height: `${Math.random() * 70 + 30}%` },
                            '50%': { height: `${Math.random() * 40 + 10}%` },
                            '100%': { height: `${Math.random() * 70 + 30}%` }
                          }
                        }}
                      />
                    ))}
                  </Box>
                </CardContent>
              </Card>
            )}

            {/* Informations du fichier */}
            <Card sx={{ 
              mb: 4, 
              borderRadius: "12px", 
              bgcolor: COLORS.background.paper,
              boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
            }}>
              <CardContent sx={{ p: 3 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
                  <LibraryMusic sx={{ color: "#0000FF", mr: 1.5 }} />
                  <Typography variant="h6" sx={{ color: "#0000FF", fontWeight: "600" }}>
                    Informations du fichier
                  </Typography>
                </Box>
                
                <Grid container spacing={2}>
                  <Grid item xs={6} md={3}>
                    <Box sx={{ textAlign: 'center', p: 2, bgcolor: alpha(COLORS.primary.main, 0.1), borderRadius: '8px' }}>
                      <InsertDriveFile sx={{ color: COLORS.primary.main, fontSize: 32, mb: 1 }} />
                      <Typography variant="body2" sx={{ color: COLORS.text.secondary, mb: 0.5, fontWeight: '500' }}>
                        Nom du fichier
                      </Typography>
                      <Typography variant="body2" sx={{ color: COLORS.text.primary, fontWeight: '500' }} noWrap>
                        {audioData.filename}
                      </Typography>
                    </Box>
                  </Grid>
                  
                  <Grid item xs={6} md={3}>
                    <Box sx={{ textAlign: 'center', p: 2, bgcolor: alpha(COLORS.primary.main, 0.1), borderRadius: '8px' }}>
                      <Schedule sx={{ color: COLORS.primary.main, fontSize: 32, mb: 1 }} />
                      <Typography variant="body2" sx={{ color: COLORS.text.secondary, mb: 0.5, fontWeight: '500' }}>
                        Durée
                      </Typography>
                      <Typography variant="body2" sx={{ color: COLORS.text.primary, fontWeight: '500' }}>
                        {prettyDuration}
                      </Typography>
                    </Box>
                  </Grid>
                  
                  <Grid item xs={6} md={3}>
                    <Box sx={{ textAlign: 'center', p: 2, bgcolor: alpha(COLORS.primary.main, 0.1), borderRadius: '8px' }}>
                      <CalendarToday sx={{ color: COLORS.primary.main, fontSize: 32, mb: 1 }} />
                      <Typography variant="body2" sx={{ color: COLORS.text.secondary, mb: 0.5, fontWeight: '500' }}>
                        Création
                      </Typography>
                      <Typography variant="body2" sx={{ color: COLORS.text.primary, fontWeight: '500' }}>
                        {new Date(audioData.created_at).toLocaleDateString('fr-FR')}
                      </Typography>
                    </Box>
                  </Grid>
                  
                  <Grid item xs={6} md={3}>
                    <Box sx={{ textAlign: 'center', p: 2, bgcolor: alpha(COLORS.primary.main, 0.1), borderRadius: '8px' }}>
                      <MusicNote sx={{ color: COLORS.primary.main, fontSize: 32, mb: 1 }} />
                      <Typography variant="body2" sx={{ color: COLORS.text.secondary, mb: 0.5, fontWeight: '500' }}>
                        Format
                      </Typography>
                      <Typography variant="body2" sx={{ color: COLORS.text.primary, fontWeight: '500' }}>
                        {audioData.filename?.split('.').pop()?.toUpperCase() || 'WAV'}
                      </Typography>
                    </Box>
                  </Grid>
                </Grid>
              </CardContent>
            </Card>

            {/* Métadonnées éditables */}
            <Card sx={{ 
              mb: 4, 
              borderRadius: "12px", 
              bgcolor: COLORS.background.paper,
              boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
            }}>
              <CardContent sx={{ p: 3 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Edit sx={{ color: "#0000FF", fontSize: 24, mr: 1.5 }} />
                    <Typography variant="h6" sx={{ color: "#0000FF", fontWeight: "600" }}>
                      Métadonnées
                    </Typography>
                  </Box>
                  <Button
                    variant="contained"
                    onClick={handleSave}
                    disabled={saving}
                    startIcon={saving ? <CircularProgress size={16} /> : <Save />}
                    sx={{ 
                      backgroundColor: COLORS.primary.main,
                      color: COLORS.secondary.main,
                      "&:hover": {
                        backgroundColor: COLORS.primary.dark,
                      },
                      borderRadius: '8px'
                    }}
                  >
                    {saving ? "Enregistrement..." : "Sauvegarder"}
                  </Button>
                </Box>
                
                <Grid container spacing={2}>
                  {Object.entries(fieldConfig).map(([key, config]) => (
                    <Grid item xs={12} sm={6} key={key}>
                      <Box sx={{ display: 'flex', flexDirection: 'column' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                          {config.icon}
                          <Typography variant="caption" sx={{ color: "#6241a4ff", fontWeight: '500', ml: 0.5 }}>
                            {config.label}
                          </Typography>
                        </Box>
                        <TextField
                          value={editedMetadata[key] ?? ""}
                          onChange={(e) => handleChange(key, e.target.value)}
                          fullWidth
                          size="small"
                          variant="outlined"
                          placeholder="Non renseigné"
                          sx={{
                            "& .MuiOutlinedInput-root": {
                              "& fieldset": {
                                borderColor: COLORS.background.dark,
                              },
                              "&:hover fieldset": {
                                borderColor: COLORS.primary.light,
                              },
                              "&.Mui-focused fieldset": {
                                borderColor: COLORS.primary.main,
                              }
                            }
                          }}
                        />
                      </Box>
                    </Grid>
                  ))}
                </Grid>
              </CardContent>
            </Card>

            {/* Transcription */}
            {audioData.text && (
              <Card sx={{ 
                borderRadius: "12px", 
                bgcolor: COLORS.background.paper,
                boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
              }}>
                <CardContent sx={{ p: 3 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                    <Typography variant="h6" sx={{ color: "#0000FF", fontWeight: "600" }}>
                      Transcription
                    </Typography>
                    <Box>
                      <Tooltip title="Agrandir">
                        <IconButton 
                          onClick={() => setTranscriptModalOpen(true)}
                          sx={{ mr: 1, color: COLORS.primary.main }}
                        >
                          <ZoomIn />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title={copied ? "Copié !" : "Copier le texte"}>
                        <IconButton onClick={copyToClipboard} sx={{ color: COLORS.primary.main }}>
                          {copied ? <CheckCircle color="success" /> : <ContentCopy />}
                        </IconButton>
                      </Tooltip>
                    </Box>
                  </Box>
                  
                  <Paper 
                    sx={{ 
                      backgroundColor: alpha(COLORS.primary.main, 0.05), 
                      p: 3, 
                      borderRadius: "8px", 
                      maxHeight: '300px',
                      overflow: 'auto',
                      fontFamily: '"Inter", "Roboto", sans-serif',
                      fontSize: '16px',
                      lineHeight: '1.6'
                    }}
                  >
                    <Typography 
                      sx={{ 
                        whiteSpace: "pre-line", 
                        color: COLORS.text.primary,
                      }}
                    >
                      {audioData.text}
                    </Typography>
                  </Paper>
                </CardContent>
              </Card>
            )}
          </Grid>

        </Grid>
      </Box>

      {/* Modal de transcription en plein écran */}
      <Dialog
        open={transcriptModalOpen}
        onClose={() => setTranscriptModalOpen(false)}
        maxWidth="md"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: '12px',
            bgcolor: COLORS.background.paper,
            maxHeight: '80vh'
          }
        }}
      >
        <DialogTitle sx={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'space-between',
          borderBottom: `1px solid ${COLORS.background.dark}`,
          pb: 2,
          color: "#0000FF"
        }}>
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            Transcription complète
          </Typography>
          <Box>
            <Tooltip title="Copier le texte">
              <IconButton onClick={copyToClipboard}>
                {copied ? <CheckCircle color="success" /> : <ContentCopy />}
              </IconButton>
            </Tooltip>
            <IconButton onClick={() => setTranscriptModalOpen(false)}>
              <Close />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent sx={{ p: 3 }}>
          <Typography 
            sx={{ 
              whiteSpace: "pre-line", 
              color: COLORS.text.primary,
              lineHeight: "1.6",
              fontSize: '16px',
              fontFamily: '"Inter", "Roboto", sans-serif'
            }}
          >
            {audioData?.text || 'Aucune transcription disponible'}
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2, borderTop: `1px solid ${COLORS.background.dark}` }}>
          <Button 
            onClick={() => setTranscriptModalOpen(false)}
            sx={{ color: COLORS.primary.main }}
          >
            Fermer
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default AudioDetails;
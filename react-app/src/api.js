// src/api.js
const API_BASE_URL = "http://localhost:8080/api/audios";

export const fetchAudios = async () => {
  const response = await fetch(API_BASE_URL);
  if (!response.ok) {
    throw new Error("Erreur lors de la récupération des audios");
  }
  return response.json();
};

export const fetchAudioById = async (id) => {
  const response = await fetch(`${API_BASE_URL}/${id}`);
  if (!response.ok) {
    throw new Error("Erreur lors de la récupération de l'audio");
  }
  return response.json();
};

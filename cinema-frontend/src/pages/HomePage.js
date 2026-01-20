import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import Header from '../components/Header';
import PosterSlider from '../components/PosterSlider';
import {
  Box,
  Container,
  Typography,
  Paper,
  CircularProgress,
  Divider,
  Tabs,
  Tab,
  Chip,
} from '@mui/material';
import { motion } from 'framer-motion';
import { format, addDays } from 'date-fns';
import ru from 'date-fns/locale/ru';

const HomePage = () => {
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedDateIndex, setSelectedDateIndex] = useState(0);

  const dates = [
    { label: 'Сегодня', date: format(new Date(), 'yyyy-MM-dd') },
    { label: 'Завтра', date: format(addDays(new Date(), 1), 'yyyy-MM-dd') },
    { label: 'Послезавтра', date: format(addDays(new Date(), 2), 'yyyy-MM-dd') },
  ];

  useEffect(() => {
    const fetchMovies = async () => {
      setLoading(true);
      try {
        const res = await axios.get(`http://127.0.0.1:5000/api/movies?date=${dates[selectedDateIndex].date}`);
        console.log(`Фильмы на ${dates[selectedDateIndex].label}:`, res.data);
        setMovies(res.data || []);
        setLoading(false);
      } catch (err) {
        console.error('Ошибка загрузки фильмов:', err);
        setError('Не удалось загрузить фильмы. Попробуйте позже.');
        setLoading(false);
      }
    };

    fetchMovies();
  }, [selectedDateIndex]);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', bgcolor: '#0d1117' }}>
        <CircularProgress size={80} sx={{ color: '#58a6ff' }} />
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', bgcolor: '#0d1117', color: '#c9d1d9' }}>
        <Typography variant="h5" color="error">{error}</Typography>
      </Box>
    );
  }

  const handleDateChange = (event, newIndex) => {
    setSelectedDateIndex(newIndex);
  };

  // Безопасное форматирование времени
  const getTime = (time) => {
    if (!time) return '—';
    const str = String(time).trim();
    if (str.includes(' ')) {
      return str.split(' ')[1]?.slice(0, 5) || str.slice(0, 5);
    }
    return str.slice(0, 5);
  };

  return (
    <Box
      sx={{
        bgcolor: '#0d1117',
        color: '#c9d1d9',
        minHeight: '100vh',
        fontFamily: "'Segoe UI', Roboto, sans-serif",
      }}
    >
      <Header />

      <Box sx={{ pt: '80px' }}>
        <PosterSlider />

        <Container maxWidth="xl" sx={{ py: 10 }}>
          <Typography
            variant="h3"
            align="center"
            gutterBottom
            sx={{
              fontWeight: 800,
              color: '#ffffff',
              letterSpacing: 2,
              mb: 10,
            }}
          >
            В ПРОКАТЕ СЕЙЧАС
          </Typography>

          <Box sx={{ display: 'flex', justifyContent: 'center', mb: 10 }}>
            <Tabs
              value={selectedDateIndex}
              onChange={handleDateChange}
              variant="scrollable"
              scrollButtons="auto"
              sx={{
                '& .MuiTab-root': {
                  color: '#8b949e',
                  fontWeight: 600,
                  fontSize: '1.1rem',
                  minWidth: 140,
                  px: 5,
                  py: 2.5,
                  transition: 'all 0.3s',
                  '&:hover': { color: '#ffffff' },
                },
                '& .Mui-selected': {
                  color: '#58a6ff',
                  fontWeight: 700,
                  borderBottom: '3px solid #58a6ff',
                },
                '& .MuiTabs-indicator': { display: 'none' },
              }}
            >
              {dates.map((d, i) => (
                <Tab
                  key={i}
                  label={
                    <Box textAlign="center">
                      <Typography variant="subtitle1" sx={{ fontWeight: 600, color: 'inherit' }}>
                        {d.label}
                      </Typography>
                      <Typography variant="caption" sx={{ color: '#8b949e', mt: 0.5 }}>
                        {format(new Date(d.date), 'dd MMM', { locale: ru })}
                      </Typography>
                    </Box>
                  }
                />
              ))}
            </Tabs>
          </Box>

          {movies.length === 0 ? (
            <Typography variant="h5" align="center" color="#8b949e">
              Фильмы на эту дату не найдены
            </Typography>
          ) : (
            movies.map((movie, index) => {
              const sessionsToShow = movie.sessions || [];

              return (
                <motion.div
                  key={movie.id}
                  initial={{ opacity: 0, y: 50 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.7, delay: index * 0.2 }}
                >
                  <Paper
                    elevation={6}
                    sx={{
                      display: 'flex',
                      flexDirection: { xs: 'column', md: 'row' },
                      mb: 10,
                      borderRadius: 6,
                      overflow: 'hidden',
                      bgcolor: '#161b22',
                      boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
                      transition: 'all 0.4s ease',
                      '&:hover': {
                        transform: 'translateY(-8px)',
                        boxShadow: '0 16px 48px rgba(0,0,0,0.6)',
                      },
                    }}
                  >
                    {/* Постер — полностью видимый, одинаковый размер */}
                    <Box
                      sx={{
                        width: { xs: '100%', md: '40%' },
                        height: { xs: 550, md: 700 },
                        bgcolor: '#0d1117',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        overflow: 'hidden',
                        flexShrink: 0,
                        borderRight: { md: '1px solid #30363d' },
                        p: { xs: 3, md: 4 },
                        boxSizing: 'border-box',
                      }}
                    >
                      <img
                        src={movie.poster_url || 'https://via.placeholder.com/600x900/161b22/0d1117?text=Постер'}
                        alt={movie.title}
                        style={{
                          maxWidth: '100%',
                          maxHeight: '100%',
                          width: 'auto',
                          height: 'auto',
                          objectFit: 'contain',
                          objectPosition: 'center',
                          display: 'block',
                        }}
                      />
                    </Box>

                    {/* Правая часть */}
                    <Box
                      sx={{
                        flexGrow: 1,
                        p: { xs: 4, md: 5 },
                        display: 'flex',
                        flexDirection: 'column',
                      }}
                    >
                      <Typography variant="h4" fontWeight={800} gutterBottom sx={{ color: '#ffffff' }}>
                        {movie.title}
                      </Typography>

                      <Typography variant="subtitle1" sx={{ color: '#8b949e', mb: 3, fontWeight: 500 }}>
                        {movie.year} • {movie.genre} • ★ {movie.rating || '—'}
                      </Typography>

                      <Typography variant="body1" sx={{ color: '#c9d1d9', mb: 4, lineHeight: 1.7 }}>
                        {movie.description}
                      </Typography>

                      <Divider sx={{ my: 4, bgcolor: '#30363d' }} />

                      <Typography variant="h6" gutterBottom sx={{ mb: 4, fontWeight: 700, color: '#ffffff' }}>
                        Сеансы на {dates[selectedDateIndex].label.toLowerCase()}
                      </Typography>

                      {/* Сеансы — компактные */}
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
                        {sessionsToShow.length === 0 ? (
                          <Typography color="#8b949e" sx={{ py: 2 }}>
                            Сеансов на эту дату нет
                          </Typography>
                        ) : (
                          sessionsToShow.map((s) => (
                            <Link key={s.session_id || s.id} to={`/seats/${s.session_id || s.id}`} style={{ textDecoration: 'none' }}>
                              <motion.div whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.96 }}>
                                <Paper
                                  elevation={3}
                                  sx={{
                                    width: 120,
                                    bgcolor: '#161b22',
                                    borderRadius: 3,
                                    overflow: 'hidden',
                                    transition: 'all 0.3s ease',
                                    border: '1px solid #30363d',
                                    '&:hover': {
                                      borderColor: '#58a6ff',
                                      boxShadow: '0 8px 24px rgba(88,166,255,0.2)',
                                    },
                                  }}
                                >
                                  <Box
                                    sx={{
                                      py: 1.2,
                                      textAlign: 'center',
                                      bgcolor: '#21262d',
                                      color: '#ffffff',
                                      fontWeight: 900,
                                      fontSize: '1.2rem',
                                      letterSpacing: 1,
                                    }}
                                  >
                                    {getTime(s.show_time)}
                                  </Box>

                                  <Box sx={{ p: 1.5, textAlign: 'center' }}>
                                    <Chip
                                      label={s.format || '2D'}
                                      size="small"
                                      sx={{
                                        bgcolor: '#21262d',
                                        color: '#ffffff',
                                        fontWeight: 600,
                                        mb: 0.5,
                                        fontSize: '0.75rem',
                                      }}
                                    />
                                    <Typography variant="subtitle1" fontWeight={700} sx={{ color: '#ffffff', my: 0.5, fontSize: '1.1rem' }}>
                                      {Math.round(s.price || 0)} ₽
                                    </Typography>
                                    <Typography variant="caption" sx={{ color: '#8b949e', fontWeight: 500, fontSize: '0.8rem' }}>
                                      Зал {s.hall || '?'}
                                    </Typography>
                                  </Box>
                                </Paper>
                              </motion.div>
                            </Link>
                          ))
                        )}
                      </Box>
                    </Box>
                  </Paper>
                </motion.div>
              );
            })
          )}
        </Container>
      </Box>
    </Box>
  );
};

export default HomePage;
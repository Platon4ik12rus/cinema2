import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import {
  Box, Container, Typography, Button, Grid, Paper, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, CircularProgress, Divider, Chip, FormControl, FormLabel, RadioGroup, FormControlLabel, Radio, Alert, InputAdornment
} from '@mui/material';
import { motion } from 'framer-motion';
import MovieIcon from '@mui/icons-material/Movie';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import EventSeatIcon from '@mui/icons-material/EventSeat';
import MovieFilterIcon from '@mui/icons-material/MovieFilter';
import CreditCardIcon from '@mui/icons-material/CreditCard';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import LockIcon from '@mui/icons-material/Lock';
import { QRCodeCanvas } from 'qrcode.react';

const hallConfigs = {
  1: { name: 'Большой зал', rows: 10, seatsPerRow: [8, 9, 10, 10, 10, 10, 10, 10, 9, 8], vipRows: [4, 5, 6], description: 'Центр шире — идеальный обзор' },
  2: { name: 'Панорамный зал', rows: 10, seatsPerRow: [6, 7, 8, 9, 10, 10, 9, 8, 7, 6], vipRows: [3, 4, 5, 6, 7], description: 'Узкий, но очень длинный — эффект туннеля' },
  3: { name: 'VIP-зал', rows: 8, seatsPerRow: [4, 6, 8, 10, 10, 8, 6, 4], vipRows: [1, 2, 3, 4, 5, 6, 7, 8], description: 'Ромбовидная форма — премиум-комфорт' },
  4: { name: 'Амфитеатр', rows: 10, seatsPerRow: [6, 7, 8, 9, 10, 10, 10, 10, 9, 8], vipRows: [1, 2], description: 'Расширяется назад — лучший вид сзади' },
  5: { name: 'Малый зал', rows: 6, seatsPerRow: [8, 10, 12, 10, 8, 6], vipRows: [3, 4], description: 'Волнообразная рассадка — уют и необычно' }
};

const SeatsPage = () => {
  const { sessionId } = useParams();
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [occupiedSeats, setOccupiedSeats] = useState([]);
  const [openModal, setOpenModal] = useState(false);
  const [userInfo, setUserInfo] = useState({ name: '', email: '' });
  const [paymentMethod, setPaymentMethod] = useState('pushkin');
  const [cardDetails, setCardDetails] = useState({ number: '', expiry: '', cvv: '' });
  const [qrCodeUrl, setQrCodeUrl] = useState(null);
  const [error, setError] = useState(null);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    const fetchSession = async () => {
      try {
        const res = await axios.get(`http://127.0.0.1:5000/api/session/${sessionId}`);
        setSession(res.data);
        setOccupiedSeats(res.data.occupied || []);
        setLoading(false);
      } catch (err) {
        console.error('Ошибка:', err);
        setLoading(false);
      }
    };
    fetchSession();
  }, [sessionId]);

  useEffect(() => {        // ← сбрасываем QR при переключении способа
    setQrCodeUrl(null);
  }, [paymentMethod]);

  if (loading) return <CircularProgress sx={{ display: 'block', mx: 'auto', mt: 20, color: '#ff1744' }} size={100} />;
  if (!session) return <Typography color="error" variant="h4" align="center">Сеанс не найден</Typography>;

  const config = hallConfigs[session.hall] || hallConfigs[1];
  const seatsPerRowArray = Array.isArray(config.seatsPerRow) ? config.seatsPerRow : Array(config.rows).fill(config.seatsPerRow);

  const handleSeatClick = (row, seat) => {
    const isOccupied = occupiedSeats.some(o => o.row === row && o.seat === seat);
    if (isOccupied) return;
    const price = config.vipRows.includes(row) ? session.price + 100 : session.price;
    const seatData = { row, seat, price };
    setSelectedSeats(prev => {
      const index = prev.findIndex(sel => sel.row === row && sel.seat === seat);
      if (index > -1) return prev.filter((_, i) => i !== index);
      return [...prev, seatData];
    });
  };

  const totalPrice = selectedSeats.reduce((sum, s) => sum + parseFloat(s.price), 0);

  const handleSubmitOrder = async () => {
    setError(null); setProcessing(true);

    if (!userInfo.name || !userInfo.email) {
      setError('Заполните имя и email'); setProcessing(false); return;
    }

    if (paymentMethod === 'pushkin') {
      const cardNumber = cardDetails.number.replace(/\s/g, '');
      if (cardNumber.length !== 16 || !/^\d{16}$/.test(cardNumber)) {
        setError('Номер карты — 16 цифр'); setProcessing(false); return;
      }
      if (!/^\d{2}\/\d{2}$/.test(cardDetails.expiry)) {
        setError('Срок должен быть MM/YY'); setProcessing(false); return;
      }
      if (cardDetails.cvv.length !== 3 || !/^\d{3}$/.test(cardDetails.cvv)) {
        setError('CVV — 3 цифры'); setProcessing(false); return;
      }
    } else if (paymentMethod === 'sbp') {
      setQrCodeUrl(`https://sbp.pay.com/pay?amount=${totalPrice}&session=${sessionId}&email=${userInfo.email}`);
      setProcessing(false); return;
    }

    try {
      const res = await axios.post(`http://127.0.0.1:5000/api/order`, {
        sessionId, seats: selectedSeats, user: userInfo, paymentMethod, totalPrice
      });
      if (res.status === 201) {
        setOccupiedSeats(prev => [...prev, ...selectedSeats.map(s => ({ row: s.row, seat: s.seat }))]);
        setSelectedSeats([]); setOpenModal(false);
        alert('Заказ оформлен! Билеты отправлены на email.');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Ошибка');
    } finally { setProcessing(false); }
  };

  return (
    <Box sx={{ bgcolor: 'linear-gradient(135deg,#0f0c29 0%,#302b63 50%,#24243e 100%)', color: '#e0e0e0', minHeight: '100vh', pt: 10, pb: 8 }}>
      <Container maxWidth="xl">
        <Paper elevation={12} sx={{ p: 4, mb: 6, bgcolor: 'rgba(20,20,40,.8)', borderRadius: 4, backdropFilter: 'blur(10px)' }}>
          <MovieIcon sx={{ fontSize: 60, color: '#ffd700', mr: 2 }} />
          <Box flexGrow={1}>
            <Typography variant="h4" fontWeight={900}>{session.title}</Typography>
            <Box display="flex" gap={2} mt={1} flexWrap="wrap">
              <Chip icon={<AccessTimeIcon />} label={session.show_time} sx={{ bgcolor: '#1e3a8a', color: '#fff' }} />
              <Chip icon={<MovieFilterIcon />} label={session.format} sx={{ bgcolor: '#7c3aed', color: '#fff' }} />
              <Chip icon={<EventSeatIcon />} label={`${config.name} • Зал ${session.hall}`} sx={{ bgcolor: '#059669', color: '#fff' }} />
            </Box>
          </Box>
          <Typography variant="h5" fontWeight={700} sx={{ color: '#f59e0b', mt: { xs: 2, md: 0 } }}>{session.price} ₽</Typography>
        </Paper>

        <Grid container spacing={4}>
          <Grid item xs={12} md={8}>
            <Paper sx={{ p: 4, bgcolor: 'rgba(20,20,40,.9)', borderRadius: 4 }}>
              <Typography variant="h5" align="center" sx={{ mb: 1, color: '#ffd700', fontWeight: 800 }}>{config.name}</Typography>
              <Typography variant="body2" align="center" color="grey.400" sx={{ mb: 4 }}>{config.description}</Typography>
              <Typography variant="h6" align="center" sx={{ mb: 4 }}>ЭКРАН</Typography>
              <Box sx={{ borderBottom: '8px solid #f59e0b', mb: 6, width: '90%', mx: 'auto', borderRadius: 4 }} />

              {seatsPerRowArray.map((seatsInRow, rowIndex) => {
                const row = rowIndex + 1; const isVip = config.vipRows.includes(row);
                return (
                  <Box key={row} sx={{ display: 'flex', justifyContent: 'center', mb: 1.5 }}>
                    <Typography sx={{ mr: 3, minWidth: 50, textAlign: 'right', fontWeight: 700, color: isVip ? '#ffd700' : '#94a3b8' }}>Р {row}</Typography>
                    {Array.from({ length: seatsInRow }).map((_, seatIndex) => {
                      const seat = seatIndex + 1;
                      const isOccupied = occupiedSeats.some(o => o.row === row && o.seat === seat);
                      const isSelected = selectedSeats.some(sel => sel.row === row && sel.seat === seat);
                      return (
                        <motion.div key={seat} whileHover={{ scale: 1.35 }} whileTap={{ scale: 0.9 }}>
                          <Button
                            variant="contained"
                            size="small"
                            sx={{
                              width: 38, height: 38, minWidth: 'auto', borderRadius: '50%', m: 0.6,
                              bgcolor: isOccupied ? '#7f1d1d' : isSelected ? '#fef08a' : isVip ? '#d97706' : '#1e40af',
                              color: isSelected || isOccupied ? '#000' : '#fff', fontWeight: 700
                            }}
                            disabled={isOccupied}
                            onClick={() => handleSeatClick(row, seat)}
                          >
                            {seat}
                          </Button>
                        </motion.div>
                      );
                    })}
                  </Box>
                );
              })}
            </Paper>
          </Grid>

          <Grid item xs={12} md={4}>
            <Paper sx={{ p: 4, bgcolor: 'linear-gradient(135deg,#1a1a3a 0%,#2a2a5a 100%)', borderRadius: 4, position: 'sticky', top: 100 }}>
              <Typography variant="h5" gutterBottom sx={{ color: '#ffd700', fontWeight: 800 }}>Выбранные места</Typography>
              {selectedSeats.length === 0 ? (
                <Typography color="grey.400" sx={{ mb: 4 }}>Выберите места на схеме</Typography>
              ) : (
                <>
                  {selectedSeats.map((s, i) => (
                    <Box key={i} display="flex" justifyContent="space-between" mb={1.5} p={1} bgcolor="rgba(255,255,255,.05)" borderRadius={2}>
                      <Typography>Ряд {s.row} • Место {s.seat}</Typography>
                      <Typography color="#ffd700" fontWeight={700}>{Math.round(parseFloat(s.price))} ₽</Typography>
                    </Box>
                  ))}
                  <Divider sx={{ my: 3, bgcolor: 'rgba(255,255,255,.1)' }} />
                  <Typography variant="h5" align="right" sx={{ color: '#ff6b6b', fontWeight: 900 }}>Итого: {totalPrice} ₽</Typography>
                </>
              )}
              <Button
                variant="contained"
                fullWidth
                size="large"
                sx={{ mt: 4, py: 1.8, bgcolor: '#ef4444', fontSize: '1.1rem', fontWeight: 800, borderRadius: 3 }}
                disabled={selectedSeats.length === 0}
                onClick={() => setOpenModal(true)}
              >
                Оформить заказ
              </Button>
            </Paper>
          </Grid>
        </Grid>
      </Container>

      <Dialog open={openModal} onClose={() => setOpenModal(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ bgcolor: '#1a1a3a', color: '#ffd700', fontWeight: 800 }}>Оформление заказа</DialogTitle>
        <DialogContent sx={{ bgcolor: '#111827', color: '#fff' }}>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          <TextField label="Имя" fullWidth sx={{ mb: 2, input: { color: '#fff' }, label: { color: '#aaa' } }} value={userInfo.name} onChange={e => setUserInfo({ ...userInfo, name: e.target.value })} />
          <TextField label="Email" fullWidth sx={{ mb: 2, input: { color: '#fff' }, label: { color: '#aaa' } }} value={userInfo.email} onChange={e => setUserInfo({ ...userInfo, email: e.target.value })} />

          <Typography sx={{ mb: 1 }}>Выбранные места:</Typography>
          <Box sx={{ mb: 2 }}>
            {selectedSeats.map((s, i) => (
              <Chip key={i} label={`Ряд ${s.row}, Место ${s.seat} — ${Math.round(parseFloat(s.price))} ₽`} sx={{ mr: 1, mb: 1, bgcolor: '#2a2a5a', color: '#fff' }} />
            ))}
          </Box>
          <Typography variant="h6" sx={{ mb: 2, color: '#ffd700' }}>Итого: {totalPrice} ₽</Typography>

          <FormControl component="fieldset" sx={{ mb: 2 }}>
            <FormLabel sx={{ color: '#fff' }}>Способ оплаты</FormLabel>
            <RadioGroup row value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)}>
              <FormControlLabel value="pushkin" control={<Radio />} label="Пушкинская карта" />
              <FormControlLabel value="sbp" control={<Radio />} label="СБП (QR-код)" />
            </RadioGroup>
          </FormControl>

          {paymentMethod === 'pushkin' && (
            <>
              <TextField
                label="Номер карты"
                fullWidth
                placeholder="1234 5678 9012 3456"
                value={cardDetails.number}
                onChange={e => {
                  const raw = e.target.value.replace(/\D/g, '').slice(0, 16);
                  const spaced = raw.replace(/(.{4})/g, '$1 ').trim();
                  setCardDetails({ ...cardDetails, number: spaced });
                }}
                InputProps={{
                  startAdornment: <InputAdornment position="start"><CreditCardIcon sx={{ color: '#aaa' }} /></InputAdornment>
                }}
                sx={{ mb: 2, input: { color: '#fff' }, label: { color: '#aaa' } }}
              />
              <TextField
                label="Срок (MM/YY)"
                fullWidth
                placeholder="MM/YY"
                value={cardDetails.expiry}
                onChange={e => {
                  let val = e.target.value.replace(/\D/g, '');
                  if (val.length >= 3) val = val.slice(0, 2) + '/' + val.slice(2, 4);
                  else if (val.length > 2) val = val.slice(0, 2) + '/' + val.slice(2);
                  setCardDetails({ ...cardDetails, expiry: val });
                }}
                inputProps={{ maxLength: 5 }}
                InputProps={{
                  startAdornment: <InputAdornment position="start"><CalendarTodayIcon sx={{ color: '#aaa' }} /></InputAdornment>
                }}
                sx={{ mb: 2, input: { color: '#fff' }, label: { color: '#aaa' } }}
              />
              <TextField
                label="CVV"
                fullWidth
                placeholder="123"
                value={cardDetails.cvv}
                onChange={e => {
                  const digits = e.target.value.replace(/\D/g, '').slice(0, 3);
                  setCardDetails({ ...cardDetails, cvv: digits });
                }}
                inputProps={{ maxLength: 3 }}
                InputProps={{
                  startAdornment: <InputAdornment position="start"><LockIcon sx={{ color: '#aaa' }} /></InputAdornment>
                }}
                sx={{ mb: 2, input: { color: '#fff' }, label: { color: '#aaa' } }}
              />
            </>
          )}

          {qrCodeUrl && (
            <Box sx={{ textAlign: 'center', mt: 3 }}>
              <QRCodeCanvas value={qrCodeUrl} size={180} />
              <Typography variant="body2" sx={{ mt: 1, color: '#aaa' }}>Отсканируйте QR-код в вашем банке для оплаты</Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ bgcolor: '#1a1a3a', px: 3, pb: 3 }}>
          <Button onClick={() => setOpenModal(false)} sx={{ color: '#aaa' }}>Отмена</Button>
          <Button onClick={handleSubmitOrder} variant="contained" sx={{ bgcolor: '#ef4444', '&:hover': { bgcolor: '#dc2626' } }} disabled={processing}>
            {processing ? 'Обработка...' : 'Оплатить'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default SeatsPage;
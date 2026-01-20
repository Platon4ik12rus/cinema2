import React from 'react';
import { AppBar, Toolbar, Typography, Button, Box } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';

const Header = () => {
  return (
    <AppBar
      position="fixed"
      sx={{
        backgroundColor: 'rgba(0,0,0,0.9)',
        backdropFilter: 'blur(10px)',
        boxShadow: 'none',
        zIndex: 1300,
      }}
    >
      <Toolbar sx={{ justifyContent: 'space-between', px: { xs: 2, md: 6 } }}>
        <Typography
          variant="h5"
          component={RouterLink}
          to="/"
          sx={{
            fontWeight: 'bold',
            textDecoration: 'none',
            color: '#fff',
            letterSpacing: 2,
          }}
        >
          SUPER 8 КИНО
        </Typography>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <Button color="inherit" component={RouterLink} to="/raspisanie">
            Расписание
          </Button>
          <Button color="inherit" component={RouterLink} to="/afisha">
            Афиша
          </Button>
          <Button color="inherit" component={RouterLink} to="/akcii">
            Акции
          </Button>
          <Button
            variant="contained"
            color="error"
            sx={{ px: 4, py: 1, fontWeight: 'bold' }}
          >
            Купить билет
          </Button>
        </Box>
      </Toolbar>
    </AppBar>
  );
};

export default Header;
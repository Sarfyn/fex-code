// src/main.jsx

import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import './index.css';
import { AuthProvider } from './context/AuthContext'; // <-- Impor ini

ReactDOM.createRoot(document.getElementById('root')).render(
  // Kita hapus StrictMode dari sini
  <BrowserRouter>
    <AuthProvider>
      <App />
    </AuthProvider>
  </BrowserRouter>
  // Kita hapus StrictMode dari sini
);
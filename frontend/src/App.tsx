import React from 'react';
import { MotionConfig } from 'framer-motion';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ChatPage } from './pages/ChatPage';

export const AppRoutes: React.FC = () => (
  <Routes>
    <Route path="/" element={<ChatPage />} />
    <Route path="/chat/:conversationId" element={<ChatPage />} />
    <Route path="/about" element={<ChatPage initialModal="about" />} />
    <Route path="/settings" element={<ChatPage initialModal="settings" />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <HashRouter
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <AppRoutes />
      </HashRouter>
    </MotionConfig>
  );
}

export default App;

import React, { useState, useEffect, useCallback } from 'react';
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { OverviewPage } from './pages/OverviewPage';
import { MotionAnalysisPage } from './pages/MotionAnalysisPage';
import { ResultsDashboardPage } from './pages/ResultsDashboardPage';
import { HistoryPage } from './pages/HistoryPage';
import { AboutPage } from './pages/AboutPage';
import { SystemStatusPage } from './pages/SystemStatusPage';

import { 
  PageId, 
  AnalysisResultResponse, 
  AnalysisHistoryItem, 
  HealthStatusResponse 
} from './types';
import { fetchHealth, fetchHistory, fetchAnalysisById } from './services/api';

export const App: React.FC = () => {
  const [currentPage, setCurrentPage] = useState<PageId>('overview');
  const [activeAnalysis, setActiveAnalysis] = useState<AnalysisResultResponse | null>(null);
  const [history, setHistory] = useState<AnalysisHistoryItem[]>([]);
  const [health, setHealth] = useState<HealthStatusResponse | null>(null);
  const [backendOnline, setBackendOnline] = useState<boolean>(false);
  const [backendChecking, setBackendChecking] = useState<boolean>(false);
  const [droppedFile, setDroppedFile] = useState<File | null>(null);

  // Poll health and history on mount
  const checkHealth = useCallback(async () => {
    setBackendChecking(true);
    try {
      const data = await fetchHealth();
      setHealth(data);
      setBackendOnline(data.status === 'healthy' || data.status === 'degraded');
    } catch {
      setHealth(null);
      setBackendOnline(false);
    } finally {
      setBackendChecking(false);
    }
  }, []);

  const loadHistory = useCallback(async () => {
    try {
      const items = await fetchHistory();
      setHistory(items);
    } catch {
      // If backend is offline, history is empty
    }
  }, []);

  useEffect(() => {
    checkHealth();
    loadHistory();

    // Heartbeat health check every 15 seconds
    const interval = setInterval(() => {
      checkHealth();
    }, 15000);

    return () => clearInterval(interval);
  }, [checkHealth, loadHistory]);

  const handleSelectAnalysis = async (id: string) => {
    try {
      const full = await fetchAnalysisById(id);
      setActiveAnalysis(full);
      setCurrentPage('results');
    } catch (err: any) {
      alert(`Could not load analysis: ${err.message}`);
    }
  };

  const handleAnalysisComplete = (result: AnalysisResultResponse) => {
    setActiveAnalysis(result);
    loadHistory();
    setCurrentPage('results');
  };

  const handleFileDropFromOverview = (file: File) => {
    setDroppedFile(file);
    setCurrentPage('analysis');
  };

  const handleNewAnalysis = () => {
    setDroppedFile(null);
    setCurrentPage('analysis');
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#070a12] text-slate-100 font-sans antialiased">
      {/* Left Sidebar */}
      <Sidebar
        currentPage={currentPage}
        onNavigate={setCurrentPage}
        hasActiveAnalysis={activeAnalysis !== null}
        backendOnline={backendOnline}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header */}
        <Header
          currentPage={currentPage}
          backendOnline={backendOnline}
          backendChecking={backendChecking}
          onRefreshHealth={checkHealth}
          onNewAnalysis={handleNewAnalysis}
          activeAnalysisFilename={activeAnalysis?.filename}
        />

        {/* Dynamic Page Content */}
        <main className="flex-1 overflow-y-auto">
          {currentPage === 'overview' && (
            <OverviewPage
              onNavigate={setCurrentPage}
              history={history}
              onSelectAnalysis={handleSelectAnalysis}
              onFileDrop={handleFileDropFromOverview}
            />
          )}

          {currentPage === 'analysis' && (
            <MotionAnalysisPage
              initialFile={droppedFile}
              onAnalysisComplete={handleAnalysisComplete}
              onNavigate={setCurrentPage}
              backendOnline={backendOnline}
            />
          )}

          {currentPage === 'results' && (
            <ResultsDashboardPage
              analysis={activeAnalysis}
              onNavigate={setCurrentPage}
            />
          )}

          {currentPage === 'history' && (
            <HistoryPage
              history={history}
              onSelectAnalysis={handleSelectAnalysis}
              onRefreshHistory={loadHistory}
              onNavigate={setCurrentPage}
            />
          )}

          {currentPage === 'about' && <AboutPage />}

          {currentPage === 'status' && (
            <SystemStatusPage
              health={health}
              onRefreshHealth={checkHealth}
              isChecking={backendChecking}
            />
          )}
        </main>
      </div>
    </div>
  );
};

export default App;


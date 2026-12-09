import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Calendar,
  Download,
  FileJson,
  Users,
} from 'lucide-react';
import { WorkspaceState } from './types';
import { createEmptyWorkspace, createSampleWorkspace } from './utils/scheduler';
import { downloadJsonWorkspace, importWorkspaceFile } from './utils/exportImport';
import { GuideSetupView } from './components/GuideSetupView';
import { TeamAvailabilityView } from './components/TeamAvailabilityView';
import { ScheduleEditorView } from './components/ScheduleEditorView';
import { HoursExportView } from './components/HoursExportView';

const STORAGE_KEY = 'aus_onestop_scheduler_v1';

type TabKey = 'guide' | 'team' | 'schedules' | 'export';

function loadInitialWorkspace(): WorkspaceState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as WorkspaceState;
      if (parsed && Array.isArray(parsed.members)) return parsed;
    }
  } catch {
    // ignore corrupted localStorage
  }
  return createEmptyWorkspace();
}

export default function App() {
  const [workspace, setWorkspace] = useState<WorkspaceState>(loadInitialWorkspace);
  const [activeTab, setActiveTab] = useState<TabKey>('guide');
  const [toast, setToast] = useState<{ type: 'ok' | 'warn'; text: string } | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace));
    } catch {
      // ignore quota errors
    }
  }, [workspace]);

  const showToast = (type: 'ok' | 'warn', text: string) => {
    setToast({ type, text });
    window.setTimeout(() => setToast(null), 5000);
  };

  const handleUpdateWorkspace = (next: WorkspaceState) => {
    setWorkspace({ ...next, updatedAt: new Date().toISOString() });
  };

  const handleLoadSample = () => {
    const sample = createSampleWorkspace();
    handleUpdateWorkspace(sample);
    showToast('ok', 'Loaded sample AUS One Stop roster and auto-filled both weeks.');
  };

  const handleImportFile = async (file: File) => {
    try {
      const restored = await importWorkspaceFile(file);
      handleUpdateWorkspace(restored);
      showToast('ok', `Restored workspace from "${file.name}".`);
      setActiveTab('schedules');
    } catch (err) {
      showToast(
        'warn',
        err instanceof Error ? err.message : 'Could not import that file.'
      );
    }
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-logo-wrap">
              <img src="./onestop-logo.jpg" alt="AUS One Stop Logo" />
            </div>
            <div className="brand-meta">
              <div className="brand-title">Shift Scheduler</div>
              <div className="brand-sub">{workspace.semesterLabel}</div>
            </div>
          </div>

          <nav className="nav-tabs" aria-label="Workspace navigation">
            <button
              className={`nav-tab ${activeTab === 'guide' ? 'active' : ''}`}
              onClick={() => setActiveTab('guide')}
            >
              <BookOpen size={14} />
              1. Guide & Setup
            </button>
            <button
              className={`nav-tab ${activeTab === 'team' ? 'active' : ''}`}
              onClick={() => setActiveTab('team')}
            >
              <Users size={14} />
              2. Team & Availability
            </button>
            <button
              className={`nav-tab ${activeTab === 'schedules' ? 'active' : ''}`}
              onClick={() => setActiveTab('schedules')}
            >
              <Calendar size={14} />
              3. Schedules
            </button>
            <button
              className={`nav-tab ${activeTab === 'export' ? 'active' : ''}`}
              onClick={() => setActiveTab('export')}
            >
              <Download size={14} />
              4. Hours & Export
            </button>
          </nav>

          <div className="topbar-actions">
            <button
              className="btn btn-sm"
              onClick={() => {
                downloadJsonWorkspace(workspace);
                showToast('ok', 'Saved JSON workspace backup to your computer.');
              }}
              title="Download editable JSON workspace backup"
            >
              <FileJson size={14} />
              Save JSON
            </button>
          </div>
        </div>
      </header>

      <main className="main-container">
        {toast && (
          <div
            className={`banner ${toast.type === 'ok' ? 'banner-ok' : 'banner-warn'}`}
            style={{ marginBottom: 16 }}
          >
            <span>{toast.text}</span>
          </div>
        )}

        {activeTab === 'guide' && (
          <GuideSetupView
            workspace={workspace}
            onUpdateWorkspace={handleUpdateWorkspace}
            onGoToTeam={() => setActiveTab('team')}
            onLoadSample={handleLoadSample}
            onImportFile={handleImportFile}
          />
        )}

        {activeTab === 'team' && (
          <TeamAvailabilityView
            workspace={workspace}
            onUpdateWorkspace={handleUpdateWorkspace}
          />
        )}

        {activeTab === 'schedules' && (
          <ScheduleEditorView
            workspace={workspace}
            onUpdateWorkspace={handleUpdateWorkspace}
          />
        )}

        {activeTab === 'export' && (
          <HoursExportView
            workspace={workspace}
            onUpdateWorkspace={handleUpdateWorkspace}
            onImportFile={handleImportFile}
          />
        )}
      </main>
    </div>
  );
}

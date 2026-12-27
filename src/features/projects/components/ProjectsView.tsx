import React, { useRef } from 'react';
import {
  Copy,
  Download,
  FolderOpen,
  Plus,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import { formatStripDimension } from '../../strip/constants/presets';
import type { SavedProject, StripDesign } from '../../strip/types/strip';
import { formatIndonesianDate } from '../../../shared/utils/image';
import { PhotoStripView } from '../../strip/components/PhotoStripView';
import { PWAInstallButton } from '../../../shared/components/PWAInstallButton';

interface ProjectsViewProps {
  currentDesign: StripDesign;
  projects: SavedProject[];
  onSaveCurrent: () => void;
  onOpenProject: (project: SavedProject) => void;
  onDuplicateProject: (project: SavedProject) => void;
  onDeleteProject: (project: SavedProject) => void;
  onNewProject: () => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
}

export const ProjectsView: React.FC<ProjectsViewProps> = ({
  currentDesign,
  projects,
  onSaveCurrent,
  onOpenProject,
  onDuplicateProject,
  onDeleteProject,
  onNewProject,
  onExportJson,
  onImportJson,
}) => {
  const importRef = useRef<HTMLInputElement | null>(null);

  return (
    <div className="no-print flex-1 overflow-y-auto px-4 py-5 pb-24 lg:px-6 lg:py-5 lg:pb-6">
      <div className="mx-auto max-w-6xl">
        {/* Header Row */}
        <div className="flex flex-col justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800 md:flex-row md:items-end">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Proyek Tersimpan
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Simpan desain di perangkat ini atau ekspor file <span className="font-mono text-xs">.json</span> untuk dipindahkan ke PC Windows lain.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={importRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  onImportJson(file);
                  e.target.value = '';
                }
              }}
            />
            <button
              type="button"
              onClick={onSaveCurrent}
              className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700 whitespace-nowrap"
            >
              <Save className="h-3.5 w-3.5" />
              Simpan Desain Aktif
            </button>
            <button
              type="button"
              onClick={onExportJson}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              Ekspor (.json)
            </button>
            <button
              type="button"
              onClick={() => importRef.current?.click()}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
            >
              <Upload className="h-3.5 w-3.5" />
              Impor (.json)
            </button>
            <PWAInstallButton compact />
          </div>
        </div>

        {/* Projects Grid */}
        {projects.length === 0 ? (
          <div className="mt-10 flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-[#121923]">
            <div className="mb-5 rounded-lg bg-slate-100 p-4 dark:bg-slate-800/80">
              <PhotoStripView design={currentDesign} widthPx={56} showEmptyHint={false} />
            </div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Belum ada desain tersimpan
            </h2>
            <p className="mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
              Klik Simpan Desain Aktif untuk menyimpan pekerjaan Anda saat ini agar dapat dibuka kembali kapan saja secara offline.
            </p>
            <div className="mt-6 flex items-center gap-2">
              <button
                type="button"
                onClick={onSaveCurrent}
                className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <Save className="h-3.5 w-3.5" />
                Simpan Desain Aktif
              </button>
              <button
                type="button"
                onClick={onNewProject}
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Plus className="h-3.5 w-3.5" />
                Desain Baru
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {projects.map((project) => (
              <div
                key={project.id}
                className="flex flex-col overflow-hidden rounded-xl border border-slate-200/80 bg-white transition-shadow hover:shadow-md dark:border-slate-800/80 dark:bg-[#121923]"
              >
                <div className="studio-grid flex h-44 items-center justify-center border-b border-slate-200 p-3 dark:border-slate-800">
                  <div className={`shadow-md ${(project.design.shape ?? 'rect') === 'circle' ? 'rounded-full' : ''}`}>
                    <PhotoStripView design={project.design} widthPx={64} />
                  </div>
                </div>
                <div className="flex flex-1 flex-col p-3">
                  <div className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {project.name}
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="font-mono tabular-nums">
                      {formatStripDimension(project.design.widthMm, project.design.heightMm, project.design.shape ?? 'rect')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{formatIndonesianDate(project.updatedAt)}</span>
                  </div>

                  <div className="mt-4 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onOpenProject(project)}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700"
                    >
                      <FolderOpen className="h-3.5 w-3.5" />
                      Buka
                    </button>
                    <button
                      type="button"
                      onClick={() => onDuplicateProject(project)}
                      title="Duplikat proyek"
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteProject(project)}
                      title="Hapus proyek"
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:text-slate-400 dark:hover:border-rose-900/60 dark:hover:bg-rose-950/30 dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

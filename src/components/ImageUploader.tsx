import React, { useState } from 'react';
import { Upload, X } from 'lucide-react';
import { uploadImageFile } from '../services/firestoreService';

interface ImageUploaderProps {
  storagePrefix: string;
  label: string;
  value?: string;
  onChange: (url: string) => void;
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({
  storagePrefix,
  label,
  value,
  onChange,
}) => {
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState('');

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setProgress(0);
    try {
      const safeName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      const url = await uploadImageFile(file, `${storagePrefix}/${safeName}`, setProgress);
      onChange(url);
      setProgress(null);
    } catch (err) {
      setProgress(null);
      setError(err instanceof Error ? err.message : 'Upload failed.');
    }
  };

  return (
    <div className="space-y-2">
      <label className="block text-xs font-semibold text-slate-700">{label}</label>
      <div className="flex flex-wrap items-center gap-3">
        <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0B2545] hover:bg-slate-50 cursor-pointer transition-colors">
          <Upload className="w-3.5 h-3.5" />
          <span>Upload Image</span>
          <input
            type="file"
            accept="image/jpeg,image/jpg,image/png,image/webp"
            onChange={handleFile}
            className="sr-only"
          />
        </label>
        <input
          type="url"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Or paste image URL..."
          className="flex-1 min-w-[200px] px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#0B2545]/20"
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50"
            title="Clear image"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {progress !== null && (
        <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
          <div className="bg-[#0B2545] h-1.5 transition-all" style={{ width: `${progress}%` }} />
        </div>
      )}

      {error && <p className="text-xs text-red-600">{error}</p>}

      {value && (
        <div className="mt-2 w-36 h-24 rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
          <img
            src={value}
            alt={label}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      )}
    </div>
  );
};

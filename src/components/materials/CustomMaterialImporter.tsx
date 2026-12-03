import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { parseCustomMaterialJson } from '../../engine/materials/parseCustomMaterialJson';
import type { MaterialDef } from '../../types/gear';

interface CustomMaterialImporterProps {
  onImport: (material: MaterialDef) => void;
  onCancel: () => void;
}

export function CustomMaterialImporter({
  onImport,
  onCancel,
}: CustomMaterialImporterProps) {
  const [jsonDraft, setJsonDraft] = useState('');
  const [jsonName, setJsonName] = useState('');
  const [importError, setImportError] = useState('');
  const jsonInputRef = useRef<HTMLTextAreaElement>(null);

  const handleFileUpload = (file: File | undefined) => {
    if (!file) return;
    setJsonName(file.name.replace(/\.json$/i, ''));
    const reader = new FileReader();
    reader.onload = () => {
      setJsonDraft(String(reader.result ?? ''));
      setImportError('');
    };
    reader.readAsText(file);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!jsonDraft.trim()) {
      setImportError('Paste a Silent Gear 1.21.1 material JSON or choose a .json file.');
      jsonInputRef.current?.focus();
      return;
    }
    const parsed = parseCustomMaterialJson(jsonDraft, jsonName.trim() || 'custom_material');
    if (parsed.error || !parsed.material) {
      setImportError(
        parsed.error ?? 'Could not parse material JSON. Check syntax and try again.'
      );
      jsonInputRef.current?.focus();
      return;
    }
    onImport(parsed.material);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="panel panel-tight stack-md"
      style={{ marginBottom: 'var(--space-5)' }}
    >
      <div className="row-between">
        <div>
          <h2 style={{ fontSize: 'var(--text-base)' }}>Import custom material JSON</h2>
          <p className="meta-text">
            Load any Silent Gear 1.21.1 <code className="mono">silentgear_materials/*.json</code>{' '}
            file into local browser storage.
          </p>
        </div>
        <label className="btn btn-sm" style={{ cursor: 'pointer' }}>
          Choose .json file
          <input
            type="file"
            accept=".json,application/json"
            className="sr-only"
            onChange={(e) => handleFileUpload(e.target.files?.[0])}
          />
        </label>
      </div>

      <div style={{ maxWidth: 340 }}>
        <label htmlFor="custom-mat-id" className="field-label">
          Fallback ID (optional)
        </label>
        <input
          id="custom-mat-id"
          type="text"
          className="field-input"
          placeholder="mythril"
          value={jsonName}
          onChange={(e) => setJsonName(e.target.value)}
        />
      </div>

      <div>
        <label htmlFor="custom-mat-json" className="field-label">
          Material JSON
        </label>
        <textarea
          ref={jsonInputRef}
          id="custom-mat-json"
          rows={5}
          className="field-input mono"
          aria-invalid={Boolean(importError)}
          aria-describedby={importError ? 'custom-mat-error' : undefined}
          style={{ padding: 10, fontSize: 'var(--text-xs)', resize: 'vertical' }}
          placeholder={
            '{\n  "type": "silentgear:simple",\n  "display": { "color": "#FF6B2B", "name": { "text": "My Metal" } }\n}'
          }
          value={jsonDraft}
          onChange={(e) => {
            setJsonDraft(e.target.value);
            if (importError) setImportError('');
          }}
        />
      </div>

      {importError ? (
        <div id="custom-mat-error" role="alert" className="inline-error">
          {importError}
        </div>
      ) : null}

      <div className="row-end">
        <button type="button" className="btn btn-sm" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary btn-sm">
          Import material
        </button>
      </div>
    </form>
  );
}

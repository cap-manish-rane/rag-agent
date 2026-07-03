import { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { UploadCloud } from 'lucide-react';

export default function FileUpload({ onUpload, uploading }) {
  const onDrop = useCallback((acceptedFiles) => {
    if (acceptedFiles.length > 0) onUpload(acceptedFiles[0]);
  }, [onUpload]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'text/csv': ['.csv'],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'application/vnd.ms-excel': ['.xls'],
      'application/pdf': ['.pdf'],
    },
    maxFiles: 1,
    disabled: uploading,
  });

  return (
    <div {...getRootProps()} className={`dropzone${isDragActive ? ' active' : ''}`}>
      <input {...getInputProps()} />
      <span className="dropzone-icon">
        {uploading ? <div className="spinner spinner-lg" /> : <UploadCloud size={40} color="var(--color-primary)" />}
      </span>
      <div className="dropzone-text">
        {uploading ? 'Uploading & parsing...' : isDragActive ? 'Drop file here' : 'Drag & drop or click to upload'}
      </div>
      <div className="dropzone-hint">Supports CSV, Excel (.xlsx, .xls), and PDF</div>
    </div>
  );
}

import React, { useState, useRef, useEffect } from 'react';

const ALLOWED_EXTENSIONS = ['.pdf', '.png', '.jpg', '.jpeg', '.webp'];
const PROGRESS_MESSAGES = [
  'Rendering pages...',
  'Extracting text...',
  'Finalizing...',
];

export default function OCR({ apiServer }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressMsgIndex, setProgressMsgIndex] = useState(0);
  const [error, setError] = useState('');
  const [ocrResult, setOcrResult] = useState(null);
  const [activePage, setActivePage] = useState(1);
  const [toastMessage, setToastMessage] = useState('');
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!isProcessing) {
      setProgressMsgIndex(0);
      return;
    }
    const interval = setInterval(() => {
      setProgressMsgIndex((prev) => (prev + 1) % PROGRESS_MESSAGES.length);
    }, 1800);
    return () => clearInterval(interval);
  }, [isProcessing]);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 2500);
  };

  const validateFile = (file) => {
    if (!file) return false;
    const name = file.name.toLowerCase();
    const hasValidExt = ALLOWED_EXTENSIONS.some((ext) => name.endsWith(ext));
    if (!hasValidExt) {
      setError('Unsupported file type. Please upload a .pdf, .png, .jpg, .jpeg, or .webp file.');
      return false;
    }
    setError('');
    return true;
  };

  const handleFileSelect = (file) => {
    if (validateFile(file)) {
      setSelectedFile(file);
      setOcrResult(null);
      setActivePage(1);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    handleFileSelect(file);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleRunOcr = async () => {
    if (!selectedFile) return;
    setIsProcessing(true);
    setError('');
    setOcrResult(null);

    const formData = new FormData();
    formData.append('file', selectedFile);

    try {
      const response = await fetch(`${apiServer}/api/v1/ocr`, {
        method: 'POST',
        body: formData,
      });

      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error(
          `Server returned a non-JSON response (HTTP ${response.status}). If running locally, set the API Server to http://127.0.0.1:5000 in Settings.`
        );
      }

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to extract text from document.');
      }

      setOcrResult(data);
      setActivePage(1);
    } catch (err) {
      setError(err.message || 'An unexpected error occurred during OCR.');
    } finally {
      setIsProcessing(false);
    }
  };

  const currentPageText =
    ocrResult?.pages?.find((p) => p.page === activePage)?.text ??
    ocrResult?.full_text ??
    '';

  const handleCopyToClipboard = async () => {
    const textToCopy = currentPageText || ocrResult?.full_text || '';
    if (!textToCopy) return;
    try {
      await navigator.clipboard.writeText(textToCopy);
      showToast('Copied to clipboard!');
    } catch {
      showToast('Failed to copy text.');
    }
  };

  const handleDownloadTxt = () => {
    if (!ocrResult?.full_text) return;
    const blob = new Blob([ocrResult.full_text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const baseName = selectedFile?.name?.replace(/\.[^/.]+$/, '') || 'ocr_result';
    a.href = url;
    a.download = `${baseName}_ocr.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleDownloadSearchablePdf = async () => {
    if (!selectedFile) return;
    setIsDownloadingPdf(true);
    setError('');

    const formData = new FormData();
    formData.append('file', selectedFile);

    try {
      const response = await fetch(`${apiServer}/api/v1/ocr?format=pdf`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to generate searchable PDF.');
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const baseName = selectedFile?.name?.replace(/\.[^/.]+$/, '') || 'ocr_searchable';
      a.href = url;
      a.download = `${baseName}_searchable.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message || 'Failed to download searchable PDF.');
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-on-surface text-surface dark:bg-slate-800 dark:text-white px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2 text-sm font-medium">
          <span className="material-symbols-outlined text-base text-green-400">check_circle</span>
          {toastMessage}
        </div>
      )}

      {/* Dropzone */}
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => fileInputRef.current?.click()}
        className={`cursor-pointer rounded-3xl border-2 border-dashed p-12 text-center transition-all ${
          isDragging
            ? 'border-primary bg-primary/5 dark:bg-primary/10'
            : 'border-outline-variant/40 dark:border-slate-700 bg-surface-container-lowest dark:bg-slate-900 hover:border-primary/50'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.png,.jpg,.jpeg,.webp"
          className="hidden"
          onChange={(e) => handleFileSelect(e.target.files?.[0])}
        />
        <div className="flex flex-col items-center gap-4">
          <div className="w-20 h-20 rounded-full bg-primary/10 dark:bg-primary/20 text-primary flex items-center justify-center">
            <span className="material-symbols-outlined text-4xl">cloud_upload</span>
          </div>
          <div className="space-y-1.5">
            <h3 className="font-headline-sm text-2xl font-bold text-on-surface dark:text-gray-100">
              OCR Scanner
            </h3>
            <p className="text-sm text-on-surface-variant dark:text-gray-400">
              {selectedFile
                ? `Selected: ${selectedFile.name}`
                : 'Select a scanned PDF or image to extract editable text with zero data retention.'}
            </p>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              fileInputRef.current?.click();
            }}
            className="mt-2 px-7 py-3 rounded-xl bg-primary text-on-primary font-semibold text-sm shadow-sm hover:opacity-95 transition"
          >
            Choose File
          </button>
          <p className="text-xs font-medium tracking-widest uppercase text-on-surface-variant/80 dark:text-gray-400">
            OR DRAG FILES HERE
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 px-4 py-3 text-sm text-red-700 dark:text-red-300 flex items-center gap-2">
          <span className="material-symbols-outlined text-lg">error</span>
          <span>{error}</span>
        </div>
      )}

      {/* Action Button */}
      {selectedFile && (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="text-sm text-on-surface-variant dark:text-gray-400">
            Ready: <span className="font-medium text-on-surface dark:text-gray-200">{selectedFile.name}</span>{' '}
            ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
          </div>
          <button
            type="button"
            onClick={handleRunOcr}
            disabled={isProcessing}
            className="px-6 py-2.5 rounded-xl bg-primary text-on-primary font-medium text-sm shadow-sm hover:opacity-95 disabled:opacity-60 flex items-center gap-2 transition"
          >
            <span className="material-symbols-outlined text-lg">
              {isProcessing ? 'hourglass_top' : 'text_snippet'}
            </span>
            {isProcessing ? PROGRESS_MESSAGES[progressMsgIndex] : 'Extract Text (OCR)'}
          </button>
        </div>
      )}

      {/* Loading Indicator */}
      {isProcessing && (
        <div className="rounded-2xl border border-outline-variant/40 dark:border-slate-700 bg-surface-container-lowest dark:bg-slate-900 p-6 flex items-center gap-4">
          <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
          <div>
            <p className="font-medium text-on-surface dark:text-gray-100">
              {PROGRESS_MESSAGES[progressMsgIndex]}
            </p>
            <p className="text-xs text-on-surface-variant dark:text-gray-400">
              Processing in-memory with zero disk persistence.
            </p>
          </div>
        </div>
      )}

      {/* Results Split / Preview Pane */}
      {ocrResult && (
        <div className="rounded-2xl border border-outline-variant/40 dark:border-slate-700 bg-surface-container-lowest dark:bg-slate-900 overflow-hidden shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-outline-variant/30 dark:border-slate-700 bg-surface-container-low dark:bg-slate-800/60">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-semibold text-on-surface dark:text-gray-100">
                Extracted Text ({ocrResult.total_pages} {ocrResult.total_pages === 1 ? 'page' : 'pages'})
              </span>
              {ocrResult.pages?.length > 1 && (
                <div className="flex items-center gap-1 ml-2 flex-wrap">
                  {ocrResult.pages.map((p) => (
                    <button
                      key={p.page}
                      type="button"
                      onClick={() => setActivePage(p.page)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium transition ${
                        activePage === p.page
                          ? 'bg-primary text-on-primary'
                          : 'bg-surface-container dark:bg-slate-700 text-on-surface-variant dark:text-gray-300 hover:bg-surface-container-high'
                      }`}
                    >
                      Page {p.page}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={handleCopyToClipboard}
                className="px-3 py-1.5 rounded-lg border border-outline-variant/50 dark:border-slate-600 text-xs font-medium text-on-surface dark:text-gray-200 hover:bg-surface-container dark:hover:bg-slate-700 flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-sm">content_copy</span>
                Copy to Clipboard
              </button>
              <button
                type="button"
                onClick={handleDownloadTxt}
                className="px-3 py-1.5 rounded-lg border border-outline-variant/50 dark:border-slate-600 text-xs font-medium text-on-surface dark:text-gray-200 hover:bg-surface-container dark:hover:bg-slate-700 flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-sm">download</span>
                Download as .txt
              </button>
              <button
                type="button"
                onClick={handleDownloadSearchablePdf}
                disabled={isDownloadingPdf}
                className="px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-medium hover:opacity-95 disabled:opacity-60 flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-sm">picture_as_pdf</span>
                {isDownloadingPdf ? 'Generating PDF...' : 'Download Searchable PDF'}
              </button>
            </div>
          </div>

          <div className="p-5">
            <textarea
              readOnly
              value={currentPageText || 'No text detected on this page.'}
              rows={14}
              className="w-full rounded-xl border border-outline-variant/30 dark:border-slate-700 bg-surface dark:bg-slate-950 p-4 text-sm font-mono text-on-surface dark:text-gray-200 focus:outline-none resize-y"
            />
          </div>
        </div>
      )}
    </div>
  );
}

/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';
import { useState, useRef } from 'react';
import { read, utils } from 'xlsx';

export function UploadZone({ onUploadComplete }: { onUploadComplete: () => void }) {
  const [isDragActive, setIsDragActive] = useState(false);
  const [preview, setPreview] = useState<any[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFile = async (file: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const data = e.target?.result;
        const workbook = read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const rows: any[] = utils.sheet_to_json(workbook.Sheets[sheetName]);
        
        const validRows = [];
        const currentErrors = [];
        for (const row of rows) {
          if (!row.college_id || !row.name || !row.section || !row.batch) {
             currentErrors.push(`Row missing required fields for ${row.name || 'unknown'}`);
             continue;
          }
          if (String(row.college_id).length !== 12) {
             currentErrors.push(`Invalid ID length for ${row.name}`);
             continue;
          }
          validRows.push({
            college_id: String(row.college_id),
            name: row.name,
            email: row.email || null,
            section: row.section,
            batch: row.batch
          });
        }
        
        setPreview(validRows);
        setErrors(currentErrors);
      } catch {
        setErrors(['Failed to parse file. Please upload a valid CSV or Excel file.']);
      }
    };
    reader.readAsBinaryString(file);
  };

  const handleUpload = async () => {
    if (preview.length === 0) return;
    setLoading(true);
    setResult('');
    try {
      const res = await fetch('/api/students/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ students: preview })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');

      setResult(`${data.inserted} successfully added/updated.`);
      if (data.skipReasons && data.skipReasons.length > 0) {
        setErrors(data.skipReasons);
      } else {
        setErrors([]);
      }
      setPreview([]);
      onUploadComplete();
    } catch (err: any) {
      setErrors([err.message || 'Unknown error occurred']);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full">
      {preview.length === 0 ? (
        <div 
          onClick={() => fileInputRef.current?.click()}
          onDragOver={e => { e.preventDefault(); setIsDragActive(true); }}
          onDragLeave={() => setIsDragActive(false)}
          onDrop={e => {
            e.preventDefault();
            setIsDragActive(false);
            if (e.dataTransfer.files && e.dataTransfer.files[0]) {
              processFile(e.dataTransfer.files[0]);
            }
          }}
          className={`border-2 border-dashed rounded-2xl p-10 flex flex-col items-center justify-center cursor-pointer transition-colors
            ${isDragActive ? 'border-black bg-gray-50' : 'border-gray-200 hover:border-black/30 bg-white/50 backdrop-blur-sm'}`}
        >
          <input type="file" hidden accept=".csv, .xlsx" ref={fileInputRef} onChange={e => {
            if (e.target.files && e.target.files[0]) processFile(e.target.files[0]);
            if (fileInputRef.current) fileInputRef.current.value = '';
          }} />
          <p className="text-sm font-medium text-gray-800">Drag & drop CSV/Excel here, or click to select</p>
          <p className="text-[10px] uppercase font-bold tracking-widest text-gray-400 mt-3 text-center">Required columns: college_id, name, email, section, batch</p>
        </div>
      ) : (
        <div className="border border-gray-200 rounded-2xl p-6 bg-white shadow-sm transition-all duration-300">
           <div className="flex justify-between items-center mb-6">
             <h3 className="text-sm font-semibold">Preview <span className="text-gray-400 font-normal">({preview.length} rows)</span></h3>
             <button onClick={() => { setPreview([]); setErrors([]); setResult(''); }} className="text-[10px] text-gray-500 hover:text-black uppercase font-bold tracking-widest transition-colors bg-gray-100 hover:bg-gray-200 px-3 py-1.5 rounded">Cancel</button>
           </div>
           
           <div className="overflow-x-auto border border-gray-100 rounded-xl mb-6">
             <table className="w-full text-left text-sm">
               <thead className="bg-gray-50/80 text-[10px] uppercase tracking-widest font-bold text-gray-400">
                 <tr>
                   <th className="px-5 py-4 border-b">College ID</th>
                   <th className="px-5 py-4 border-b">Name</th>
                   <th className="px-5 py-4 border-b">Sec / Batch</th>
                 </tr>
               </thead>
               <tbody className="divide-y divide-gray-100 text-black">
                 {preview.slice(0, 5).map((r, i) => (
                   <tr key={i} className="hover:bg-gray-50/50 transition-colors">
                     <td className="px-5 py-4 font-mono text-[11px] text-gray-500 bg-gray-50 border-r">{r.college_id}</td>
                     <td className="px-5 py-4 font-medium truncate max-w-[150px]">{r.name}</td>
                     <td className="px-5 py-4 text-xs font-medium text-gray-600">
                       <span className="bg-gray-100 px-2 py-0.5 rounded border mr-2">{r.section}</span>
                       <span className="bg-gray-100 px-2 py-0.5 rounded border">{r.batch}</span>
                     </td>
                   </tr>
                 ))}
               </tbody>
             </table>
             {preview.length > 5 && <p className="text-[11px] text-center p-4 text-gray-500 font-medium bg-gray-50 border-t">...and {preview.length - 5} more rows</p>}
           </div>

           <button 
             onClick={handleUpload} 
             disabled={loading}
             className="w-full bg-black text-white py-3.5 rounded-xl text-sm font-semibold hover:bg-gray-800 disabled:opacity-50 transition-colors shadow-md"
           >
             {loading ? 'Uploading & Processing...' : 'Confirm & Upload Roster'}
           </button>
        </div>
      )}

      {result && (
        <div className="mt-6 p-4 bg-[#DCFCE7] border border-[#22C55E]/30 text-[#16A34A] rounded-xl text-sm font-medium text-center shadow-sm max-w-2xl mx-auto w-full">
          {result}
        </div>
      )}

      {errors.length > 0 && (
        <div className="mt-4 p-4 bg-[#FFE5E5] text-[#EF4444] rounded-xl text-[11px] border border-[#EF4444]/20 flex flex-col gap-1.5 max-h-48 overflow-y-auto w-full max-w-2xl mx-auto shadow-sm">
           <p className="font-bold uppercase tracking-widest text-[9px] mb-1">Upload Errors / Skipped Rows</p>
          {errors.map((e, i) => <p key={i}>• {e}</p>)}
        </div>
      )}
    </div>
  );
}

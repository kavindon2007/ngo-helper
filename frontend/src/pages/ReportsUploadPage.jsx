import { useState, useCallback, useEffect } from 'react'
import {
  Upload, FileText, CheckCircle, AlertTriangle, Loader2,
  Trash2, Eye, Brain, Clock, X, File, Image, ArrowUpRight,
  Mic, Square, Volume2
} from 'lucide-react'
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage'
import { storage } from '@/services/firebase'
import { reportsService } from '@/services/firestore'
import { backendReportsService } from '@/services/api'
import { PageHeader, SeverityBadge, LoadingSpinner } from '@/components/ui'
import { AIChatWidget } from '@/components/ai/AIChatWidget'
import { formatDate, formatRelativeTime } from '@/lib/utils'
import { cn } from '@/lib/utils'



const FILE_ICONS = {
  pdf: <FileText className="w-5 h-5 text-crisis-red" />,
  xlsx: <FileText className="w-5 h-5 text-crisis-green" />,
  csv: <FileText className="w-5 h-5 text-amber-400" />,
  zip: <File className="w-5 h-5 text-slate-400" />,
  png: <Image className="w-5 h-5 text-crisis-teal" />,
  jpg: <Image className="w-5 h-5 text-crisis-teal" />,
}

const STATUS_MAP = {
  uploaded: { label: 'Uploaded', class: 'status-inactive' },
  processing: { label: 'AI Processing…', class: 'status-warning' },
  analysed: { label: 'AI Analysed', class: 'status-stable' },
  failed: { label: 'Failed', class: 'status-critical' },
}

export default function ReportsUploadPage() {
  const [reports, setReports] = useState([])
  const [dragging, setDragging] = useState(false)
  const [uploads, setUploads] = useState([]) // {file, progress, status}
  const [selectedReport, setSelectedReport] = useState(null)
  const [error, setError] = useState(null)

  const [isRecording, setIsRecording] = useState(false)
  const [mediaRecorder, setMediaRecorder] = useState(null)
  const [recordingTime, setRecordingTime] = useState(0)
  const [recordingInterval, setRecordingInterval] = useState(null)
  const [isTranscribing, setIsTranscribing] = useState(false)
  const [languageHint, setLanguageHint] = useState('Tamil')
  const [voiceReportResult, setVoiceReportResult] = useState(null)

  useEffect(() => {
    async function fetchReports() {
      try {
        const data = await backendReportsService.getAll()
        setReports(data || [])
        setError(null)
      } catch (err) {
        setError("Failed to load data. Check backend connection.")
      }
    }
    fetchReports()
  }, [])

  function getFileIcon(name) {
    const ext = name.split('.').pop()?.toLowerCase()
    return FILE_ICONS[ext] || <File className="w-5 h-5 text-slate-400" />
  }

  async function handleFiles(files) {
    const fileArray = Array.from(files)
    const newUploads = fileArray.map(f => ({ file: f, progress: 0, status: 'uploading', id: Math.random().toString(36).substr(2,9) }))
    setUploads(prev => [...prev, ...newUploads])

    for (const upload of newUploads) {
      try {
        const storageRef = ref(storage, `reports/${Date.now()}_${upload.file.name}`)
        const task = uploadBytesResumable(storageRef, upload.file)

        task.on('state_changed',
          snap => {
            const pct = Math.round((snap.bytesTransferred / snap.totalBytes) * 100)
            setUploads(prev => prev.map(u => u.id === upload.id ? { ...u, progress: pct } : u))
          },
          (err) => {
            setUploads(prev => prev.map(u => u.id === upload.id ? { ...u, status: 'error' } : u))
          },
          async () => {
            const url = await getDownloadURL(task.snapshot.ref)
            const isVoice = upload.file.name.includes('VoiceReport_')
            const docId = await reportsService.create({
              name: upload.file.name,
              url,
              size: `${(upload.file.size / 1024 / 1024).toFixed(1)} MB`,
              status: isVoice ? 'processing' : 'uploaded',
              zone: 'All Zones',
              type: isVoice ? 'voice' : 'document'
            })
            setUploads(prev => prev.map(u => u.id === upload.id ? { ...u, status: 'done' } : u))
            
            const newDoc = {
              id: docId,
              name: upload.file.name,
              uploadedBy: 'You',
              zone: 'All Zones',
              size: `${(upload.file.size / 1024 / 1024).toFixed(1)} MB`,
              createdAt: new Date(),
              status: isVoice ? 'processing' : 'uploaded',
              aiSummary: null,
            }
            setReports(prev => [newDoc, ...prev])

            if (isVoice) {
              try {
                const analysisResult = await backendReportsService.analyse(docId)
                // Fake a data refresh on frontend to show updated results
                setReports(prev => prev.map(r => r.id === docId ? { 
                  ...r, 
                  status: 'analysed',
                  aiSummary: analysisResult.analysis?.need || 'Voice recording analyzed successfully'
                } : r))
              } catch (e) {
                console.error("Voice analysis failed", e)
                setReports(prev => prev.map(r => r.id === docId ? { ...r, status: 'failed' } : r))
              }
            }
          }
        )
      } catch (err) {
        // Demo mode — add as mock upload if Firebase not configured
        setUploads(prev => prev.map(u => u.id === upload.id ? { ...u, progress: 100, status: 'done' } : u))
        setReports(prev => [{
          id: upload.id,
          name: upload.file.name,
          uploadedBy: 'You',
          zone: 'All Zones',
          size: `${(upload.file.size / 1024 / 1024).toFixed(1)} MB`,
          createdAt: new Date(),
          status: 'uploaded',
          aiSummary: null,
        }, ...prev])
      }
    }
  }


  const loadDemoRecording = async () => {
      setIsTranscribing(true)
      try {
          const response = await fetch('/sample_reports/sample_tamil.wav')
          const blob = await response.blob()
          const file = new File([blob], "VoiceReport_Demo.wav", { type: 'audio/wav' })
          const formData = new FormData()
          formData.append('file', file)
          formData.append('language_hint', languageHint)
          const res = await backendReportsService.uploadVoiceReport(formData)
          setVoiceReportResult(res.report)
          setReports(prev => [res.report, ...prev].filter((v,i,a)=>a.findIndex(t=>t.id===v.id)===i))
      } catch(err) {
          setError("Demo failed to load or analyse.")
      } finally {
          setIsTranscribing(false)
      }
  }

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const recorder = new MediaRecorder(stream, { mimeType: 'audio/webm' })
      const chunks = []
      
      recorder.ondataavailable = e => {
        if (e.data.size > 0) chunks.push(e.data)
      }
      
      recorder.onstop = async () => {
        const blob = new Blob(chunks, { type: 'audio/webm' })
        const file = new File([blob], `VoiceReport_${new Date().toISOString().replace(/[:.]/g,'-')}.webm`, { type: 'audio/webm' })
        stream.getTracks().forEach(track => track.stop())
        
        setIsTranscribing(true)
        try {
          const formData = new FormData()
          formData.append('file', file)
          formData.append('language_hint', languageHint)
          const res = await backendReportsService.uploadVoiceReport(formData)
          setVoiceReportResult(res.report)
          setReports(prev => [res.report, ...prev].filter((v,i,a)=>a.findIndex(t=>t.id===v.id)===i))
        } catch (err) {
          setError("Voice analysis failed")
        } finally {
          setIsTranscribing(false)
        }
      }
      
      recorder.start()
      setMediaRecorder(recorder)
      setIsRecording(true)
      setRecordingTime(0)
      
      const interval = setInterval(() => {
        setRecordingTime(prev => prev + 1)
      }, 1000)
      setRecordingInterval(interval)
    } catch (err) {
      console.error('Mic access denied:', err)
      alert('Microphone access is required for Voice-to-Report.')
    }
  }

  const stopRecording = () => {
    if (mediaRecorder && isRecording) {
      mediaRecorder.stop()
      setIsRecording(false)
      clearInterval(recordingInterval)
    }
  }

  const onDrop = useCallback(e => {
    e.preventDefault()
    setDragging(false)
    handleFiles(e.dataTransfer.files)
  }, [])

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Reports Upload"
        subtitle="Upload field reports, assessments, and data files for AI analysis"
      />

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl mb-6 flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-red-400" />
          {error}
        </div>
      )}

      <div className="grid lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 space-y-5">

          {voiceReportResult && (
            <div className="glass-card border border-amber-500/30 bg-amber-500/5 mb-6 animate-fade-in">
              <div className="flex items-center justify-between p-4 border-b border-white/10">
                <h3 className="text-amber-400 font-semibold flex items-center gap-2 text-sm">
                  <Brain className="w-4 h-4" /> AI Extracted Report
                </h3>
              </div>
              <div className="p-5 grid md:grid-cols-2 gap-6">
                <div>
                  <h4 className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold mb-2">Original Transcription</h4>
                  <p className="text-sm text-slate-200 bg-black/20 p-3 rounded-lg border border-white/5 whitespace-pre-wrap">{voiceReportResult.transcription}</p>
                  
                  {voiceReportResult.translation && (
                      <div className="mt-4">
                          <h4 className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold mb-2">English Translation</h4>
                          <p className="text-sm text-slate-200 bg-black/20 p-3 rounded-lg border border-white/5 whitespace-pre-wrap">{voiceReportResult.translation}</p>
                      </div>
                  )}
                </div>
                <div className="space-y-4">
                  <h4 className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold mb-2">Structured Data</h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-white/5 p-3 rounded-lg border border-white/10">
                      <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">Needs</div>
                      <div className="text-sm font-medium text-amber-400">{voiceReportResult.need || 'Unknown'}</div>
                    </div>
                    <div className="bg-white/5 p-3 rounded-lg border border-white/10">
                      <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">Location</div>
                      <div className="text-sm font-medium text-white">{voiceReportResult.location || 'Unknown'}</div>
                    </div>
                    <div className="bg-white/5 p-3 rounded-lg border border-white/10">
                      <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">People Affected</div>
                      <div className="text-sm font-medium text-white">{voiceReportResult.population || 'Unknown'}</div>
                    </div>
                    <div className="bg-white/5 p-3 rounded-lg border border-white/10">
                      <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">Urgency</div>
                      <div className="text-sm font-medium text-crisis-red">{voiceReportResult.ai_urgency || 'Unknown'} / 10</div>
                    </div>
                  </div>
                  
                  <div className="pt-4 flex justify-end gap-3 mt-4 border-t border-white/10">
                    <button className="btn-secondary px-4 py-2 text-xs" onClick={() => setVoiceReportResult(null)}>Edit Later</button>
                    <button className="btn-primary px-4 py-2 text-xs" onClick={() => setVoiceReportResult(null)}>Confirm & Clear</button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Drop zone */}

          <div
            id="report-dropzone"
            onDragOver={e => { e.preventDefault(); setDragging(true) }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            className={cn(
              'border-2 border-dashed rounded-xl p-10 text-center transition-all duration-300 cursor-pointer',
              dragging
                ? 'border-amber-400 bg-amber-500/10 scale-[1.01]'
                : 'border-white/20 hover:border-white/40 hover:bg-white/[0.03]'
            )}
            onClick={() => document.getElementById('report-file-input').click()}
          >
            <input
              id="report-file-input"
              type="file"
              multiple
              className="hidden"
              accept=".pdf,.xlsx,.xls,.csv,.docx,.doc,.zip,.jpg,.jpeg,.png"
              onChange={e => handleFiles(e.target.files)}
            />
            <div className={cn('w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 transition-colors', dragging ? 'bg-amber-500/20' : 'bg-white/5')}>
              <Upload className={cn('w-8 h-8 transition-colors', dragging ? 'text-amber-400' : 'text-slate-400')} />
            </div>
            <h3 className="text-slate-200 font-semibold mb-1">
              {dragging ? 'Release to upload' : 'Drag & drop files here'}
            </h3>
            <p className="text-slate-500 text-sm">or click to browse files</p>
            <p className="text-slate-600 text-xs mt-3">Supports PDF, Excel, CSV, DOC, ZIP, Images · Max 100MB per file</p>
          </div>

          {/* Voice to Report Widget */}
          <div className="glass-card p-6 border border-crisis-teal/20 bg-crisis-teal/5">
            <div className="flex items-center justify-between">
              <div className="flex gap-4 items-center">
                <div className={cn('w-12 h-12 rounded-full flex items-center justify-center transition-colors', isRecording ? 'bg-crisis-red/20 animate-pulse' : 'bg-crisis-teal/10')}>
                  <Mic className={cn('w-6 h-6', isRecording ? 'text-crisis-red' : 'text-crisis-teal')} />
                </div>
                <div>
                  <h3 className="text-slate-200 font-semibold mb-1 flex items-center gap-2">
                    Voice-to-Report
                    <span className="text-[10px] font-bold tracking-wider py-0.5 px-2 bg-amber-500/20 text-amber-400 rounded-full border border-amber-500/30">AI EXTRACT</span>
                  </h3>
                  <p className="text-slate-400 text-xs text-balance mb-2">
                    Record your field updates directly in Tamil, Hindi, Telugu, or English.
                  </p>
                  <div className="flex items-center gap-3">
                    <select 
                      value={languageHint} 
                      onChange={e => setLanguageHint(e.target.value)}
                      className="bg-navy-900 border border-white/10 text-slate-200 text-xs rounded-lg px-2 py-1 outline-none focus:border-crisis-teal"
                    >
                      <option value="Tamil">Tamil</option>
                      <option value="Hindi">Hindi</option>
                      <option value="Telugu">Telugu</option>
                      <option value="English">English</option>
                    </select>
                    <button onClick={loadDemoRecording} disabled={isTranscribing} className="text-xs text-crisis-teal hover:text-crisis-teal/80 flex items-center gap-1">
                      <File className="w-3 h-3" /> Load sample Tamil report
                    </button>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-4">
                {isRecording && (
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-crisis-red animate-pulse" />
                    <span className="text-crisis-red font-mono font-medium tracking-wider">
                      {Math.floor(recordingTime / 60).toString().padStart(2, '0')}:{ (recordingTime % 60).toString().padStart(2, '0') }
                    </span>
                  </div>
                )}
                {isTranscribing ? (
                  <div className="flex items-center gap-2 text-amber-400 font-medium text-sm">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Transcribing in {languageHint}...
                  </div>
                ) : isRecording ? (
                  <button onClick={stopRecording} className="btn-danger w-[120px] justify-center px-4 py-2 text-sm shadow-glow-red">
                    <Square className="w-4 h-4 mr-2" /> Stop & Process
                  </button>
                ) : (
                  <button onClick={startRecording} className="btn-primary w-[120px] justify-center px-4 py-2 text-sm bg-crisis-teal hover:bg-crisis-teal/90 text-navy-950 font-semibold shadow-glow-teal border border-crisis-teal/50">
                    <Mic className="w-4 h-4 mr-2" /> Record Field Report
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Active uploads */}
          {uploads.filter(u => u.status !== 'done').map(upload => (
            <div key={upload.id} className="glass-card p-4">
              <div className="flex items-center gap-3 mb-2">
                {getFileIcon(upload.file.name)}
                <span className="text-sm text-slate-200 flex-1 truncate">{upload.file.name}</span>
                {upload.status === 'uploading' && <Loader2 className="w-4 h-4 text-amber-400 animate-spin" />}
                {upload.status === 'error' && <AlertTriangle className="w-4 h-4 text-crisis-red" />}
              </div>
              {upload.status === 'uploading' && (
                <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-500 rounded-full transition-all duration-300"
                    style={{ width: `${upload.progress}%` }}
                  />
                </div>
              )}
              {upload.status === 'error' && (
                <p className="text-xs text-crisis-red">Upload failed. Check Firebase Storage configuration.</p>
              )}
            </div>
          ))}

          {/* Report list */}
          <div className="glass-card">
            <div className="p-4 border-b border-white/8">
              <h3 className="section-title text-sm">Recent Reports</h3>
            </div>
            <div className="divide-y divide-white/[0.06]">
              {reports.map(report => (
                <div
                  key={report.id}
                  id={`report-item-${report.id}`}
                  className={cn(
                    'flex items-center gap-3 p-4 cursor-pointer transition-colors',
                    selectedReport?.id === report.id ? 'bg-amber-500/5' : 'hover:bg-white/[0.03]'
                  )}
                  onClick={() => setSelectedReport(report)}
                >
                  {getFileIcon(report.name)}
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-slate-200 truncate">{report.name}</div>
                    <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-2">
                      <span>{report.uploadedBy}</span>
                      <span>·</span>
                      <span>{report.size}</span>
                      <span>·</span>
                      <Clock className="w-2.5 h-2.5" />
                      <span>{formatRelativeTime(report.createdAt)}</span>
                    </div>
                  </div>
                  <div className={STATUS_MAP[report.status]?.class || 'status-inactive'}>
                    <span className="w-1.5 h-1.5 rounded-full bg-current" />
                    {STATUS_MAP[report.status]?.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* AI report detail panel */}
        <div className="lg:col-span-2">
          {selectedReport ? (
            <div className="glass-card sticky top-6 animate-fade-in">
              <div className="flex items-center justify-between p-4 border-b border-white/8">
                <h3 className="font-semibold text-white text-sm">Report Details</h3>
                <button onClick={() => setSelectedReport(null)} className="text-slate-500 hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-5 space-y-4">
                <div className="flex items-start gap-3">
                  {getFileIcon(selectedReport.name)}
                  <div>
                    <div className="font-medium text-slate-100 text-sm leading-snug">{selectedReport.name}</div>
                    <div className="text-xs text-slate-500 mt-1">{selectedReport.size}</div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-sm">
                  {[
                    { label: 'Uploaded By', value: selectedReport.uploadedBy },
                    { label: 'Zone', value: selectedReport.zone },
                    { label: 'Date', value: formatDate(selectedReport.createdAt) },
                    { label: 'Status', value: STATUS_MAP[selectedReport.status]?.label },
                  ].map(d => (
                    <div key={d.label}>
                      <div className="text-xs text-slate-500 mb-0.5">{d.label}</div>
                      <div className="text-slate-200">{d.value}</div>
                    </div>
                  ))}
                </div>

                {selectedReport.aiSummary ? (
                  <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4">
                    <div className="flex items-center gap-2 mb-2 text-amber-400 text-xs font-semibold">
                      <Brain className="w-3.5 h-3.5" /> AI Analysis Summary
                    </div>
                    <p className="text-slate-300 text-sm leading-relaxed">{selectedReport.aiSummary}</p>
                  </div>
                ) : (
                  <div className="bg-white/5 rounded-xl p-4 text-center">
                    <Brain className="w-6 h-6 text-slate-500 mx-auto mb-2" />
                    <p className="text-xs text-slate-500">
                      {selectedReport.status === 'processing' ? 'AI is analysing this report…' : 'Trigger AI analysis to extract insights'}
                    </p>
                    {selectedReport.status !== 'processing' && (
                      <button 
                        id={`report-analyse-${selectedReport.id}`} 
                        className="btn-primary text-xs px-4 py-1.5 mt-3"
                        onClick={async () => {
                           if (selectedReport.name.includes('VoiceReport_')) {
                               setSelectedReport({...selectedReport, status: 'processing'})
                               try {
                                  const result = await backendReportsService.analyse(selectedReport.id)
                                  setSelectedReport({...selectedReport, status: 'analysed', aiSummary: result.analysis.need})
                                  setReports(prev => prev.map(r => r.id === selectedReport.id ? {...r, status: 'analysed', aiSummary: result.analysis.need} : r))
                               } catch (err) {
                                  setSelectedReport({...selectedReport, status: 'failed'})
                               }
                           }
                        }}
                      >
                        <Brain className="w-3.5 h-3.5" /> Analyse with AI
                      </button>
                    )}
                  </div>
                )}

                <div className="flex gap-2">
                  <button id={`report-view-${selectedReport.id}`} className="btn-secondary text-xs flex-1 py-2">
                    <Eye className="w-3.5 h-3.5" /> View
                  </button>
                  <button id={`report-delete-${selectedReport.id}`} className="btn-danger text-xs py-2 px-3">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="glass-card flex items-center justify-center min-h-[300px]">
              <div className="text-center">
                <FileText className="w-8 h-8 text-slate-500 mx-auto mb-3" />
                <p className="text-sm text-slate-400">Select a report to view details and AI analysis</p>
              </div>
            </div>
          )}
        </div>
      </div>

      <AIChatWidget />
    </div>
  )
}

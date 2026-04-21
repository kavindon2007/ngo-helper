import re

with open("frontend/src/pages/ReportsUploadPage.jsx", "r") as f:
    content = f.read()

# 1. State
state_old = """  const [recordingInterval, setRecordingInterval] = useState(null)"""
state_new = """  const [recordingInterval, setRecordingInterval] = useState(null)
  const [isTranscribing, setIsTranscribing] = useState(false)
  const [languageHint, setLanguageHint] = useState('Tamil')
  const [voiceReportResult, setVoiceReportResult] = useState(null)"""
content = content.replace(state_old, state_new)

# 2. Add loadDemoRecording before startRecording
demo_func = """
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

  const startRecording = async () => {"""
content = content.replace("  const startRecording = async () => {", demo_func)

# 3. Update reporter.onstop
onstop_old = """      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/webm' })
        const file = new File([blob], `VoiceReport_${new Date().toISOString().replace(/[:.]/g,'-')}.webm`, { type: 'audio/webm' })
        handleFiles([file])
        stream.getTracks().forEach(track => track.stop())
      }"""
onstop_new = """      recorder.onstop = async () => {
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
      }"""
content = content.replace(onstop_old, onstop_new)

# 4. Update Voice-to-Report text & dropdown
vtr_old = """                <div>
                  <h3 className="text-slate-200 font-semibold mb-1 flex items-center gap-2">
                    Voice-to-Report
                    <span className="text-[10px] font-bold tracking-wider py-0.5 px-2 bg-amber-500/20 text-amber-400 rounded-full border border-amber-500/30">AI EXTRACT</span>
                  </h3>
                  <p className="text-slate-400 text-xs text-balance">
                    Record your field updates directly in Tamil, Hindi, or English. Gemini 2.0 automatically translates and structures the alert into JSON.
                  </p>
                </div>"""
vtr_new = """                <div>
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
                </div>"""
content = content.replace(vtr_old, vtr_new)

# 5. Update right side buttons
right_old = """              <div className="flex items-center gap-4">
                {isRecording && (
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-crisis-red animate-pulse" />
                    <span className="text-crisis-red font-mono font-medium tracking-wider">
                      {Math.floor(recordingTime / 60).toString().padStart(2, '0')}:{ (recordingTime % 60).toString().padStart(2, '0') }
                    </span>
                  </div>
                )}
                {isRecording ? (
                  <button onClick={stopRecording} className="btn-danger w-[120px] justify-center px-4 py-2 text-sm shadow-glow-red">
                    <Square className="w-4 h-4 mr-2" /> Stop & Process
                  </button>
                ) : (
                  <button onClick={startRecording} className="btn-primary w-[120px] justify-center px-4 py-2 text-sm bg-crisis-teal hover:bg-crisis-teal/90 text-navy-950 font-semibold shadow-glow-teal border border-crisis-teal/50">
                    <Mic className="w-4 h-4 mr-2" /> Record Field Report
                  </button>
                )}
              </div>"""
right_new = """              <div className="flex items-center gap-4">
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
              </div>"""
content = content.replace(right_old, right_new)

# 6. Add result display panel
result_panel = """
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
"""
content = content.replace("          {/* Drop zone */}", result_panel)

with open("frontend/src/pages/ReportsUploadPage.jsx", "w") as f:
    f.write(content)


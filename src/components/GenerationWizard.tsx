import React, { useState, useEffect } from "react";
import { Student, PromptTemplate } from "../types";
import { 
  FileText, Sparkles, FileUp, ShieldAlert, BadgeCheck, 
  RefreshCw, Copy, Check, Printer, Send, Edit, HelpCircle, ArrowRight
} from "lucide-react";
import { DEFAULT_PROMPT_TEMPLATES, CATEGORIES } from "../data/templates";

interface GenerationWizardProps {
  student: Student;
  templates: PromptTemplate[];
  onUpdateStudent: (id: string, updates: Partial<Student>) => void;
  onSavePromptAsTemplate: (title: string, category: string, promptText: string) => void;
}

export default function GenerationWizard({
  student,
  templates,
  onUpdateStudent,
  onSavePromptAsTemplate
}: GenerationWizardProps) {
  const [activeStep, setActiveStep] = useState<number>(1);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loadingMsg, setLoadingMsg] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string>("");
  
  // Local active states
  const [descInput, setDescInput] = useState<string>(student.activityDescription || "");
  const [customPromptVal, setCustomPromptVal] = useState<string>(student.customPrompt || "");
  const [editorText, setEditorText] = useState<string>(student.generatedRecord || "");

  // UI state variables
  const [saveTplTitle, setSaveTplTitle] = useState<string>("");
  const [isSavingTpl, setIsSavingTpl] = useState<boolean>(false);
  const [isCopied, setIsCopied] = useState<boolean>(false);
  const [refineInstruction, setRefineInstruction] = useState<string>("");
  const [isRefining, setIsRefining] = useState<boolean>(false);

  // Sync state with selected student changes
  useEffect(() => {
    setDescInput(student.activityDescription || "");
    setCustomPromptVal(student.customPrompt || "");
    setEditorText(student.generatedRecord || "");
    
    // Auto restore appropriate step based on progress
    if (student.generatedRecord) {
      setActiveStep(4);
    } else if (student.customPrompt) {
      setActiveStep(2);
    } else {
      setActiveStep(1);
    }
    setErrorMsg("");
  }, [student.id]);

  // Handle Textarea Sync back to upper state state
  const handleDescBlur = () => {
    onUpdateStudent(student.id, { activityDescription: descInput });
  };

  const handlePromptBlur = (val: string) => {
    onUpdateStudent(student.id, { customPrompt: val });
  };

  const handleEditorBlur = (val: string) => {
    onUpdateStudent(student.id, { generatedRecord: val });
  };

  // Step 1: AI Prompt Generation call
  const handleGeneratePromptDraft = async () => {
    if (!descInput.trim()) {
      setErrorMsg("학생 활동에 대한 기본 설명을 구체적으로 작성해 주세요.");
      return;
    }
    
    setIsLoading(true);
    setLoadingMsg("AI가 설명서를 분석하고, 맞춤형 가이드 프롬프트를 만드는 중...");
    setErrorMsg("");

    try {
      const response = await fetch("/api/gemini/generate-prompt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: student.category,
          description: descInput,
          pdfBase64: student.pdfBase64
        })
      });

      const data = await response.json();
      
      if (response.ok && data.prompt) {
        setCustomPromptVal(data.prompt);
        onUpdateStudent(student.id, {
          activityDescription: descInput,
          customPrompt: data.prompt,
          status: "prompt_ready"
        });
        setActiveStep(2);
      } else {
        setErrorMsg(data.error || "프롬프트 생성에 실패했습니다.");
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg("서버 통신 실패: 프롬프트 초안을 만들지 못했습니다.");
    } finally {
      setIsLoading(false);
    }
  };

  // Load Prompt Preset
  const handlePresetSelect = (presetText: string) => {
    setCustomPromptVal(presetText);
    onUpdateStudent(student.id, { customPrompt: presetText });
  };

  // Save Prompt in User's generic templates
  const handleSaveAsTemplate = () => {
    if (!customPromptVal.trim()) return;
    if (!saveTplTitle.trim()) {
      alert("템플릿 제목을 채워주세요.");
      return;
    }

    onSavePromptAsTemplate(saveTplTitle, student.category, customPromptVal);
    setSaveTplTitle("");
    setIsSavingTpl(false);
    alert("프롬프트 보관함에 템플릿이 소중히 저장되었습니다!");
  };

  // Step 2: Handle PDF File upload & convert to base64
  const handlePdfUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== "application/pdf") {
      alert("오직 PDF 파일 포맷만 업로드 가능합니다.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const resultStr = reader.result as string;
      const base64Data = resultStr.split(",")[1]; // extract base64

      onUpdateStudent(student.id, {
        pdfFileName: file.name,
        pdfBase64: base64Data
      });
    };
    reader.readAsDataURL(file);
  };

  const handleRemovePdf = () => {
    onUpdateStudent(student.id, {
      pdfFileName: null,
      pdfBase64: null
    });
  };

  // Step 3: Trigger Final school record generation via Gemini PDF parser
  const handleGenerateFinalRecord = async () => {
    setIsLoading(true);
    setLoadingMsg("AI 교종 전문가가 대입 심사 기준 및 기재 요령을 준수해 생기부 초안을 집필하는 중...");
    setErrorMsg("");

    try {
      const response = await fetch("/api/gemini/generate-record", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentName: student.name,
          category: student.category,
          description: descInput,
          customPrompt: customPromptVal,
          pdfBase64: student.pdfBase64
        })
      });

      const data = await response.json();

      if (response.ok && data.record) {
        setEditorText(data.record);
        onUpdateStudent(student.id, {
          generatedRecord: data.record,
          status: "done"
        });
        setActiveStep(4);
      } else {
        setErrorMsg(data.error || "생활기록부 문장 생성에 실패했습니다.");
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg("서버 통신 실패: 생활기록부 문장 생성에 실패했습니다.");
    } finally {
      setIsLoading(false);
    }
  };

  // Step 4: AI Dashboard Real-time Refiner
  const handleRefineRecord = async (userInstruction: string) => {
    if (!editorText.trim()) return;
    
    setIsRefining(true);
    setErrorMsg("");

    try {
      const response = await fetch("/api/gemini/refine-record", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentRecord: editorText,
          instruction: userInstruction
        })
      });

      const data = await response.json();

      if (response.ok && data.refinedRecord) {
        setEditorText(data.refinedRecord);
        onUpdateStudent(student.id, {
          generatedRecord: data.refinedRecord
        });
        setRefineInstruction("");
      } else {
        setErrorMsg(data.error || "기대하신 교정에 실패했습니다.");
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg("서버 통신 오류: 교정을 진행하지 못했습니다.");
    } finally {
      setIsRefining(false);
    }
  };

  // Helper counters
  const charCount = editorText ? editorText.length : 0;
  // Calculateestimated school byte size: Korean (3 bytes), English/Blank (1 byte)
  const byteCount = editorText 
    ? [...editorText].reduce((acc, char) => acc + (char.charCodeAt(0) > 127 ? 3 : 1), 0)
    : 0;

  const handleCopyText = () => {
    navigator.clipboard.writeText(editorText);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  const getCategoryLabel = (val: string) => {
    return CATEGORIES.find(c => c.value === val)?.label || val;
  };

  return (
    <div className="bg-slate-50 min-h-screen p-6 max-w-5xl mx-auto space-y-6 select-none print:bg-white print:p-0 print:max-w-none">
      
      {/* Title block */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200 shadow-xs print:hidden">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold px-2 py-0.5 bg-blue-50 text-blue-700 rounded-md">
              {getCategoryLabel(student.category)}
            </span>
            <span className="text-xs font-semibold px-2 py-0.5 bg-slate-100 text-slate-600 rounded-md">
              {student.grade}학년 {student.classNum}반
            </span>
          </div>
          <h1 className="text-xl font-bold text-slate-800 tracking-tight mt-1">
            {student.name} 학생 생기부 생성 워크스페이스
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            생기부 작성 공정성 훈령을 준수하며 단계별로 개인 최적화 검토를 지원합니다.
          </p>
        </div>

        {/* Stepper controls */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg text-xs font-semibold text-slate-600 shrink-0">
          {[1, 2, 3, 4].map((step) => {
            const labels = ["설명 & PDF 첨부", "지시사항 설정", "최종 조합", "편집 대시보드"];
            const isFinished = step < activeStep;
            const isCurrent = step === activeStep;
            
            return (
              <button
                key={step}
                type="button"
                onClick={() => {
                  // Allow navigation between steps if milestones completed
                  if (step === 1 || 
                     (step === 2 && student.customPrompt) || 
                     (step === 3 && student.customPrompt) ||
                     (step === 4 && student.generatedRecord)) {
                    setActiveStep(step);
                  }
                }}
                className={`px-3 py-1.5 rounded-md cursor-pointer transition-colors ${
                  isCurrent 
                    ? "bg-white text-slate-900 shadow-xs" 
                    : isFinished 
                    ? "text-blue-600 hover:bg-white/40" 
                    : "text-slate-400 hover:bg-white/10"
                }`}
              >
                {step}. {labels[step - 1]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Error Banner */}
      {errorMsg && (
        <div className="flex items-start gap-2.5 p-4 bg-red-50 border border-red-100 rounded-xl text-red-700 text-xs animation-fade-in print:hidden">
          <ShieldAlert className="w-4.5 h-4.5 shrink-0" />
          <div className="min-w-0 flex-1 font-medium">{errorMsg}</div>
        </div>
      )}

      {/* Loading overlay for entire container */}
      {isLoading && (
        <div className="bg-white/80 border border-slate-200 backdrop-blur-xs p-12 rounded-xl flex flex-col items-center justify-center space-y-4 shadow-sm h-96 print:hidden">
          <RefreshCw className="w-8 h-8 text-blue-600 animate-spin" />
          <div className="text-center">
            <h3 className="text-sm font-bold text-slate-800">{loadingMsg}</h3>
            <p className="text-[11px] text-slate-400 mt-1">이 작업은 최대 20초 정도 소요될 수 있습니다...</p>
          </div>
          
          <div className="max-w-md bg-slate-50 border border-slate-100 p-3.5 rounded-lg text-left mt-4 text-[11px] text-slate-500 space-y-1.5 shadow-inner">
            <div className="font-semibold text-slate-700 leading-snug flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
              교육부 생활기록부 기재 준칙 상기 알림
            </div>
            <ul className="list-disc list-inside space-y-1 pl-1">
              <li>공인어학성적 및 수학·과학·외국어 등 교외 경시대회 실적 기재 금지</li>
              <li>모의고사나 학력평가 성적, 논문(학회지) 등 사교육 유발 요인 불가</li>
              <li>학부모의 사회경제적 지위 정보나 자녀 편법 입증 어휘 일절 제거</li>
            </ul>
          </div>
        </div>
      )}

      {!isLoading && (
        <>
          {/* STEP 1: raw activity description + PDF attachment */}
          {activeStep === 1 && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 print:hidden animation-fade-in">
              {/* Left Column: Student raw description */}
              <div className="lg:col-span-7 bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                  <FileText className="w-5 h-5 text-blue-600" />
                  <h2 className="text-sm font-bold text-slate-800">
                    1단계: 학생 활동 기본 관찰 사항 입력
                  </h2>
                </div>

                <div className="text-xs space-y-4">
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1.5">
                      활동 기본 관찰 내용 <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      rows={8}
                      placeholder="예: 독서활동으로 '코스모스' 교과 연계 도서를 정독함. 학급 탐구 발표 시간에서 우주 생성 이론 중 하나인 '빅뱅 이론'에 대해 정교한 시각 자료를 ppt로 제작하여 발표함. 발표 도중 다른 학생들이 생소할 법한 수학적 배경과 에너지 임계 상태 이론에 대해서는 칠판에 적어가며 눈높이 설명을 적용함. 적극적이고 리더십이 있음."
                      value={descInput}
                      onChange={(e) => setDescInput(e.target.value)}
                      onBlur={handleDescBlur}
                      className="w-full p-3 text-slate-700 bg-slate-50/50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 focus:bg-white placeholder-slate-400 font-sans leading-relaxed text-xs"
                      id="textarea-activity-desc"
                    />
                    <p className="text-[10px] text-slate-400 mt-1">
                      * 교사 수첩의 러프한 메모나 키워드를 나열해도 AI가 입체적으로 분석합니다.
                    </p>
                  </div>
                </div>
              </div>

              {/* Right Column: PDF Upload */}
              <div className="lg:col-span-5 bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4 flex flex-col justify-between">
                <div className="space-y-4">
                  <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                    <FileUp className="w-5 h-5 text-blue-600" />
                    <h2 className="text-sm font-bold text-slate-800">
                      상세 학술 자료 첨부 (선택)
                    </h2>
                  </div>

                  <p className="text-slate-500 text-xs leading-relaxed">
                    학생이 제출한 탐구 보고서, 에세이, 발표 자료 <b>PDF 파일</b>을 업로드해 주세요.<br />
                    AI가 PDF의 핵심 키워드, 학술 이론, 공식, 증명된 분석 결과를 파악하여 **풍부하고 독창적인 생기부 가이드를 연계 설계**합니다.
                  </p>

                  {/* Upload drag drop zone */}
                  {!student.pdfFileName ? (
                    <div className="border-2 border-dashed border-slate-200 rounded-xl p-6 text-center bg-slate-50/50 hover:bg-slate-50 hover:border-blue-400 transition-colors flex flex-col items-center justify-center space-y-2 group relative cursor-pointer min-h-[140px]">
                      <input
                        type="file"
                        accept=".pdf"
                        onChange={handlePdfUpload}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        id="input-pdf-uploader"
                      />
                      <FileUp className="w-6 h-6 text-slate-400 group-hover:text-blue-600 transition-colors" />
                      <div className="font-semibold text-slate-700 text-xs">단말기에서 PDF 업로드하기</div>
                      <div className="text-[10px] text-slate-400">마우스 드래그 앤 드롭 또는 클릭</div>
                    </div>
                  ) : (
                    <div className="border border-blue-100 rounded-xl p-3 bg-blue-50/20 flex items-center justify-between">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 bg-blue-100 rounded flex items-center justify-center text-blue-700 font-bold shrink-0 text-xs">
                          PDF
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-800 truncate">
                            {student.pdfFileName}
                          </div>
                          <div className="text-[9px] text-emerald-600 font-semibold flex items-center gap-1 mt-0.5">
                            <BadgeCheck className="w-3 h-3" />
                            자료 연동 완료
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleRemovePdf}
                        className="text-xs text-red-500 hover:text-red-700 font-bold bg-transparent px-2 py-1 hover:bg-red-50 rounded-md cursor-pointer"
                      >
                        제거
                      </button>
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={handleGeneratePromptDraft}
                    className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-blue-100/50 transition-all hover:scale-[1.01]"
                    id="btn-generate-custom-prompt"
                  >
                    <Sparkles className="w-4 h-4" />
                    활동 & PDF 분석하여 작성 가이드 프롬프트 설계 (2단계로)
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Prompt editing + Templates quick loader */}
          {activeStep === 2 && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 print:hidden animation-fade-in">
              {/* Left Column: Preset guide loader and instructions explanation */}
              <div className="lg:col-span-5 bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4 flex flex-col justify-between">
                <div className="space-y-4">
                  <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                    <Sparkles className="w-5 h-5 text-blue-600" />
                    <h2 className="text-sm font-bold text-slate-800">
                      가이드라인 프리셋 및 템플릿
                    </h2>
                  </div>

                  <p className="text-slate-500 text-xs leading-relaxed">
                    AI 분석을 건너뛰고 빠른 규격 가이드라인을 선정해 주입하거나, 나만의 전용 프롬프트 패턴을 지속 보관하고 인출해 적용할 수 있습니다.
                  </p>

                  {/* Preset quick loader dropdown */}
                  <div className="text-xs space-y-1.5">
                    <label className="block font-bold text-slate-500">
                      보관함 내 가이드라인 템플릿 선택
                    </label>
                    <select
                      onChange={(e) => handlePresetSelect(e.target.value)}
                      defaultValue=""
                      className="w-full px-2.5 py-2 border border-slate-200 rounded-lg bg-slate-50/50 font-medium text-xs focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                      id="select-prompt-preset-loader"
                    >
                      <option value="" disabled>--- 가이드라인 프리셋 선택 ---</option>
                      {DEFAULT_PROMPT_TEMPLATES.map(tpl => (
                        <option key={tpl.id} value={tpl.promptText}>{tpl.title}</option>
                      ))}
                      {templates.filter(t => t.isCustom).map(tpl => (
                        <option key={tpl.id} value={tpl.promptText}>⭐ [나의 보관] {tpl.title}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Return button and save title widget */}
                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <button
                    type="button"
                    onClick={() => setActiveStep(1)}
                    className="w-full py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl font-semibold text-xs cursor-pointer"
                  >
                    이전 단계로
                  </button>
                </div>
              </div>

              {/* Right Column: Dynamic customPrompt editing */}
              <div className="lg:col-span-7 bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between space-y-4">
                <div className="space-y-4 pb-2">
                  <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                    <Edit className="w-5 h-5 text-blue-600" />
                    <h2 className="text-sm font-bold text-slate-800">
                      2단계: 맞춤형 생성 지시 프롬프트 세부 조정
                    </h2>
                  </div>

                  <div className="text-xs space-y-2">
                    <label className="block font-semibold text-slate-600">
                      최종 세특 문장 가이드라인 지침 (자유 편집 편집창)
                    </label>
                    <textarea
                      rows={10}
                      placeholder="앞선 활동 설명과 첨부 PDF를 토대로 AI가 도출한 지시가 채워졌습니다. 필요한 세부 조건이나 기재 금지 배제 어법 등을 자유롭게 가감해 수정하세요."
                      value={customPromptVal}
                      onChange={(e) => {
                        setCustomPromptVal(e.target.value);
                        handlePromptBlur(e.target.value);
                      }}
                      className="w-full p-4 text-slate-700 bg-slate-50/50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 focus:bg-white font-mono text-xs leading-relaxed"
                      id="textarea-custom-prompt"
                    />
                  </div>
                </div>

                {/* Prompt memory preservation */}
                <div className="space-y-3">
                  {customPromptVal.trim() && (
                    <div className="bg-blue-50/30 p-3 rounded-lg border border-blue-100/30 text-xs text-slate-700">
                      {!isSavingTpl ? (
                        <button
                          type="button"
                          onClick={() => setIsSavingTpl(true)}
                          className="w-full text-center py-1 font-bold text-blue-700 hover:text-blue-800 bg-transparent cursor-pointer"
                          id="btn-presave-template"
                        >
                          💾 이 맞춤형 규칙을 보관함에 새 템플릿으로 저장하기
                        </button>
                      ) : (
                        <div className="space-y-2">
                          <label className="block text-[10px] font-bold text-slate-500">
                            저장할 템플릿 제목을 알려주세요:
                          </label>
                          <div className="flex gap-1.5">
                            <input
                              type="text"
                              placeholder="예: 독서 및 천체 탐구형 세특"
                              value={saveTplTitle}
                              onChange={(e) => setSaveTplTitle(e.target.value)}
                              className="flex-1 text-xs px-2.5 py-1 bg-white border border-slate-200 rounded"
                              id="input-save-template-name"
                            />
                            <button
                              type="button"
                              onClick={handleSaveAsTemplate}
                              className="bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700 text-[11px] cursor-pointer font-bold"
                              id="btn-confirm-save-template"
                            >
                              저장
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setIsSavingTpl(false);
                                setSaveTplTitle("");
                              }}
                              className="bg-transparent text-slate-400 px-1 py-1 hover:text-slate-600 rounded text-[11px] cursor-pointer"
                            >
                              취소
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setActiveStep(3)}
                      className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-md shadow-blue-100/50"
                      id="btn-go-to-step3"
                    >
                      다음 최종 검토 단계로
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Final confirmation review card */}
          {activeStep === 3 && (
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm max-w-xl mx-auto space-y-6 print:hidden animation-fade-in">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <FileText className="w-5 h-5 text-blue-600" />
                <h2 className="text-sm font-bold text-slate-800">
                  3단계: 생활기록부 생성 원본 최종 검토
                </h2>
              </div>

              <div className="text-xs space-y-4">
                <p className="text-slate-500 leading-relaxed">
                  자격 지레와 맞춤 프롬프트 규칙에 따라 학생 생활기록부를 안전하게 구성할 준비가 만장치되었습니다. 아래 데이터를 결집하여 최종 문구를 인큐베이팅합니다.
                </p>

                <div className="space-y-2 bg-slate-50 border border-slate-150 rounded-lg p-4 font-sans text-slate-700">
                  <div className="grid grid-cols-3 border-b border-slate-205/50 pb-2">
                    <span className="font-semibold text-slate-500">학생 정보</span>
                    <span className="col-span-2 font-bold text-slate-800">
                      {student.name} ({student.grade}학년 {student.classNum}반)
                    </span>
                  </div>
                  <div className="grid grid-cols-3 border-b border-slate-205/50 py-2.5">
                    <span className="font-semibold text-slate-500">과목/활동 대분류</span>
                    <span className="col-span-2 font-semibold text-slate-800 bg-slate-100 px-2 py-0.5 rounded-md inline-block w-fit">
                      {getCategoryLabel(student.category)}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 border-b border-slate-205/50 py-2.5">
                    <span className="font-semibold text-slate-500">설명서 성분</span>
                    <span className="col-span-2 truncate text-slate-700">
                      {student.activityDescription ? student.activityDescription : "미기재 (수정 필요)"}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 border-b border-slate-205/50 py-2.5">
                    <span className="font-semibold text-slate-500">적용 프롬프트</span>
                    <span className="col-span-2 text-slate-700 line-clamp-2">
                      {student.customPrompt ? student.customPrompt : "지정 없음 (기본 프리셋이 적용됩니다)"}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 pt-2">
                    <span className="font-semibold text-slate-500">첨부된 PDF 분석 자료</span>
                    <span className="col-span-2 font-bold text-blue-700">
                      {student.pdfFileName ? `📂 (${student.pdfFileName}) 연동 활성` : "생략함 (기본 설명으로만 생성)"}
                    </span>
                  </div>
                </div>

                <div className="flex gap-2.5 justify-between pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setActiveStep(2)}
                    className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-lg font-semibold text-xs cursor-pointer"
                  >
                    이전 단계로
                  </button>
                  <button
                    type="button"
                    onClick={handleGenerateFinalRecord}
                    className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-blue-100/50"
                    id="btn-trigger-record-generation"
                  >
                    <Sparkles className="w-4.5 h-4.5" />
                    생활기록부 연장문 생성하기
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: Live Edit Dashboard with Quick Refiner */}
          {activeStep === 4 && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 print:p-0">
              
              {/* Left Panel: The Core Interactive Editor */}
              <div className="lg:col-span-7 bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4 print:border-none print:shadow-none print:p-0">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3 print:hidden">
                  <div className="flex items-center gap-2">
                    <Edit className="w-5 h-5 text-blue-600" />
                    <h2 className="text-sm font-bold text-slate-800">
                      4단계: 학생 맞춤형 세부 생활기록부 편집기
                    </h2>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={handleCopyText}
                      className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-slate-600 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer transition-all"
                      title="텍스트 전체 복사"
                    >
                      {isCopied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                          복사 완료!
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          복사
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={handlePrint}
                      className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-blue-600 bg-blue-50 border border-blue-150 rounded-lg hover:bg-blue-100 cursor-pointer transition-all"
                      title="생기부 규격 양식으로 인쇄"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      인쇄출력
                    </button>
                  </div>
                </div>

                {/* Counter Stats Header */}
                <div className="flex justify-between items-center text-xs text-slate-500 bg-slate-50 p-2.5 rounded-lg border border-slate-100 font-semibold print:hidden">
                  <div className="flex gap-3">
                    <div>
                      현글자수: <span className="text-slate-800 font-bold font-mono">{charCount}자</span>
                    </div>
                    <div>
                      대입바이트 (NEIS):{" "}
                      <span className={`font-bold font-mono ${byteCount > 1500 ? "text-red-500" : "text-blue-600"}`}>
                        {byteCount} bytes
                      </span>{" "}
                      / 1500 limit
                    </div>
                  </div>
                  <span className="text-[10px] text-slate-400 font-medium">※ 한글 기재량은 3바이트 기준</span>
                </div>

                {/* The Main Editor Box */}
                <div className="relative">
                  <textarea
                    rows={12}
                    value={editorText}
                    onChange={(e) => {
                      setEditorText(e.target.value);
                      handleEditorBlur(e.target.value);
                    }}
                    placeholder="생성된 문구가 이곳에 표출됩니다. 자유롭게 추가 설명을 수동 기입하거나 편집할 수 있습니다."
                    className="w-full p-4 border border-slate-300 bg-white rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-700 leading-relaxed font-sans text-xs flex-1 shadow-inner placeholder-slate-400 font-medium print:border-none print:p-0 print:shadow-none print:text-sm"
                    id="textarea-generated-record-editor"
                  />
                </div>

                {/* Live public certificate preview (Only visible in Print command) */}
                <div className="hidden print:block font-sans p-6 border-4 border-double border-slate-400 w-full max-w-2xl mx-auto space-y-6 mt-12 bg-white">
                  <div className="text-center font-bold text-xl tracking-widest text-slate-800 border-b border-slate-300 pb-3">
                    학 생 생 활 기 록 부 (반영용 문구 증빙서)
                  </div>
                  <div className="grid grid-cols-4 border border-slate-300 text-xs text-center">
                    <div className="bg-slate-100 p-2 border-r border-b border-slate-300 font-bold">학생명</div>
                    <div className="p-2 border-r border-b border-slate-300">{student.name}</div>
                    <div className="bg-slate-100 p-2 border-r border-b border-slate-300 font-bold">학년/반/번호</div>
                    <div className="p-2 border-b border-slate-300">{student.grade}학년 {student.classNum}반 {student.studentNum}번</div>
                    
                    <div className="bg-slate-100 p-2 border-r border-slate-300 font-bold">활동영역</div>
                    <div className="p-2 border-r border-slate-300 font-medium col-span-3">{getCategoryLabel(student.category)}</div>
                  </div>
                  <div className="space-y-2 mt-4">
                    <div className="text-xs font-bold text-slate-700">[ 기재 본문 ]</div>
                    <p className="text-xs leading-relaxed text-slate-700 bg-slate-50/20 p-4 border border-slate-200 rounded min-h-60 indent-2 whitespace-pre-wrap font-sans">
                      {editorText}
                    </p>
                  </div>
                  <div className="text-[10px] text-right text-slate-400 mt-12">
                    * 본 문서는 교사가 검수하기 위해 AI를 연계해 정교하게 작성·저장한 학교생활기록부 초안 증빙용 출력 양식입니다. (출력시각: {new Date().toLocaleDateString()})
                  </div>
                </div>

                {/* Navigation Back btn */}
                <div className="block pt-2 print:hidden">
                  <button
                    type="button"
                    onClick={() => setActiveStep(3)}
                    className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-lg font-semibold text-xs cursor-pointer"
                  >
                    이전 최종檢 단계로
                  </button>
                </div>
              </div>

              {/* Right Panel: AI Refinement Assistant */}
              <div className="lg:col-span-5 bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4 print:hidden">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                  <Sparkles className="w-5 h-5 text-indigo-500 animate-pulse" />
                  <h2 className="text-sm font-bold text-slate-800">
                    실시간 AI 문구 다듬기 & 세부 정제
                  </h2>
                </div>

                <div className="text-xs space-y-4">
                  <p className="text-slate-500 leading-normal">
                    글자수가 초과되었거나 문체가 어색하다면, AI 검열 도우미를 통해 맞춤식 개정 명령을 일괄 실행할 수 있습니다.
                  </p>

                  {/* Built-in Preset prompt adjustment items */}
                  <div className="space-y-2">
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                      원클릭 주요 교정 패턴
                    </label>
                    <div className="grid grid-cols-1 gap-2">
                      <button
                        type="button"
                        disabled={isRefining}
                        onClick={() => handleRefineRecord("글자 수가 네이스 기준 1500바이트를 초과하지 않도록 분량을 세심히 축약해줘.")}
                        className="w-full text-left p-2.5 bg-slate-50 border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/20 text-slate-700 rounded-lg cursor-pointer transition-all flex items-center justify-between"
                      >
                        <span className="font-semibold text-slate-700">⚖️ 교과 글자수 다이어트 (축약)</span>
                        <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                      </button>
                      
                      <button
                        type="button"
                        disabled={isRefining}
                        onClick={() => handleRefineRecord("글의 중복된 어휘나 어투를 정리하고, 문법 맞춤법과 불필요한 공백을 완전히 수정한 엄밀한 텍스트로 보정해줘.")}
                        className="w-full text-left p-2.5 bg-slate-50 border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/20 text-slate-700 rounded-lg cursor-pointer transition-all flex items-center justify-between"
                      >
                        <span className="font-semibold text-slate-700">✍️ 맞춤법 & 비문 오탈자 교정</span>
                        <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                      </button>

                      <button
                        type="button"
                        disabled={isRefining}
                        onClick={() => handleRefineRecord("단순 나열형 문체에서 벗어나, 학생이 탐구에서 도출한 핵심 연구 역량과 학문적 주도성을 한층 기품 있고 학구적으로 묘사해줘.")}
                        className="w-full text-left p-2.5 bg-slate-50 border border-slate-200 hover:border-blue-300 hover:bg-blue-50/10 text-slate-700 rounded-lg cursor-pointer transition-all flex items-center justify-between"
                      >
                        <span className="font-semibold text-slate-700">💡 탐구적 리더십 & 디테일 극대화</span>
                        <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                      </button>
                    </div>
                  </div>

                  {/* Manual Refiner query input */}
                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                      교사의 맞춤 피드백 및 직접 지시어 기입
                    </label>
                    <div className="flex gap-1.5 focus-within:ring-1 focus-within:ring-blue-500 focus-within:border-blue-500 bg-slate-50 border border-slate-200 rounded-lg p-1">
                      <input
                        type="text"
                        placeholder="예: 조금 더 정중하고 차분한 지적 탐구자로 꾸며줘..."
                        value={refineInstruction}
                        disabled={isRefining}
                        onChange={(e) => setRefineInstruction(e.target.value)}
                        className="flex-1 text-xs px-2 py-1.5 focus:outline-none placeholder-slate-400 font-medium"
                        id="input-manual-refinement"
                      />
                      <button
                        type="button"
                        disabled={isRefining || !refineInstruction.trim()}
                        onClick={() => handleRefineRecord(refineInstruction)}
                        className="bg-blue-600 hover:bg-blue-700 text-white rounded-md px-3 font-semibold text-xs transition-colors cursor-pointer flex items-center gap-1 shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
                        id="btn-trigger-manual-refine"
                      >
                        {isRefining ? (
                          <RefreshCw className="w-3 h-3 animate-spin" />
                        ) : (
                          <Send className="w-3 h-3" />
                        )}
                        적용
                      </button>
                    </div>
                    <span className="text-[10px] text-slate-400 font-normal leading-tight block">
                      ※ '끝 장식을 ~함으로 한 번에 다듬어줘', '우주 원리에 대한 상세 지식을 추가해줘' 등 교사의 수정을 AI가 기억하고 교열해 드립니다.
                    </span>
                  </div>

                </div>
              </div>
            </div>
          )}
        </>
      )}

    </div>
  );
}

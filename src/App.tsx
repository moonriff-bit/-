import React, { useState, useEffect } from "react";
import { Student, PromptTemplate } from "./types";
import StudentList from "./components/StudentList";
import TemplateLibrary from "./components/TemplateLibrary";
import GenerationWizard from "./components/GenerationWizard";
import { DEFAULT_PROMPT_TEMPLATES, CATEGORIES } from "./data/templates";
import { GraduationCap, BookOpen, AlertCircle, ArrowUpRight, CheckSquare } from "lucide-react";

// Prepopulated students for high quality first visual impression
const PREPOPULATED_STUDENTS: Student[] = [
  {
    id: "stu-1",
    name: "이지민",
    grade: "2",
    classNum: "3",
    studentNum: "14",
    category: "과학세특",
    activityDescription: "학급 과학 탐구 시간에 양자 컴퓨터와 현대 암호 알고리즘 사이의 마찰력에 흥미를 느끼고, 양자 키 분배(QKD) 시스템의 기본 물리 원리를 분석함. 관련 대중 과학 도서인 '스마트 양자'를 정독하고 논리적 요약 보고서를 제출함. 칠판에 시각적 부가 설명을 그리며 동료 학생들에게 복잡한 큐비트 연산 과정을 참신하게 설명해냄.",
    customPrompt: `1. 주도적 학습 및 탐구 활동의 적극성을 살려라.
2. 참고 도서인 '스마트 양자' 및 탐구한 미세 물리 이론(큐비트 연산, QKD 기초)을 명확하게 인용해라.
3. 시각적 판서를 도입한 전공 소통 리더십을 객관적 어투(~함)로 묘사해라.`,
    pdfFileName: null,
    pdfBase64: null,
    generatedRecord: null,
    status: "prompt_ready",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: "stu-2",
    name: "김상현",
    grade: "3",
    classNum: "2",
    studentNum: "08",
    category: "진로활동",
    activityDescription: "인공지능 및 딥러닝 기계학습 엔지니어로 진로 목표 설정이 뚜렷함. 인공지능이 손글씨 이미지를 분류하는 가공 원리에 선형대수학의 행렬 벡터 연산 개념이 핵심적으로 적용됨을 증명하는 고교 수준 진로 활동 연구 보고서를 제출함.",
    customPrompt: `1. 진로 목표인 컴퓨터공학과 딥러닝 전공 방향을 직결하여 작성해라.
2. 행렬 및 벡터의 차원 연산 개념 등 교과 융합 수준을 구체적 행동 기반으로 드러내라.`,
    pdfFileName: null,
    pdfBase64: null,
    generatedRecord: "진로 목표인 인공지능 엔지니어에 관한 지적 호기심을 지니고 자기주도적으로 탐구하는 학생임. 선형대수학 지식을 컴퓨터 연산에 융합하기 위해 이미지를 행렬 데이터로 가공해 손글씨 숫자를 자발적으로 코딩 및 인식해보는 등 딥러닝 다차원 데이터 처리 메커니즘을 규명함. 이론적 개념을 수학적 계산 도면과 매트릭스 공식으로 시각화하여 학생들의 이해를 도왔으며, 고교 수학 지식이 컴퓨터 정보 신기술에 미치는 직접적 응용력과 깊이 깊은 진로 개방 태도를 보여줌.",
    status: "done",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];

export default function App() {
  const [students, setStudents] = useState<Student[]>([]);
  const [templates, setTemplates] = useState<PromptTemplate[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);

  // 1. Initial State Load from LocalStorage
  useEffect(() => {
    const loadedStudents = localStorage.getItem("highschool_record_students");
    const loadedTemplates = localStorage.getItem("highschool_prompt_templates");

    if (loadedStudents) {
      setStudents(JSON.parse(loadedStudents));
    } else {
      // Use prepopulated default students and persist
      setStudents(PREPOPULATED_STUDENTS);
      localStorage.setItem("highschool_record_students", JSON.stringify(PREPOPULATED_STUDENTS));
    }

    if (loadedTemplates) {
      const parsedTemplates = JSON.parse(loadedTemplates) as PromptTemplate[];
      // Keep safety default merged
      const merged = [
        ...DEFAULT_PROMPT_TEMPLATES,
        ...parsedTemplates.filter(pt => pt.isCustom)
      ];
      setTemplates(merged);
    } else {
      setTemplates(DEFAULT_PROMPT_TEMPLATES);
    }
  }, []);

  // Update selected student ID automatically to the first student on initial load
  useEffect(() => {
    if (students.length > 0 && selectedStudentId === null) {
      setSelectedStudentId(students[0].id);
    }
  }, [students, selectedStudentId]);

  // 2. State Syncs helper (Save state changes immediately)
  const saveStudentsToStorage = (updatedStudents: Student[]) => {
    setStudents(updatedStudents);
    localStorage.setItem("highschool_record_students", JSON.stringify(updatedStudents));
  };

  const saveTemplatesToStorage = (updatedTemplates: PromptTemplate[]) => {
    setTemplates(updatedTemplates);
    // Persist only custom templates in storage to prevent static assets duplication
    const customOnly = updatedTemplates.filter(t => t.isCustom);
    localStorage.setItem("highschool_prompt_templates", JSON.stringify(customOnly));
  };

  // 3. Actions - Student operations
  const handleAddStudent = (newStuData: Omit<Student, "id" | "createdAt" | "updatedAt">) => {
    const newStudent: Student = {
      ...newStuData,
      id: "stu-" + Date.now(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    const updated = [newStudent, ...students];
    saveStudentsToStorage(updated);
    setSelectedStudentId(newStudent.id);
  };

  const handleDeleteStudent = (id: string) => {
    const updated = students.filter(s => s.id !== id);
    saveStudentsToStorage(updated);
    if (selectedStudentId === id) {
      setSelectedStudentId(updated.length > 0 ? updated[0].id : null);
    }
  };

  const handleUpdateStudent = (id: string, updates: Partial<Student>) => {
    const updated = students.map(s => {
      if (s.id === id) {
        return {
          ...s,
          ...updates,
          updatedAt: new Date().toISOString()
        };
      }
      return s;
    });
    saveStudentsToStorage(updated);
  };

  // 4. Actions - Prompt Template operations
  const handleAddTemplate = (title: string, category: string, promptText: string) => {
    const newTemplate: PromptTemplate = {
      id: "tpl-" + Date.now(),
      title,
      category,
      promptText,
      isCustom: true
    };
    const updated = [...templates, newTemplate];
    saveTemplatesToStorage(updated);
  };

  const handleDeleteTemplate = (id: string) => {
    const updated = templates.filter(t => t.id !== id);
    saveTemplatesToStorage(updated);
  };

  // Quick select/load template from template library directly to active selected student
  const handleSelectTemplateFromLibrary = (promptText: string) => {
    if (selectedStudentId) {
      handleUpdateStudent(selectedStudentId, { customPrompt: promptText });
      // Notify the component state inside of selected student
      alert("지정하신 템플릿의 지시 지침을 활성 학생 맞춤 프롬프트에 동기화 완료했습니다. 1단계 우측 패널을 확인해 주세요!");
    } else {
      alert("먼저 왼쪽 목록에서 프롬프트를 적용할 대상 학생을 선택해 주세요.");
    }
  };

  // Save prompt customized inside the wizard to templates globally
  const handleSavePromptAsTemplate = (title: string, category: string, promptText: string) => {
    handleAddTemplate(title, category, promptText);
  };

  const activeStudent = students.find(s => s.id === selectedStudentId) || null;

  return (
    <div className="flex flex-col lg:flex-row h-screen overflow-hidden bg-slate-50 select-none print:h-auto print:overflow-visible">
      
      {/* LEFT DRAWER PANEL: Student directory & prompt repository */}
      <div className="w-full lg:w-96 flex flex-col h-full bg-white border-r border-slate-200 shrink-0 print:hidden divide-y divide-slate-100">
        
        {/* App Branding Header */}
        <div className="p-4 bg-white border-b border-slate-200 text-slate-800 flex items-center gap-2.5">
          <div className="w-9 h-9 bg-blue-600 rounded-lg flex items-center justify-center shadow-sm">
            <GraduationCap className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight text-slate-900">수행·창체 AI 종합기록기</h1>
            <p className="text-[10px] text-slate-400 font-semibold leading-none mt-1">
              고등학교 맞춤형 생기부 보조 대시보드
            </p>
          </div>
        </div>

        {/* Top half: Patient Directory */}
        <div className="flex-1 overflow-hidden min-h-[300px]">
          <StudentList
            students={students}
            selectedStudentId={selectedStudentId}
            onSelectStudent={setSelectedStudentId}
            onAddStudent={handleAddStudent}
            onDeleteStudent={handleDeleteStudent}
          />
        </div>

        {/* Bottom half: Library manager */}
        <div className="h-[360px] overflow-hidden min-h-[250px]">
          <TemplateLibrary
            templates={templates}
            onSelectTemplate={handleSelectTemplateFromLibrary}
            onAddTemplate={handleAddTemplate}
            onDeleteTemplate={handleDeleteTemplate}
          />
        </div>
      </div>

      {/* RIGHT MAIN WORKSPACE AREA */}
      <div className="flex-1 overflow-y-auto h-full bg-slate-50/50 print:overflow-visible print:h-auto">
        {activeStudent ? (
          <GenerationWizard
            student={activeStudent}
            templates={templates}
            onUpdateStudent={handleUpdateStudent}
            onSavePromptAsTemplate={handleSavePromptAsTemplate}
          />
        ) : (
          <div className="flex flex-col items-center justify-center p-12 text-center h-full space-y-6 max-w-lg mx-auto print:hidden">
            <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center shadow-sm">
              <BookOpen className="w-8 h-8 text-blue-600 animate-pulse" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-800 tracking-tight">
                활성화된 학생 워크스페이스가 없습니다
              </h2>
              <p className="text-xs text-slate-500 leading-normal mt-2">
                왼쪽 학생 명부에서 생기부를 기재할 학생을 선택해 주세요.
                새로운 학생을 즉석에서 등록하고 활동 내역을 적어 생활기록부 작성을 시작하십시오.
              </p>
            </div>

            <div className="w-full bg-white border border-slate-200 p-4 rounded-xl text-left text-xs text-slate-600 space-y-2.5">
              <div className="font-bold text-slate-800 flex items-center gap-1.5 border-b border-slate-100 pb-2">
                <AlertCircle className="w-4 h-4 text-slate-500" />
                대시보드 주요 기능 활용 방법
              </div>
              <div className="flex gap-2 items-start">
                <CheckSquare className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <span><b>기본 설명 기재:</b> 교사만 아는 학생의 거친 수첩 메모나 핵심 키워드를 자유롭게 적어주세요.</span>
              </div>
              <div className="flex gap-2 items-start">
                <CheckSquare className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <span><b>가이드 프롬프트 저장:</b> 만족스러운 훈령 조건이 갖춰진 지침은 보관함에 저장하여 타 학생 기재 시 즉시 불러오실 수 있습니다.</span>
              </div>
              <div className="flex gap-2 items-start">
                <CheckSquare className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <span><b>증빙자료(PDF) 연동:</b> 학생 탐구 리포트 등 PDF 문서를 첨부하시면, AI가 구체적인 공식이나 서술 내용을 자연스럽게 발췌하여 팩트 기반의 하이테크 세특을 완성합니다.</span>
              </div>
            </div>
          </div>
        )}
      </div>

    </div>
  );
}

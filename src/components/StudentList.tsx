import React, { useState } from "react";
import { Student } from "../types";
import { PlusCircle, Search, Trash2, User, Award, CheckCircle2 } from "lucide-react";
import { CATEGORIES } from "../data/templates";

interface StudentListProps {
  students: Student[];
  selectedStudentId: string | null;
  onSelectStudent: (id: string) => void;
  onAddStudent: (student: Omit<Student, "id" | "createdAt" | "updatedAt">) => void;
  onDeleteStudent: (id: string) => void;
}

export default function StudentList({
  students,
  selectedStudentId,
  onSelectStudent,
  onAddStudent,
  onDeleteStudent
}: StudentListProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [isAdding, setIsAdding] = useState(false);

  // New student form state
  const [newName, setNewName] = useState("");
  const [newGrade, setNewGrade] = useState("1");
  const [newClassNum, setNewClassNum] = useState("1");
  const [newStudentNum, setNewStudentNum] = useState("1");
  const [newCategory, setNewCategory] = useState("국어세특");

  const filteredStudents = students.filter(student =>
    student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    student.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;

    onAddStudent({
      name: newName,
      grade: newGrade,
      classNum: newClassNum,
      studentNum: newStudentNum,
      category: newCategory,
      activityDescription: "",
      customPrompt: "",
      pdfFileName: null,
      pdfBase64: null,
      generatedRecord: null,
      status: "draft"
    });

    // Reset Form
    setNewName("");
    setIsAdding(false);
  };

  const getCategoryLabel = (val: string) => {
    return CATEGORIES.find(c => c.value === val)?.label || val;
  };

  return (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      {/* Header Container */}
      <div className="p-4 border-b border-slate-100 bg-slate-50/50">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold tracking-wide text-slate-700 uppercase">
            학생 명부 ({students.length}명)
          </h2>
          <button
            onClick={() => setIsAdding(!isAdding)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors cursor-pointer"
            id="btn-toggle-add-student"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            신규 등록
          </button>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="학생 이름 또는 과목 검색..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 placeholder-slate-400"
            id="input-student-search"
          />
        </div>
      </div>

      {/* Add Student Form */}
      {isAdding && (
        <form onSubmit={handleSubmit} className="p-4 border-b border-blue-100 bg-blue-50/20 space-y-3 animation-fade-in">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 mb-1">이름</label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="홍길동"
                className="w-full text-xs px-2.5 py-1.5 border border-slate-200 rounded-md bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                id="input-new-student-name"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 mb-1">교과/활동 분류</label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="w-full text-xs px-2 py-1.5 border border-slate-200 rounded-md bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                id="select-new-student-category"
              >
                {CATEGORIES.map(cat => (
                  <option key={cat.value} value={cat.value}>{cat.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 mb-1">학년</label>
              <select
                value={newGrade}
                onChange={(e) => setNewGrade(e.target.value)}
                className="w-full text-xs px-2 py-1.5 border border-slate-200 rounded-md bg-white"
                id="select-new-student-grade"
              >
                <option value="1">1학년</option>
                <option value="2">2학년</option>
                <option value="3">3학년</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 mb-1">반</label>
              <input
                type="number"
                min="1"
                max="20"
                value={newClassNum}
                onChange={(e) => setNewClassNum(e.target.value)}
                className="w-full text-xs px-2 py-1.5 border border-slate-200 rounded-md bg-white"
                id="input-new-student-class"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 mb-1">번호</label>
              <input
                type="number"
                min="1"
                max="40"
                value={newStudentNum}
                onChange={(e) => setNewStudentNum(e.target.value)}
                className="w-full text-xs px-2 py-1.5 border border-slate-200 rounded-md bg-white"
                id="input-new-student-number"
              />
            </div>
          </div>

          <div className="flex gap-2 pt-2 justify-end">
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="px-2.5 py-1 text-xs text-slate-500 hover:bg-slate-100 rounded-md cursor-pointer"
            >
              취소
            </button>
            <button
              type="submit"
              className="px-3 py-1 text-xs text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer font-medium"
              id="btn-save-new-student"
            >
              추가하기
            </button>
          </div>
        </form>
      )}

      {/* List Container */}
      <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
        {filteredStudents.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">
            {searchTerm ? "검색 결과가 없습니다." : "등록된 학생이 없습니다. 신규 학생을 등록해주세요."}
          </div>
        ) : (
          filteredStudents.map((student) => {
            const isSelected = selectedStudentId === student.id;
            return (
              <div
                key={student.id}
                onClick={() => onSelectStudent(student.id)}
                className={`group flex items-center justify-between p-4 cursor-pointer transition-all ${
                  isSelected
                    ? "bg-slate-50 border-l-4 border-blue-600 text-slate-900"
                    : "hover:bg-slate-50/50 border-l-4 border-transparent text-slate-700"
                }`}
                id={`student-item-${student.id}`}
              >
                <div className="flex gap-3 min-w-0">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold shrink-0 ${
                    isSelected ? "bg-blue-50 text-blue-700" : "bg-slate-100 text-slate-500"
                  }`}>
                    {student.name.charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-800 tracking-tight">
                        {student.name}
                      </span>
                      <span className="text-[10px] text-slate-400 shrink-0 font-medium">
                        {student.grade}학년 {student.classNum}반 {student.studentNum}번
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 truncate mt-0.5">
                      {getCategoryLabel(student.category)}
                    </div>
                    
                    {/* Status badge */}
                    <div className="flex items-center gap-1.5 mt-2">
                      {student.status === "done" ? (
                        <span className="flex items-center gap-0.5 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-700 bg-emerald-50 rounded-md">
                          <CheckCircle2 className="w-2.5 h-2.5" />
                          기록 생성됨
                        </span>
                      ) : student.status === "prompt_ready" ? (
                        <span className="flex items-center gap-0.5 px-1.5 py-0.5 text-[9px] font-semibold text-amber-700 bg-amber-50 rounded-md">
                          <Award className="w-2.5 h-2.5" />
                          프롬프트 준비됨
                        </span>
                      ) : (
                        <span className="flex items-center gap-0.5 px-1.5 py-0.5 text-[9px] font-semibold text-slate-600 bg-slate-100 rounded-md">
                          <User className="w-2.5 h-2.5" />
                          활동 초안 대기
                        </span>
                      )}
                      
                      {student.pdfFileName && (
                        <span className="px-1 py-0.5 text-[9px] font-semibold text-sky-700 bg-sky-50 rounded-md uppercase">
                          PDF 첨부됨
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (confirm(`${student.name} 학생 데이터를 삭제하시겠습니까?`)) {
                      onDeleteStudent(student.id);
                    }
                  }}
                  className="p-1 px-1.5 text-slate-400 hover:text-red-500 rounded hover:bg-slate-100 bg-transparent opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer duration-200"
                  title="학생 삭제"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

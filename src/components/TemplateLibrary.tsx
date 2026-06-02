import React, { useState } from "react";
import { PromptTemplate } from "../types";
import { FolderHeart, FileSpreadsheet, Copy, Check, Trash2, PlusCircle } from "lucide-react";
import { CATEGORIES } from "../data/templates";

interface TemplateLibraryProps {
  templates: PromptTemplate[];
  onSelectTemplate: (promptText: string) => void;
  onAddTemplate: (title: string, category: string, text: string) => void;
  onDeleteTemplate: (id: string) => void;
}

export default function TemplateLibrary({
  templates,
  onSelectTemplate,
  onAddTemplate,
  onDeleteTemplate
}: TemplateLibraryProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState("국어세특");
  const [newPromptText, setNewPromptText] = useState("");
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<string>("all");

  const filteredTemplates = activeCategoryFilter === "all"
    ? templates
    : templates.filter(t => {
        if (activeCategoryFilter === "세특") {
          return t.category.endsWith("세특");
        }
        if (activeCategoryFilter === "창체") {
          return t.category === "자율활동" || t.category === "동아리활동" || t.category === "진로활동";
        }
        return t.category === activeCategoryFilter;
      });

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleAddTemplateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newPromptText.trim()) return;

    onAddTemplate(newTitle, newCategory, newPromptText);
    setNewTitle("");
    setNewPromptText("");
    setIsAdding(false);
  };

  const getCategoryLabel = (val: string) => {
    return CATEGORIES.find(c => c.value === val)?.label || val;
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm flex flex-col h-full">
      {/* Header */}
      <div className="p-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <FolderHeart className="w-4 h-4 text-rose-500" />
          <h3 className="text-sm font-semibold text-slate-800">프롬프트 보관함</h3>
        </div>
        <button
          onClick={() => setIsAdding(!isAdding)}
          className="flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:text-blue-700 bg-transparent cursor-pointer"
          id="btn-toggle-add-template"
        >
          <PlusCircle className="w-3.5 h-3.5" />
          템플릿 추가
        </button>
      </div>

      {/* Add New Template Form */}
      {isAdding && (
        <form onSubmit={handleAddTemplateSubmit} className="p-4 border-b border-blue-100 bg-blue-50/10 space-y-3 animation-fade-in text-xs">
          <div>
            <label className="block text-[10px] uppercase tracking-wide font-semibold text-slate-500 mb-1">
              템플릿 이름
            </label>
            <input
              type="text"
              required
              placeholder="예: 과학 학술탐구 강화형"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              id="input-new-template-title"
            />
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-wide font-semibold text-slate-500 mb-1">
              카테고리 적용
            </label>
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              className="w-full px-2 py-1.5 border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              id="select-new-template-category"
            >
              {CATEGORIES.map(cat => (
                <option key={cat.value} value={cat.value}>{cat.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-wide font-semibold text-slate-400 mb-1">
              작성 가이드라인 프롬프트 지시어
            </label>
            <textarea
              required
              rows={4}
              placeholder="예: 1. 인공지능 신기술 윤리에 대한 논점을 포함해라.
2. 해결책을 찾는 구체적인 수학적 증명이나 기술적 한계 요소를 사실적으로 진술해라."
              value={newPromptText}
              onChange={(e) => setNewPromptText(e.target.value)}
              className="w-full p-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              id="textarea-new-template-prompt"
            />
          </div>
          <div className="flex gap-2 justify-end">
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="px-2 py-1 text-slate-500 hover:bg-slate-100 rounded-md cursor-pointer"
            >
              취소
            </button>
            <button
              type="submit"
              className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-md cursor-pointer font-medium"
              id="btn-save-new-template"
            >
              저장하기
            </button>
          </div>
        </form>
      )}

      {/* Filters */}
      <div className="px-4 py-2 border-b border-slate-100 flex gap-1.5 overflow-x-auto text-xs shrink-0 scrollbar-none">
        <button
          onClick={() => setActiveCategoryFilter("all")}
          className={`px-2.5 py-1 rounded-full cursor-pointer transition-colors ${
            activeCategoryFilter === "all"
              ? "bg-slate-800 text-white"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
          }`}
        >
          전체
        </button>
        <button
          onClick={() => setActiveCategoryFilter("세특")}
          className={`px-2.5 py-1 rounded-full cursor-pointer transition-colors ${
            activeCategoryFilter === "세특"
              ? "bg-blue-600 text-white"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
          }`}
        >
          세특 분야
        </button>
        <button
          onClick={() => setActiveCategoryFilter("창체")}
          className={`px-2.5 py-1 rounded-full cursor-pointer transition-colors ${
            activeCategoryFilter === "창체"
              ? "bg-amber-600 text-white"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
          }`}
        >
          창체 활동
        </button>
      </div>

      {/* Template List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/50">
        {filteredTemplates.length === 0 ? (
          <div className="text-center py-8 text-xs text-slate-400">
            필터에 해당하는 템플릿이 없습니다.
          </div>
        ) : (
          filteredTemplates.map((tpl) => (
            <div
              key={tpl.id}
              className="bg-white border border-slate-200 rounded-lg p-3 shadow-xs hover:border-slate-300 transition-colors group flex flex-col"
              id={`template-card-${tpl.id}`}
            >
              <div className="flex items-start justify-between gap-1.5 mb-1.5">
                <div>
                  <h4 className="text-xs font-bold text-slate-800 tracking-tight leading-snug">
                    {tpl.title}
                  </h4>
                  <div className="flex gap-1.5 mt-1 items-center">
                    <span className="text-[9px] font-semibold px-2 py-0.5 bg-slate-100 text-slate-600 rounded">
                      {getCategoryLabel(tpl.category)}
                    </span>
                    {tpl.isCustom && (
                      <span className="text-[9px] font-semibold px-2 py-0.5 bg-emerald-50 text-emerald-600 rounded border border-emerald-100 uppercase">
                        교사 저장됨
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    type="button"
                    onClick={() => handleCopy(tpl.id, tpl.promptText)}
                    className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded cursor-pointer"
                    title="프롬프트 복사"
                  >
                    {copiedId === tpl.id ? (
                      <Check className="w-3 h-3 text-emerald-500" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                  </button>
                  {tpl.isCustom && (
                    <button
                      type="button"
                      onClick={() => onDeleteTemplate(tpl.id)}
                      className="p-1 text-slate-400 hover:text-red-500 hover:bg-slate-50 rounded cursor-pointer"
                      title="템플릿 삭제"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              <p className="text-slate-500 text-[10.5px] leading-relaxed line-clamp-3 bg-slate-50 border border-slate-100 rounded p-1.5 font-mono select-all">
                {tpl.promptText}
              </p>

              <button
                type="button"
                onClick={() => onSelectTemplate(tpl.promptText)}
                className="mt-2 w-full text-center py-1 text-[10.5px] font-semibold text-blue-600 bg-blue-50/50 hover:bg-blue-50 border border-blue-100/30 hover:border-blue-100 rounded-md cursor-pointer transition-colors flex items-center justify-center gap-1"
                id={`btn-load-template-${tpl.id}`}
              >
                <FileSpreadsheet className="w-3 h-3" />
                이 가이드라인 불러오기
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Increase JSON payload size limits to safely transfer PDF base64 data
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// 1. Endpoint: Generate Customized AI Prompt based on Student Description & Optional PDF Details
app.post("/api/gemini/generate-prompt", async (req, res) => {
  const { category, description, pdfBase64 } = req.body;
  
  if (!description) {
    return res.status(400).json({ error: "학생 활동 설명이 필요합니다." });
  }

  try {
    const contents: any[] = [];
    let textPrompt = `아래 과목/분야와 교사의 활동 설명(및 첨부된 학생 탐구 PDF 보고서 내용)을 바탕으로, 이 설명을 '학교생활기록부 대입 공정성 강화 방안 및 기재 가이드라인'에 부합하면서도 학생의 학업적 차별성과 원천적 노력도가 고스란히 묻어나는 고품질 생활기록부 문장으로 서술하는 데 최적화된 특화 'AI 작성 가이드라인 프롬프트'를 만들어줘.

[과목 / 분야]
${category || '세부능력 및 특기사항(세특)'}

[교사 작성 학생 활동 설명]
${description}`;

    if (pdfBase64) {
      textPrompt += `\n\n[첨부된 학생 활동 PDF 보고서 자료]\n이 PDF에 기재된 학생의 구체적 탐구 과정, 수치 변화, 적용된 수학/과학 공식이나 논리적 설계, 유의미한 분석 결과 등에서 타인과 차별화되는 고유한 학술 인용 사실을 최종 생기부 작성 프롬프트 가이드라인 지침에 필수 반영될 요소로 구체적으로 추려내라.`;
      contents.push({
        inlineData: {
          mimeType: "application/pdf",
          data: pdfBase64
        }
      });
    }

    textPrompt += `\n\n[출력 요구사안]
실제 학생의 생활기록부 완결 문구를 직접 가공해 기재하는 대신, 본 활동과 PDF 보고서에서 도출해낼 수 있는 고유한 탐구 및 역량을 최종 생기부를 집필하는 AI가 취해야 할 정교하고 실질적인 작성 지침 가이드라인(한국어)으로 생성해줘. (번호 리스트 형식으로 3~5개 지침 목록 구성)
예시 항목:
1. 문체 및 작성 기조 규칙 (예: "~함/임" 종결, 교사 관점의 3인칭 객관적 어투)
2. PDF 자료 또는 보고서 활동에 기재된 구체적 학술 명칭 및 분석 수치 반영 규칙 (학생 고유의 차별성 강조)
3. 주도적 연구 역량 및 문제 해결 노력 상세화 규칙
4. 대입 기재 부적합 및 금지 어휘 배제 규칙

이 작성 가이드라인은 추후 실제 최종 생활기록부 문단을 생성할 때 전제 입력 규칙으로 온전히 사용되므로, 단순 칭찬이나 모호한 조언 성격을 피해 AI가 직관적으로 따를 수 있는 명확한 지시문 형태로 작성할 것.`;

    contents.push({ text: textPrompt });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: { parts: contents },
      config: {
        systemInstruction: "당신은 한국 고등학교의 생활기록부(생기부) 기재 지침과 훈령 가이드라인을 완벽하게 파악하고 있는 수석 교사이자 장학사입니다.",
      },
    });

    res.json({ prompt: response.text });
  } catch (error: any) {
    console.error("Generate Prompt Error:", error);
    res.status(500).json({ error: error.message || "프롬프트 생성 중 오류가 발생했습니다." });
  }
});

// 2. Endpoint: Generate Student Record based on prompt, description and attached PDF base64
app.post("/api/gemini/generate-record", async (req, res) => {
  const { studentName, category, description, customPrompt, pdfBase64 } = req.body;

  if (!studentName) {
    return res.status(400).json({ error: "학생 이름이 필요합니다." });
  }

  try {
    const contents: any[] = [];
    
    let textPrompt = `너는 한국 고등학교의 생활기록부 기재 전문가이다. 
아래 제공된 '학생 관찰 사항'과 교사가 조율한 '생활기록부 작성 맞춤 프롬프트 가이드라인'을 토대로, 교육부 훈령 가이드라인을 철저히 반영하여 공정하고 구체적이며 완성도 높은 생활기록부 기재 문장(세부능력 및 특기사항 등)을 텍스트로 생성하라.

---
[학생 정보]
이름: ${studentName}
과목/분야: ${category || '세부능력 및 특기사항(세특)'}
교사 작성 관찰 설명: ${description || '입력 없음'}

[맞춤형 작성 프롬프트 가이드라인]
${customPrompt || '생활기록부 기재 방식에 맞춰 객관적 사실과 성장 모습을 상세히 작성할 것.'}
---

[필수 작성 지침 및 규칙]
1. 제3자 교사 관점에서 관찰 사실과 성장 내용을 객관적으로 서술하며, 모든 문장의 어미는 절제된 한국어 개조식 서술형인 '~함', '~임', '~를 보임' 등으로 작성해야 한다 (존댓말, '~했음' 등 혼용 금지).
2. 학교 외 활동, 사교육 유발 요인, 교외 수상 경력, 공인 어학 성적 등 학생생활기록부 기재 금지 사항은 완벽히 제외한다.
3. 추상적인 칭찬('매우 영리하고 사교성이 좋음')보다는 구체적인 사건과 학업적 노력('~에 대해 의문을 갖고 관련 도서를 빌려 탐구하여 발표함')을 중심으로 서술하라.
4. 분량은 가독성을 위해 단락 나누기 없이 한 호흡의 줄글 문단으로 450~550자(공백 포함) 내외가 되도록 요약/정리하여 실제 나이스(NEIS) 시스템에 그대로 입력할 수 있도록 하라.
5. 마크다운 기호(예: #, **, - 등) 및 부가 머리말이나 꼬리말은 절대 포함하지 말고, 오직 바로 복사해서 붙여넣을 수 있는 원문 한글 텍스트 줄글만 출력해라.`;

    if (pdfBase64) {
      textPrompt += `\n\n[학생 첨부자료 (업로드된 PDF 보고서/포트폴리오 내용)]\n교사가 추가로 첨부해준 학생 활동 PDF 파일 데이터 분석 내용입니다. 이 파일 내용에서 학생이 본인이 작성한 탐구 세부과제명, 사용한 이론적 배경/공식, 수치적 변화 및 설문 결과, 결론 등 다른 학생들과 차별화되는 고유한 학문적 탐구 활동을 핵심 사실 위주로 구체적으로 인용 또는 묘사하여 생활기록부에 함께 녹여내라. 단순한 제출 사실 서술을 넘어, 구체적으로 어떤 노력 과정과 주도성을 보였는지 구체적으로 밝혀줄 것.`;
      
      contents.push({
        inlineData: {
          mimeType: "application/pdf",
          data: pdfBase64
        }
      });
    }

    contents.push({ text: textPrompt });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: { parts: contents },
      config: {
        systemInstruction: "고등학교 생활기록부 기재 요령 가이드라인을 엄격히 준수하는 생활기록부 자동 기재 서술 지원 도구입니다. 감정적 서술이나 마크다운 서식을 제거하고 오직 '~함' 종결 어미로 마치는 완성도 높은 한국어 텍스트 문단만 출력합니다.",
      },
    });

    res.json({ record: response.text });
  } catch (error: any) {
    console.error("Generate Record Error:", error);
    res.status(500).json({ error: error.message || "생활기록부 생성 중 오류가 발생했습니다." });
  }
});

// 3. Endpoint: AI Refine Record 문구 실시간 다듬기 및 교열
app.post("/api/gemini/refine-record", async (req, res) => {
  const { currentRecord, instruction } = req.body;

  if (!currentRecord) {
    return res.status(400).json({ error: "정제할 텍스트가 필요합니다." });
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `아래의 고등학교 생활기록부 문구를 분석하여, 교사의 '정제 지시사항'을 완벽하게 적용한 정교한 문구로 개정해줘.

---
[현재 생활기록부 문구]
${currentRecord}

[교사의 교열 지시사항]
${instruction}
---

[작성 수칙 (절대엄수)]
1. 반드시 문장의 어투는 '~함', '~임', '~를 유도함'의 단정형, 개조식 어조를 끝까지 고수할 것 (존댓말이나 에세이체 금지).
2. 교육부 규정에 저촉되는 외래 교외 성과, 사교육, 영재교육, 수상경력 등의 금지 단어는 제외할 것.
3. 탐구 실험 제목, 구체적 도서명 등의 사실 관계는 그대로 보전할 것.
4. 마크다운 글머리표(-, *, ** 등)나 부가적인 AI 설명 멘트는 일절 출력하지 말고, 교사가 복사해서 즉시 생활기록부에 넣을 수 있는 '순수 텍스트 본문 단락'만 출력해라.`,
      config: {
        systemInstruction: "생활기록부 훈령 및 기재 금지사항을 관리하는 인사이트 높은 교열관입니다.",
      }
    });

    res.json({ refinedRecord: response.text });
  } catch (error: any) {
    console.error("Refine Record Error:", error);
    res.status(500).json({ error: error.message || "문장 가다듬기 중 오류가 발생했습니다." });
  }
});

// Vite/Express full-stack binding async bootloader
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server started on port ${PORT}`);
  });
}

startServer();


import { GoogleGenAI } from "@google/genai";
import { PayrollRun } from "../types";

const initAI = () => {
  if (!process.env.API_KEY) {
    console.warn("Gemini API Key is missing.");
    return null;
  }
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

export const analyzePayroll = async (payroll: PayrollRun): Promise<string> => {
  const ai = initAI();
  if (!ai) return "Layanan AI Tidak Tersedia (API Key Hilang)";

  const summary = {
    month: payroll.month,
    totalPayout: payroll.slips.reduce((acc, curr) => acc + curr.finalSalary, 0),
    totalEmployees: payroll.slips.length,
    highAbsentees: payroll.slips.filter(s => s.absentDays > 2).map(s => s.employeeName),
    totalLoanDeductions: payroll.slips.reduce((acc, curr) => acc + curr.loanDeduction, 0)
  };

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Analyze payroll: ${JSON.stringify(summary)}. Provide executive summary in Bahasa Indonesia (max 150 words). Focus on anomalies and financial health. Use Rupiah for currency.`,
    });
    return response.text || "Tidak ada analisis yang dihasilkan.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Gagal menghasilkan analisis.";
  }
};

export const comparePayrolls = async (current: PayrollRun, previous: PayrollRun): Promise<string> => {
  const ai = initAI();
  if (!ai) return "AI Tidak Tersedia";

  const data = {
    currentMonth: current.month,
    currentTotal: current.slips.reduce((a, b) => a + b.finalSalary, 0),
    previousMonth: previous.month,
    previousTotal: previous.slips.reduce((a, b) => a + b.finalSalary, 0),
    employeeCountDiff: current.slips.length - previous.slips.length
  };

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Compare these two payroll runs: ${JSON.stringify(data)}. Explain the variance in Bahasa Indonesia. Use markdown.`,
    });
    return response.text || "Tidak ada perbandingan tersedia.";
  } catch (error) {
    return "Perbandingan gagal.";
  }
};

export const askAI = async (query: string, context: any): Promise<string> => {
  const ai = initAI();
  if (!ai) return "AI Tidak Tersedia";

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Context: ${JSON.stringify(context)}. User Question: ${query}. Answer helpful and concise in Bahasa Indonesia. Use Rupiah for currency.`,
    });
    return response.text || "Saya tidak mengerti pertanyaan itu.";
  } catch (error) {
    return "Error memproses permintaan.";
  }
};
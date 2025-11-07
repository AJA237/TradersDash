import { GoogleGenAI } from "@google/genai";
import type { Trade, TraderStage } from '../types';

export const getAIAssistantInsight = async (trade: Trade): Promise<string> => {
  // Fix: Add defensive checks for optional array properties to prevent crashes on legacy data.
  const feedbackText = (trade.feedback || [])
    .map(fb => `- ${fb.question}\n  - ${fb.answer}`)
    .join('\n');

  const tradeDetails = `
- Date: ${new Date(trade.date).toLocaleDateString()}
- Pair: ${trade.pair || 'N/A'}
- Direction: ${trade.direction}
- Result: ${trade.result}
- P&L: $${(trade.pnl || 0).toFixed(2)}
- R:R: ${trade.rr || 'N/A'}
- Strategy Checklist: ${(trade.strategyChecklist || []).join(', ')}
- Mindset Tags: ${(trade.mindsetTags || []).join(', ')}
- User's Journal & Bio-Feedback:
${feedbackText}
`;

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-pro',
        contents: `
            You are a professional trading coach. Analyze the following trade journal entry and provide constructive feedback. 
            Focus on potential cognitive biases (like FOMO, recency bias), adherence to the stated strategy, and risk management. 
            Keep the feedback concise, empathetic, and actionable. Do not be generic.

            Trade Details:
            ${tradeDetails}
        `,
    });

    return response.text;
  } catch (error)
 {
    console.error("Error calling Gemini API:", error);
    return "There was an error getting insight from the AI Coach. Please check your API key and network connection.";
  }
};

interface AdherenceData {
    overallScore: number;
    risk: { score: number };
    session: { score: number };
    pair: { score: number };
    setup: { score: number };
    avgRating: { score: number };
}

export const getAIEvolutionInsight = async (stage: TraderStage, data: AdherenceData): Promise<string> => {
    const prompt = `
You are a professional trading coach. The user has selected their current trading stage and the app has calculated a 'Plan Adherence Score' based on their actual trading data.
Your task is to provide a "Gap Analysis" comparing their self-assessment ('Feel') with their data ('Real').

USER'S SELF-ASSESSMENT:
- Selected Stage: "${stage}"

APP'S DATA-DRIVEN ASSESSMENT:
- Overall Plan Adherence Score: ${data.overallScore.toFixed(0)}%
- Risk Rule Adherence: ${data.risk.score.toFixed(0)}% (Of losing trades, this many followed the user's max risk rule)
- Session Rule Adherence: ${data.session.score.toFixed(0)}% (Trades taken during their defined core market sessions)
- Pair Rule Adherence: ${data.pair.score.toFixed(0)}% (Trades on their defined core currency pairs)
- Setup Consistency: ${data.setup.score.toFixed(0)}% (Trades that used one of their pre-defined strategy checklist tags)
- Average Self-Rated Trade Quality: ${data.avgRating.score.toFixed(1)}/10

Based on this, provide a concise, empathetic, and actionable insight.

If the data strongly supports their selected stage, confirm it and encourage them.
Example for good alignment: "Your data confirms your assessment. Your high Plan Adherence Score (${data.overallScore.toFixed(0)}%) and consistent high trade ratings show you are operating with strong discipline. This is the hallmark of 'Conscious Competence.' Keep it up."

If the data conflicts with their selection, gently point out the discrepancy and suggest a specific area for focus. Frame the lower-adherence stage as a necessary part of the journey.
Example for misalignment: "You've selected 'Conscious Competence,' which is defined by consistency. Your data shows a Plan Adherence Score of ${data.overallScore.toFixed(0)}%, with particular struggles in session discipline (${data.session.score.toFixed(0)}% adherence). This pattern of knowing the rules but not yet following them perfectly is the exact definition of 'Conscious Incompetence' (Stage 2). To bridge this gap, let's focus on your 'Session Rule' for the next 10 trades."

Be specific, using the data provided. Do not be generic. The user is a professional, so be direct but constructive.
`;

    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-pro',
            contents: prompt,
        });
        return response.text;
    } catch (error) {
        console.error("Error calling Gemini API for evolution insight:", error);
        return "There was an error getting insight from the AI Coach. Please check your API key and network connection.";
    }
};

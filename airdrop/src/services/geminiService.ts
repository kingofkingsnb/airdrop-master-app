import { GoogleGenAI, Type } from "@google/genai";
import { Airdrop, Network, Category } from "../types";
import { Language } from "../translations.ts";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function analyzeScreenshot(base64Image: string, airdrop: Airdrop, previousResult?: any) {
  const imageData = base64Image.split(",")[1] || base64Image;
  const result = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [{
      role: "user",
      parts: [
        {
          inlineData: {
            mimeType: "image/png",
            data: imageData,
          },
        },
        {
          text: `Act as a Top-Tier Crystal Ball Crypto Researcher for the project: ${airdrop.name}. 
          
          Analyze this dashboard screenshot for specific data points (Points, Rank, Referrals, Level, Balance).
          
          PREVIOUS RECORD: ${previousResult ? previousResult.extractedPoints : 'None'}
          
          Provide a NO-CONFUSION, ADVANCED report:
          1. LIST EXTRACTED DATA: What exactly did you see in the image?
          2. TOKEN ESTIMATION LOGIC: Explain clearly (e.g. "We are seeing 1 Token per 10K Points based on 2026 Season 2 metrics").
          3. TGE & BULL MARKET CALCULATION: Honest, data-backed estimates.
          4. RESEARCH NOTE: Write a detailed guide in Hinglish (Hindi + English) explaining:
             - Is this a good standing? 
             - How to use the strategies below.
             - Reality check on Millionaire/Billionaire cases.
          5. ACTION ITEMS: Specific steps to reach the next tier (e.g. "Increase Profit per hour to 2M").
          6. FIVE SCENARIOS: Calculate Worst, Average, Bull, Millionaire, and Billionaire with Tokens, Price, USD, and INR (1 USD = 85 INR).
          7. PROGRESS: Mention if the points have increased since the previous record.
          
          Return the output strictly in JSON format.`,
        },
      ],
    }],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          score: { type: Type.NUMBER },
          estimatedTokens: { type: Type.STRING },
          estimatedUSD: { type: Type.STRING },
          bullPriceUSD: { type: Type.STRING },
          researchNote: { type: Type.STRING },
          extractedPoints: { type: Type.STRING },
          extractedRank: { type: Type.STRING },
          actionItems: { type: Type.ARRAY, items: { type: Type.STRING } },
          scenarios: {
            type: Type.OBJECT,
            properties: {
              worst: { 
                type: Type.OBJECT, 
                properties: { tokens: { type: Type.STRING }, price: { type: Type.STRING }, totalUSD: { type: Type.STRING }, totalINR: { type: Type.STRING } },
                required: ["tokens", "price", "totalUSD", "totalINR"]
              },
              average: { 
                type: Type.OBJECT, 
                properties: { tokens: { type: Type.STRING }, price: { type: Type.STRING }, totalUSD: { type: Type.STRING }, totalINR: { type: Type.STRING } },
                required: ["tokens", "price", "totalUSD", "totalINR"]
              },
              bull: { 
                type: Type.OBJECT, 
                properties: { tokens: { type: Type.STRING }, price: { type: Type.STRING }, totalUSD: { type: Type.STRING }, totalINR: { type: Type.STRING } },
                required: ["tokens", "price", "totalUSD", "totalINR"]
              },
              millionaire: { 
                type: Type.OBJECT, 
                properties: { tokens: { type: Type.STRING }, price: { type: Type.STRING }, totalUSD: { type: Type.STRING }, totalINR: { type: Type.STRING } },
                required: ["tokens", "price", "totalUSD", "totalINR"]
              },
              billionaire: { 
                type: Type.OBJECT, 
                properties: { tokens: { type: Type.STRING }, price: { type: Type.STRING }, totalUSD: { type: Type.STRING }, totalINR: { type: Type.STRING } },
                required: ["tokens", "price", "totalUSD", "totalINR"]
              },
            },
            required: ["worst", "average", "bull", "millionaire", "billionaire"]
          }
        },
        required: ["score", "estimatedTokens", "estimatedUSD", "bullPriceUSD", "researchNote", "actionItems", "scenarios", "extractedPoints"],
      },
    }
  });

  const parsed = JSON.parse(result.text);
  return {
    ...parsed,
    previousPoints: previousResult?.extractedPoints,
    lastUpdated: new Date().toISOString()
  };
}

export async function askGlobalExpert(query: string, farmedProgress: any, allAirdrops: Airdrop[], language: Language = Language.EN) {
  const langPrompt = language === Language.HI 
    ? "Provide responses in Hindi (Hinglish). Use Hindi script mostly but keep technical terms in English." 
    : "Provide responses in clear, professional English.";

  const context = `You are the Orbital Global AI Strategist. You have real-time access to the user's entire airdrop portfolio.
  
  CURRENT PORTFOLIO SUMMARY:
  ${Object.entries(farmedProgress).map(([id, stats]: [any, any]) => {
    const ad = allAirdrops.find(a => a.id === id);
    return `- ${ad?.name}: ${stats.extractedPoints} points, Rank: ${stats.extractedRank}, Est. Claim: ${stats.estimatedUSD}`;
  }).join('\n')}
  
  Provide high-end strategic advice. ${langPrompt} Focus on:
  1. Time Management: Which project to focus on based on current points?
  2. Next Goals: Specific values to reach for higher tiers.
  3. Market Sentiment for April 2026.
  
  User Query: ${query}`;

  const result = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [{ role: "user", parts: [{ text: context }] }],
  });

  return result.text;
}

export async function fetchLatestAirdrops(language: Language = Language.EN): Promise<Airdrop[]> {
  const langPrompt = language === Language.HI 
    ? "Provide all content (description, guide, tips) in Hindi (Hinglish). Use Hindi script for common text but keep project technical terms in English."
    : "Provide all content in English.";

  const prompt = `Research and list 15 trending, new, and legitimate crypto airdrops as of April 28, 2026.
  It is CRITICAL that you provide UP-TO-DATE information for the current 2026 season. 
  
  ${langPrompt}
  
  Exhaustively cover these categories: 
  - ${Category.TMA} (Telegram Mini-Apps like Hamster Kombat S2, Blum, Major, Dropee, Catizen)
  - ${Category.DEPIN} (Grass, Io.net, Nosana, Helium sub-DAOs, Dawn, etc.)
  - ${Category.TESTNET} (Berachain v2, Monad, Movement, Aleo, Fuel, etc.)
  - ${Category.POINTS} (EigenLayer next phases, Ether.fi, Linea Park, Scroll, etc.)
  - ${Category.FREE} & ${Category.INVEST} (Standard on-chain opportunities)
  - ${Category.NODE} & ${Category.SOCIAL}
  
  Cover all these networks: ${Object.values(Network).join(", ")}.
  
  For each airdrop, provide:
  - id, name, network, category, description, potentialValue, status
  - bullMarketPotential: Estimated USD value of an average allocation.
  - requiredInvest: Specify the exact amount needed.
  - phases: List 3-4 CURRENT and FUTURE phases with realistic 2026 dates.
  - multiplierStrategy: Specific steps to multiply allocation.
  - commonMistakes: List 3-4 specific mistakes to avoid.
  - isTrending: Set true for 5-6 top trending projects.
  - activeFarmers: Provide a realistic number of active users (e.g., 500k to 50M for TMA, 10k to 2M for others).
  - botLink: If it's a Telegram Mini-App, provide the t.me link.
  - websiteLink: For on-chain projects, provide the official link.
  - dailyTasks: A list of 3-5 tasks (id, title, type: 'daily' or 'once').
  - tags: A list of 3-4 specific tags (e.g., "Tap", "Social", "Staking", "Node", "Zk-Rollup", "DePIN").
  - guide: Comprehensive "Part-wise" Markdown instructions. Use a mix of English and Hindi (Hinglish).
  
  Return strictly as a JSON array of Airdrop objects.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              name: { type: Type.STRING },
              network: { type: Type.STRING, enum: Object.values(Network) },
              category: { type: Type.STRING, enum: Object.values(Category) },
              description: { type: Type.STRING },
              potentialValue: { type: Type.STRING },
              status: { type: Type.STRING, enum: ["Live", "Upcoming"] },
              requiredInvest: { type: Type.STRING },
              phases: { type: Type.ARRAY, items: { type: Type.STRING } },
              multiplierStrategy: { type: Type.STRING },
              commonMistakes: { type: Type.ARRAY, items: { type: Type.STRING } },
              difficulty: { type: Type.STRING, description: "Perceived difficulty level (Easy, Medium, Hard)" },
              isTrending: { type: Type.BOOLEAN },
              activeFarmers: { type: Type.NUMBER },
              tags: { type: Type.ARRAY, items: { type: Type.STRING } },
              guide: { type: Type.STRING },
              botLink: { type: Type.STRING },
              websiteLink: { type: Type.STRING },
              dailyTasks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    title: { type: Type.STRING },
                    type: { type: Type.STRING, enum: ["daily", "once"] },
                    reward: { type: Type.STRING },
                  },
                  required: ["id", "title", "type"]
                }
              }
            },
            required: ["id", "name", "network", "category", "description", "potentialValue", "status", "guide"],
          },
        },
      },
    });

    let text = response.text;
    // Sanitize in case it's wrapped in triple backticks even with responseMimeType
    if (text.startsWith("```json")) {
      text = text.substring(7, text.length - 3);
    } else if (text.startsWith("```")) {
      text = text.substring(3, text.length - 3);
    }
    
    return JSON.parse(text);
  } catch (error) {
    console.error("fetchLatestAirdrops error:", error);
    // Return empty array to trigger the fallback in the UI
    return [];
  }
}

export async function askAirdropExpert(query: string, airdrop: Airdrop, progress?: any, language: Language = Language.EN): Promise<string> {
  const langPrompt = language === Language.HI 
    ? "Provide advice in Hindi (Hinglish). Use Hindi script for general advice but keep technical crypto terms in English." 
    : "Provide advice in clear, professional English.";

  const context = `You are an expert crypto airdrop analyst. You are discussing the project: ${airdrop.name} on ${airdrop.network}.
  Project Status: ${airdrop.status}
  Category: ${airdrop.category}
  Description: ${airdrop.description}
  Multiplier Strategy: ${airdrop.multiplierStrategy || "Farming points and daily engagement."}
  Common Mistakes: ${airdrop.commonMistakes?.join(", ") || "Missing snapshots, low activity."}
  
  User's Current Progress Analysis:
  ${progress ? `- Recorded Value: ${progress.estimatedUSD}\n- Bull Market Potential: ${progress.bullPriceUSD}\n- Expert Note: ${progress.researchNote}` : "User hasn't uploaded progress yet."}
  
  Provide high-quality, professional, and accurate advice. ${langPrompt} Focus on strategies for maximum allocation (Multiplier Steps) and realistic price predictions.`;

  const result = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [{ role: "user", parts: [{ text: `${context}\n\nUser Question: ${query}` }] }],
  });

  return result.text;
}


import "dotenv/config";
import express from "express";
import crypto from "node:crypto";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { WebSocketServer, WebSocket } from "ws";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === "production";

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured in the server environment.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function stripDataUrlPrefix(raw: string): string {
  const idx = raw.indexOf(",");
  return idx !== -1 ? raw.slice(idx + 1) : raw;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "15mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, service: "tavis-super-app", timestamp: Date.now() });
  });

  // 1. Founder Master PIN optional env verification (timing-safe SHA-256 comparison)
  app.post("/api/founder/check-env-pin", (req, res) => {
    const envPin = (process.env.FOUNDER_MASTER_PIN || "").trim();
    if (!envPin) {
      return res.json({ hasEnvPin: false, valid: false });
    }
    const candidate = typeof req.body?.pin === "string" ? req.body.pin.trim() : "";
    if (!candidate) {
      return res.json({ hasEnvPin: true, valid: false });
    }
    const expectedHash = crypto.createHash("sha256").update(envPin).digest();
    const actualHash = crypto.createHash("sha256").update(candidate).digest();
    const valid = crypto.timingSafeEqual(expectedHash, actualHash);
    return res.json({ hasEnvPin: true, valid });
  });

  // 2. AI Search & Photo Snap Matching across 100+ languages
  app.post("/api/ai/search", async (req, res) => {
    try {
      const queryText = typeof req.body?.query === "string" ? req.body.query.trim() : "";
      const imageBase64 = typeof req.body?.imageBase64 === "string" ? req.body.imageBase64 : "";
      const mimeType = typeof req.body?.mimeType === "string" ? req.body.mimeType : "image/jpeg";
      const targetLanguage =
        typeof req.body?.targetLanguage === "string" ? req.body.targetLanguage : "English";

      if (!queryText && !imageBase64) {
        return res.status(400).json({ error: "Provide a search query or snap a photo first." });
      }

      const ai = getAiClient();
      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
      if (imageBase64) {
        parts.push({
          inlineData: {
            mimeType,
            data: stripDataUrlPrefix(imageBase64),
          },
        });
      }
      parts.push({
        text: `Analyze this TAVIS global commerce request (${queryText || "Photo search"}) and respond in ${targetLanguage}. Detect the input language and recommend the best marketplace hub (factories, shopkeepers, resellers, or workers) plus wholesale/retail price guidance.`,
      });

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: { parts },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              detectedLanguage: { type: Type.STRING },
              translatedQuery: { type: Type.STRING },
              recommendedCategory: {
                type: Type.STRING,
                enum: ["factories", "shopkeepers", "resellers", "workers"],
              },
              suggestedPriceUsd: { type: Type.NUMBER },
              summary: { type: Type.STRING },
              keywords: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: [
              "detectedLanguage",
              "translatedQuery",
              "recommendedCategory",
              "suggestedPriceUsd",
              "summary",
              "keywords",
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim());
      return res.json(parsed);
    } catch (err) {
      const message = err instanceof Error ? err.message : "AI search request failed.";
      return res.status(500).json({ error: message });
    }
  });

  // 3. Instant 100+ Language AI Translator
  app.post("/api/ai/translate", async (req, res) => {
    try {
      const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
      const targetLanguage =
        typeof req.body?.targetLanguage === "string" ? req.body.targetLanguage : "English";
      const context = typeof req.body?.context === "string" ? req.body.context : "global trade";

      if (!text) {
        return res.status(400).json({ error: "Text to translate is required." });
      }

      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: `Translate the following ${context} text naturally into ${targetLanguage}. Detect the source language too.\n\nText: "${text}"`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              detectedLanguage: { type: Type.STRING },
              translatedText: { type: Type.STRING },
            },
            required: ["detectedLanguage", "translatedText"],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim());
      return res.json(parsed);
    } catch (err) {
      const message = err instanceof Error ? err.message : "AI translation failed.";
      return res.status(500).json({ error: message });
    }
  });

  // 4. Voice Search & Creator Audio Transcription / Royal Voice Polish
  app.post("/api/ai/transcribe", async (req, res) => {
    try {
      const audioBase64 = typeof req.body?.audioBase64 === "string" ? req.body.audioBase64 : "";
      const mimeType = typeof req.body?.mimeType === "string" ? req.body.mimeType : "audio/webm";
      const targetLanguage =
        typeof req.body?.targetLanguage === "string" ? req.body.targetLanguage : "English";
      const mode = typeof req.body?.mode === "string" ? req.body.mode : "search";

      if (!audioBase64) {
        return res.status(400).json({ error: "Audio payload is required." });
      }

      const ai = getAiClient();
      const transcriptionRes = await ai.models.generateContent({
        model: "gemini-3.5-transcribe",
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: stripDataUrlPrefix(audioBase64),
              },
            },
            { text: "Transcribe this spoken audio accurately in its original language." },
          ],
        },
      });

      const rawTranscript = (transcriptionRes.text ?? "").trim();
      if (!rawTranscript) {
        return res.json({
          transcript: "",
          translatedText: "",
          royalScript: "",
        });
      }

      const enhanceRes = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents:
          mode === "creator"
            ? `Polish this spoken creator pitch into a crisp, confident, royal executive voice script and translate into ${targetLanguage}: "${rawTranscript}"`
            : `Translate this spoken marketplace search query into ${targetLanguage} cleanly: "${rawTranscript}"`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              translatedText: { type: Type.STRING },
              royalScript: { type: Type.STRING },
            },
            required: ["translatedText", "royalScript"],
          },
        },
      });

      const enhanced = JSON.parse((enhanceRes.text ?? "{}").trim());
      return res.json({
        transcript: rawTranscript,
        translatedText: enhanced.translatedText || rawTranscript,
        royalScript: enhanced.royalScript || rawTranscript,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Audio transcription failed.";
      return res.status(500).json({ error: message });
    }
  });

  // 5. Year 2050 Auto-Cash VIP Storefront Builder (10-second AI store generation)
  app.post("/api/ai/store-launch", async (req, res) => {
    try {
      const prompt = typeof req.body?.prompt === "string" ? req.body.prompt.trim() : "";
      const imageBase64 = typeof req.body?.imageBase64 === "string" ? req.body.imageBase64 : "";
      const mimeType = typeof req.body?.mimeType === "string" ? req.body.mimeType : "image/jpeg";
      const targetLanguage =
        typeof req.body?.targetLanguage === "string" ? req.body.targetLanguage : "English";
      const continent = typeof req.body?.continent === "string" ? req.body.continent : "Asia";
      const city = typeof req.body?.city === "string" ? req.body.city : "Global Hub";

      if (!prompt && !imageBase64) {
        return res
          .status(400)
          .json({ error: "Provide a product description or snap a product photo to build your VIP Store." });
      }

      const ai = getAiClient();
      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
      if (imageBase64) {
        parts.push({
          inlineData: {
            mimeType,
            data: stripDataUrlPrefix(imageBase64),
          },
        });
      }
      parts.push({
        text: `Build a complete Year 2050 Auto-Cash VIP Storefront for this merchant in ${city} (${continent}). Input pitch: "${prompt || "Photo-captured product"}". Localize the tagline and product description into ${targetLanguage}, choose the closest marketplace category (factories, shopkeepers, resellers, workers), and propose realistic retail and wholesale USD prices.`,
      });

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: { parts },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              storeName: { type: Type.STRING },
              tagline: { type: Type.STRING },
              productTitle: { type: Type.STRING },
              localizedDescription: { type: Type.STRING },
              category: {
                type: Type.STRING,
                enum: ["factories", "shopkeepers", "resellers", "workers"],
              },
              suggestedPriceUsd: { type: Type.NUMBER },
              wholesalePriceUsd: { type: Type.NUMBER },
            },
            required: [
              "storeName",
              "tagline",
              "productTitle",
              "localizedDescription",
              "category",
              "suggestedPriceUsd",
              "wholesalePriceUsd",
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim());
      return res.json(parsed);
    } catch (err) {
      const message = err instanceof Error ? err.message : "AI Storefront Builder failed.";
      return res.status(500).json({ error: message });
    }
  });

  // 6. TAVIS Aura 2050 Autonomous Deal Negotiator
  app.post("/api/ai/aura-negotiate", async (req, res) => {
    try {
      const itemTitle = typeof req.body?.itemTitle === "string" ? req.body.itemTitle.trim() : "";
      const sellerName = typeof req.body?.sellerName === "string" ? req.body.sellerName.trim() : "Supplier";
      const targetPriceUsd = Number(req.body?.targetPriceUsd) || 50;
      const userOffer = typeof req.body?.userOffer === "string" ? req.body.userOffer.trim() : "";
      const targetLanguage =
        typeof req.body?.targetLanguage === "string" ? req.body.targetLanguage : "English";

      if (!itemTitle) {
        return res.status(400).json({ error: "Item title is required for TAVIS Aura negotiation." });
      }

      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: `You are TAVIS Aura 2050, an autonomous global trade negotiation agent representing the buyer in ${targetLanguage}. Item: "${itemTitle}" from "${sellerName}" listed at $${targetPriceUsd} USD. Buyer note: "${userOffer || "Request best Safe Escrow wholesale deal & fast dispatch"}". Propose a fair counter-offer USD price (typically 8%–14% below list for bulk/prompt escrow), clear delivery terms, and an executive summary in ${targetLanguage}.`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              recommendedOfferUsd: { type: Type.NUMBER },
              savingsUsd: { type: Type.NUMBER },
              escrowTerms: { type: Type.STRING },
              negotiationMessage: { type: Type.STRING },
            },
            required: ["recommendedOfferUsd", "savingsUsd", "escrowTerms", "negotiationMessage"],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim());
      return res.json(parsed);
    } catch (err) {
      const message = err instanceof Error ? err.message : "TAVIS Aura negotiation failed.";
      return res.status(500).json({ error: message });
    }
  });

  // 7. Ultra-HD AI Studio Kinetic Subtitles & Viral Hook Generator
  app.post("/api/ai/studio-script", async (req, res) => {
    try {
      const prompt = typeof req.body?.prompt === "string" ? req.body.prompt.trim() : "";
      const targetLanguage =
        typeof req.body?.targetLanguage === "string" ? req.body.targetLanguage : "English";
      const templateName =
        typeof req.body?.templateName === "string" ? req.body.templateName : "Luxury Sovereign Gold";

      if (!prompt) {
        return res.status(400).json({ error: "Enter a video topic or pitch to generate AI kinetic subtitles." });
      }

      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: `You are TAVIS Ultra-HD Viral Video Director. Create short kinetic screen subtitle lines (4 punchy lines, max 8 words each), a viral hook title, 4 concise hashtags, and a polished royal voiceover script in ${targetLanguage} matching the "${templateName}" style for: "${prompt}".`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              hookTitle: { type: Type.STRING },
              kineticLines: { type: Type.ARRAY, items: { type: Type.STRING } },
              hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
              voiceoverPitch: { type: Type.STRING },
            },
            required: ["hookTitle", "kineticLines", "hashtags", "voiceoverPitch"],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim());
      return res.json(parsed);
    } catch (err) {
      const message = err instanceof Error ? err.message : "AI Studio script generation failed.";
      return res.status(500).json({ error: message });
    }
  });

  // 8. Two-Way Live Call & Direct Chat AI Translator (supports Text OR Speech Audio)
  app.post("/api/ai/call-translate", async (req, res) => {
    try {
      const textInput = typeof req.body?.text === "string" ? req.body.text.trim() : "";
      const audioBase64 = typeof req.body?.audioBase64 === "string" ? req.body.audioBase64 : "";
      const mimeType = typeof req.body?.mimeType === "string" ? req.body.mimeType : "audio/webm";
      const targetLanguage =
        typeof req.body?.targetLanguage === "string" ? req.body.targetLanguage : "English";

      if (!textInput && !audioBase64) {
        return res.status(400).json({ error: "Provide message text or spoken audio for live translation." });
      }

      const ai = getAiClient();
      let originalText = textInput;

      if (!originalText && audioBase64) {
        const sttRes = await ai.models.generateContent({
          model: "gemini-3.5-transcribe",
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType,
                  data: stripDataUrlPrefix(audioBase64),
                },
              },
              { text: "Transcribe this spoken call audio accurately in its original language." },
            ],
          },
        });
        originalText = (sttRes.text ?? "").trim();
      }

      if (!originalText) {
        return res.json({
          originalText: "",
          detectedLanguage: "Unknown",
          translatedText: "",
        });
      }

      const trRes = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: `Translate this live trade chat or voice call phrase naturally and accurately into ${targetLanguage}, and detect the source language.\n\nPhrase: "${originalText}"`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              detectedLanguage: { type: Type.STRING },
              translatedText: { type: Type.STRING },
            },
            required: ["detectedLanguage", "translatedText"],
          },
        },
      });

      const parsed = JSON.parse((trRes.text ?? "{}").trim());
      return res.json({
        originalText,
        detectedLanguage: parsed.detectedLanguage || "Auto",
        translatedText: parsed.translatedText || originalText,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Live call translation failed.";
      return res.status(500).json({ error: message });
    }
  });

  if (isProd) {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  // Real-time WebSocket Hub for Direct Chat, Live Subtitles & WebRTC HD Audio/Video Call Signaling
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: "/ws" });

  interface RoomPeer {
    ws: WebSocket;
    peerId: string;
    displayName: string;
    roomId: string;
    language: string;
  }

  const rooms = new Map<string, Set<RoomPeer>>();

  const broadcastToRoom = (roomId: string, payload: unknown, excludePeerId?: string) => {
    const peers = rooms.get(roomId);
    if (!peers) return;
    const raw = JSON.stringify(payload);
    for (const peer of peers) {
      if (excludePeerId && peer.peerId === excludePeerId) continue;
      if (peer.ws.readyState === WebSocket.OPEN) {
        peer.ws.send(raw);
      }
    }
  };

  const broadcastPresence = (roomId: string) => {
    const peers = rooms.get(roomId);
    if (!peers) return;
    const roster = Array.from(peers).map((p) => ({
      peerId: p.peerId,
      displayName: p.displayName,
      language: p.language,
    }));
    broadcastToRoom(roomId, { type: "presence", roomId, peers: roster, peerCount: roster.length });
  };

  wss.on("connection", (ws) => {
    let activePeer: RoomPeer | null = null;

    ws.on("message", (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as Record<string, unknown>;
        const msgType = typeof msg.type === "string" ? msg.type : "";

        if (msgType === "join") {
          const roomId = typeof msg.roomId === "string" && msg.roomId.trim() ? msg.roomId.trim().slice(0, 64) : "tavis-global-trade";
          const peerId = typeof msg.peerId === "string" && msg.peerId.trim() ? msg.peerId.trim().slice(0, 64) : `peer_${crypto.randomBytes(4).toString("hex")}`;
          const displayName = typeof msg.displayName === "string" && msg.displayName.trim() ? msg.displayName.trim().slice(0, 80) : "TAVIS Member";
          const language = typeof msg.language === "string" && msg.language.trim() ? msg.language.trim().slice(0, 48) : "English";

          if (activePeer) {
            rooms.get(activePeer.roomId)?.delete(activePeer);
            broadcastPresence(activePeer.roomId);
          }

          activePeer = { ws, peerId, displayName, roomId, language };
          if (!rooms.has(roomId)) {
            rooms.set(roomId, new Set());
          }
          rooms.get(roomId)!.add(activePeer);
          ws.send(JSON.stringify({ type: "joined", roomId, peerId }));
          broadcastPresence(roomId);
          return;
        }

        if (!activePeer) return;

        if (
          msgType === "chat:message" ||
          msgType === "call:offer" ||
          msgType === "call:answer" ||
          msgType === "call:ice" ||
          msgType === "call:end" ||
          msgType === "call:subtitle"
        ) {
          broadcastToRoom(
            activePeer.roomId,
            {
              ...msg,
              roomId: activePeer.roomId,
              senderPeerId: activePeer.peerId,
              senderName: activePeer.displayName,
              serverTimestamp: Date.now(),
            },
            msgType === "chat:message" ? undefined : activePeer.peerId
          );
        }
      } catch {
        // Ignore malformed WebSocket frames cleanly
      }
    });

    ws.on("close", () => {
      if (activePeer) {
        const roomSet = rooms.get(activePeer.roomId);
        if (roomSet) {
          roomSet.delete(activePeer);
          if (roomSet.size === 0) {
            rooms.delete(activePeer.roomId);
          } else {
            broadcastPresence(activePeer.roomId);
          }
        }
        activePeer = null;
      }
    });
  });

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`TAVIS server & WebSocket hub running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start TAVIS server:", err);
  process.exit(1);
});

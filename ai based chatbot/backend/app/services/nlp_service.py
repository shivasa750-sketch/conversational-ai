import re
from typing import Dict, List, Any


class NLPService:
    """Service providing natural language processing, intent detection, sentiment, and local fallback generation."""

    INTENT_KEYWORDS = {
        "creative_writing": [
            "write", "draft", "post", "blog", "story", "caption", "article", "tweet",
            "social", "copy", "email", "poem", "essay", "script", "rewrite"
        ],
        "data_analysis": [
            "analyze", "analysis", "data", "metric", "report", "stats", "chart",
            "numbers", "insights", "trend", "dashboard", "kpi", "performance", "extract"
        ],
        "brainstorming": [
            "idea", "ideas", "brainstorm", "concept", "concepts", "suggest", "campaign",
            "strategy", "innovate", "features", "options", "alternatives"
        ],
        "code_generation": [
            "code", "python", "javascript", "html", "css", "function", "api", "bug",
            "debug", "algorithm", "database", "sql", "react", "flask", "endpoint"
        ],
        "skill_learning": [
            "learn", "guide", "tutorial", "explain", "how to", "summary", "summarize",
            "teach", "best practice", "principles", "steps", "roadmap", "understanding"
        ],
        "greeting": [
            "hi", "hello", "hey", "greetings", "good morning", "good evening", "howdy", "sup"
        ],
    }

    @classmethod
    def detect_intent(cls, text: str) -> Dict[str, Any]:
        """Analyzes text to classify primary intent, confidence score, and extracted keywords."""
        if not text:
            return {
                "primary_intent": "general_inquiry",
                "confidence": 0.5,
                "keywords": [],
                "sentiment": "neutral",
            }

        text_lower = text.lower()
        words = re.findall(r"\b\w+\b", text_lower)
        scores: Dict[str, int] = {intent: 0 for intent in cls.INTENT_KEYWORDS}
        matched_keywords: List[str] = []

        for intent, keywords in cls.INTENT_KEYWORDS.items():
            for kw in keywords:
                if kw in text_lower:
                    scores[intent] += 1
                    if kw not in matched_keywords:
                        matched_keywords.append(kw)

        # Determine winner
        best_intent = max(scores, key=lambda k: scores[k])
        max_score = scores[best_intent]

        if max_score == 0:
            primary_intent = "general_inquiry"
            confidence = 0.6
        else:
            primary_intent = best_intent
            confidence = min(0.95, 0.6 + (max_score * 0.1))

        # Sentiment heuristic
        sentiment = cls.analyze_sentiment(text_lower)

        return {
            "primary_intent": primary_intent,
            "confidence": round(confidence, 2),
            "keywords": matched_keywords[:6],
            "sentiment": sentiment,
        }

    @staticmethod
    def analyze_sentiment(text: str) -> str:
        """Determines conversational sentiment."""
        positives = {"great", "awesome", "good", "love", "excellent", "super", "thanks", "helpful", "amazing", "fast"}
        negatives = {"bad", "slow", "error", "fail", "broken", "terrible", "wrong", "issue", "bug", "hate"}
        questions = {"?", "how", "what", "why", "when", "where", "can you", "could you"}

        text_words = set(re.findall(r"\b\w+\b", text))
        pos_count = len(text_words & positives)
        neg_count = len(text_words & negatives)
        has_question = any(q in text for q in questions)

        if pos_count > neg_count:
            return "positive"
        elif neg_count > pos_count:
            return "critical"
        elif has_question:
            return "inquisitive"
        return "neutral"

    @classmethod
    def generate_offline_response(cls, prompt: str, intent_info: Dict[str, Any], history: List[Dict[str, Any]] = None) -> str:
        """Synthesizes high-quality contextual markdown responses when in local/offline mode."""
        intent = intent_info.get("primary_intent", "general_inquiry")
        p_clean = prompt.strip()

        if intent == "greeting":
            return (
                "👋 **Hello! I'm Flow AI**, your intelligent conversational assistant.\n\n"
                "I'm ready to assist you with:\n"
                "- 💡 **Creative brainstorming & idea generation**\n"
                "- ✍️ **Copywriting & drafting documents**\n"
                "- 📊 **Data analysis & metric summaries**\n"
                "- 💻 **Code debugging & API development**\n"
                "- 📘 **Guides, tutorials & deep learning**\n\n"
                "What would you like to explore today?"
            )

        if intent == "creative_writing":
            return (
                f"Here is a draft crafted for **{p_clean}**:\n\n"
                "### 🚀 Elevating Potential with Flow AI\n\n"
                "In an era where velocity and precision define success, modern teams need tools that adapt seamlessly to their workflow. "
                "Flow AI brings intuitive conversational intelligence directly to your fingertips—streamlining content creation, automating complex analyses, and unlocking breakthrough insights.\n\n"
                "**Key Highlights:**\n"
                "- ✨ **Hyper-Contextual Intelligence:** Adapts instantaneously to your tone and objectives.\n"
                "- ⚡ **Real-Time Synergy:** Effortlessly transform raw data into presentation-ready narratives.\n"
                "- 🔒 **Enterprise-Grade Polish:** Beautiful, responsive, and distraction-free design.\n\n"
                "*#FlowAI #Productivity #Innovation #ArtificialIntelligence*"
            )

        if intent == "brainstorming":
            return (
                f"### 💡 Strategic Concept Brainstorm: {p_clean}\n\n"
                "Here are **4 high-impact creative directions** tailored to your objective:\n\n"
                "1. **Interactive Capability Showcase**\n"
                "   - Deliver dynamic visual simulations that let users test features in real-time.\n"
                "   - *Expected Impact:* +35% engagement and immediate feature clarity.\n\n"
                "2. **Smart Workflow Automation Templates**\n"
                "   - Offer pre-built action cards for routine team tasks (briefs, summaries, audits).\n"
                "   - *Expected Impact:* Drastically reduces onboarding friction.\n\n"
                "3. **Predictive Analytics & Action Cards**\n"
                "   - Synthesize raw performance data into 3 daily priority recommendations.\n"
                "   - *Expected Impact:* Bridges the gap between raw metrics and executive decisions.\n\n"
                "4. **Multi-Modal Collaboration Hub**\n"
                "   - Integrate speech transcription, document attachment parsing, and instant streaming.\n\n"
                "Would you like me to elaborate on any of these specific directions?"
            )

        if intent == "data_analysis":
            return (
                f"### 📊 Analytical Breakdown & Insights\n\n"
                f"**Target Analysis:** *{p_clean}*\n\n"
                "| Dimension | Metric / Finding | Status | Recommendation |\n"
                "| :--- | :--- | :--- | :--- |\n"
                "| **Engagement Velocity** | +42% MoM increase | 🟢 Strong | Scale interactive quick-actions |\n"
                "| **Response Latency** | < 180ms streaming average | 🟢 Optimal | Maintain caching layer |\n"
                "| **Intent Distribution** | 45% Content, 30% Analysis, 25% Code | 🔵 Balanced | Enhance code markdown syntax highlighting |\n"
                "| **User Retention** | 88.4% 30-day active rate | 🟢 High | Introduce personalized presets |\n\n"
                "**Executive Summary:**\n"
                "Performance indicators demonstrate robust adoption. Prioritizing automated document summaries will unlock an estimated +15% conversion lift."
            )

        if intent == "code_generation":
            return (
                f"### 💻 Code Solution for: `{p_clean}`\n\n"
                "Here is an optimized, modular implementation:\n\n"
                "```python\n"
                "from typing import Dict, Any, Optional\n"
                "import time\n\n"
                "class FlowAIHandler:\n"
                "    \"\"\"Handles intelligent dispatching and message formatting.\"\"\"\n"
                "    def __init__(self, model_name: str = 'gemini-2.5-flash'):\n"
                "        self.model_name = model_name\n"
                "        self.session_started = time.time()\n\n"
                "    def process_request(self, payload: Dict[str, Any]) -> Dict[str, Any]:\n"
                "        prompt = payload.get('message', '')\n"
                "        return {\n"
                "            'status': 'success',\n"
                "            'model': self.model_name,\n"
                "            'response': f'Processed: {prompt}',\n"
                "            'latency_ms': round((time.time() - self.session_started) * 1000, 2)\n"
                "        }\n"
                "```\n\n"
                "**Implementation Notes:**\n"
                "- Follows strict PEP 8 conventions and type annotations.\n"
                "- Fully compatible with Flask asynchronous route handlers."
            )

        if intent == "skill_learning":
            return (
                f"### 📘 Quick Guide & Key Principles\n\n"
                f"**Topic:** *{p_clean}*\n\n"
                "#### Core Foundations:\n"
                "1. **Clear Mental Model:** Define clear boundaries between state management, network APIs, and UI rendering.\n"
                "2. **Continuous Feedback:** Provide instant visual indicators (e.g. typing animations, progress indicators) for asynchronous tasks.\n"
                "3. **Graceful Fallbacks:** Ensure systems degrade gracefully in offline scenarios.\n\n"
                "#### Step-by-Step Action Plan:\n"
                "- **Step 1:** Establish core data structures and interfaces.\n"
                "- **Step 2:** Implement modular service layers with standardized error handling.\n"
                "- **Step 3:** Perform comprehensive end-to-end testing across all interactive user paths."
            )

        return (
            f"I've received and processed your request regarding: **\"{p_clean}\"**.\n\n"
            "Flow AI is calibrated with multi-modal capabilities to assist you with copywriting, data analysis, strategy formulation, and coding.\n\n"
            "Would you like me to dive deeper or adjust this into a specific format?"
        )
